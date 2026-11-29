"""Jellyfin-kompatible Server-Schnittstelle für das Butchies Media Center.

Die originale Jellyfin-Weboberfläche (jellyfin-web, GPL) liegt in ./jfweb und spricht mit diesem Modul,
als wäre es ein Jellyfin-Server. Grund: Jellyfin (.NET) läuft auf der WD My Cloud EX2 Ultra nicht
(Kernel mit 32-KB-Speicherseiten), Python dagegen schon.

Etappe 1: Anmelden, Bibliotheken, Filme/Serien/Staffeln/Folgen/Musik, Bilder, Direktwiedergabe,
Weiterschauen, Gesehen, Favoriten.
"""
import hashlib, json, os, re, secrets, sqlite3, stat, threading, time, urllib.parse, uuid, mimetypes
from datetime import datetime, timezone
from pathlib import Path

S = None  # das server-Modul (wird in setup() gesetzt)
SERVER_VERSION = '10.11.11'
PRODUCT = 'Butchies Media Center'
TICKS = 10_000_000
_cache = {'at': 0.0, 'data': None}
_cache_lock = threading.Lock()
_unknown_logged = set()


def setup(server_module):
    global S
    S = server_module
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        c.execute('CREATE TABLE IF NOT EXISTS jf_favorites (user_id INTEGER NOT NULL, item_id TEXT NOT NULL, PRIMARY KEY(user_id,item_id))')
        c.execute('CREATE TABLE IF NOT EXISTS jf_displayprefs (user_id INTEGER NOT NULL, pref_id TEXT NOT NULL, client TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(user_id,pref_id,client))')
        c.execute('CREATE TABLE IF NOT EXISTS jf_userconfig (user_id INTEGER PRIMARY KEY, payload TEXT NOT NULL)')
        c.execute('CREATE TABLE IF NOT EXISTS jf_probe (media_id TEXT PRIMARY KEY, mtime_ns INTEGER NOT NULL, duration REAL, streams TEXT NOT NULL)')
    threading.Thread(target=_probe_loop, daemon=True).start()


def _probe_loop():
    """Liest im Hintergrund Laufzeit und Tonspuren aus den Dateien (ohne ffprobe, sparsam für das NAS)."""
    import videoinfo
    time.sleep(int(os.environ.get('BMC_PROBE_DELAY', '20')))
    while True:
        try:
            with S.sqlite_session(S.DATA / 'library.sqlite') as c:
                todo = c.execute('SELECT m.id,m.path,COALESCE(m.mtime_ns,0) FROM media m LEFT JOIN jf_probe p ON p.media_id=m.id '
                                 'WHERE p.media_id IS NULL OR p.mtime_ns!=COALESCE(m.mtime_ns,0) LIMIT 50').fetchall()
            for mid, path, mt in todo:
                info = videoinfo.details(path)
                with S.sqlite_session(S.DATA / 'library.sqlite') as c:
                    c.execute('INSERT OR REPLACE INTO jf_probe(media_id,mtime_ns,duration,streams) VALUES(?,?,?,?)',
                              (mid, mt, info['duration'], json.dumps(info['streams'])))
                time.sleep(0.2)
            if todo:
                invalidate()
            time.sleep(5 if len(todo) == 50 else 120)
        except Exception as e:  # nie abstürzen
            print('JF probe:', type(e).__name__, str(e)[:120], flush=True)
            time.sleep(300)


def server_id():
    f = S.DATA / 'jf_server_id'
    try:
        v = f.read_text().strip()
        if re.fullmatch(r'[0-9a-f]{32}', v):
            return v
    except OSError:
        pass
    v = uuid.uuid4().hex
    try:
        f.write_text(v)
    except OSError:
        pass
    return v


# ---------------------------------------------------------------- IDs
def uid_of(user_id): return 'b0' + '%030x' % int(user_id)
def lib_of(lib_id): return 'c0' + '%030x' % int(lib_id)
def media_of(mid): return 'a0000000' + mid
def _h(*parts): return hashlib.md5('\x1f'.join(str(p) for p in parts).encode()).hexdigest()[:30]
def series_of(lib_id, name): return 'd0' + _h('series', lib_id, name.lower())
def season_of(series_id, season): return 'e0' + _h('season', series_id, season)
def album_of(lib_id, folder): return 'f0' + _h('album', lib_id, folder.lower())


def norm_id(v):
    v = (v or '').replace('-', '').lower()
    return v if re.fullmatch(r'[0-9a-f]{32}', v) else ''


def iso(ts):
    try:
        return datetime.fromtimestamp(ts, timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.0000000Z')
    except (OverflowError, OSError, ValueError):
        return '2020-01-01T00:00:00.0000000Z'


# ---------------------------------------------------------------- Katalog
def catalog():
    """Alle Medien als Jellyfin-Objekte (Filme, Folgen, Serien, Staffeln, Alben). 20 s zwischengespeichert."""
    with _cache_lock:
        if _cache['data'] is not None and time.time() - _cache['at'] < 20:
            return _cache['data']
    items, libs = {}, []
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        c.row_factory = sqlite3.Row
        for r in c.execute('SELECT id,name,category,position FROM libraries WHERE enabled=1 ORDER BY position,name'):
            libs.append(dict(r))
        rows = [dict(r) for r in c.execute(
            "SELECT m.id,m.path,COALESCE(NULLIF(d.custom_title,''),m.title) AS title,m.kind,m.bytes,m.width,m.height,"
            "COALESCE(d.description,'') AS description,d.year,COALESCE(d.genre,'') AS genre,d.rating,m.cover_path,"
            "COALESCE(m.cover_ns,0) AS cover_ns,COALESCE(m.mtime_ns,0) AS mtime_ns,m.library_id,l.category AS library_category,"
            "pr.duration AS duration,pr.streams AS streams "
            "FROM media m JOIN libraries l ON l.id=m.library_id AND l.enabled=1 LEFT JOIN media_details d ON d.media_id=m.id "
            "LEFT JOIN jf_probe pr ON pr.media_id=m.id")]
        folders = {}
        for lib_id, path in c.execute('SELECT library_id,path FROM library_folders'):
            folders.setdefault(lib_id, []).append(path)
    root = S.MEDIA.resolve()
    lib_by_id = {l['id']: l for l in libs}
    for x in rows:
        path = x['path']
        try:
            rel = Path(path).relative_to(root)
            x['folder'] = str(rel.parent) if str(rel.parent) != '.' else 'Hauptordner'
            stem = rel.stem
            own = [f for f in folders.get(x['library_id'], []) if f == '' or rel.as_posix().startswith(f + '/')]
            parts = [p for p in (own[0] if own else '').split('/') if p]
        except ValueError:
            x['folder'] = 'Hauptordner'; stem = x['title']; parts = []
        S.classify_item(x, stem, parts)
        lid = x['library_id']
        jid = media_of(x['id'])
        ext = Path(path).suffix.lower().lstrip('.')
        base = {
            'jid': jid, 'mid': x['id'], 'path': path, 'lib': lid, 'name': x['title'] or Path(path).stem,
            'overview': x['description'], 'year': x['year'], 'genres': [g.strip() for g in (x['genre'] or '').split(',') if g.strip()],
            'rating': x['rating'], 'cover': x['cover_path'], 'cover_tag': ('%x' % (x['cover_ns'] or 1))[-12:] if x['cover_path'] else None,
            'date': (x['mtime_ns'] or 0) / 1e9, 'container': ext, 'width': x['width'], 'height': x['height'], 'bytes': x['bytes'],
            'kind': x['kind'], 'folder': False, 'parent': lib_of(lid), 'duration': x['duration'],
            'streams': json.loads(x['streams']) if x['streams'] else None,
        }
        if x['category'] == 'music':
            album = x['folder']
            aid = album_of(lid, album)
            base.update(type='Audio', parent=aid, album_id=aid, album=Path(album).name if album != 'Hauptordner' else 'Ohne Album')
            if aid not in items:
                items[aid] = {'jid': aid, 'type': 'MusicAlbum', 'folder': True, 'lib': lid, 'parent': lib_of(lid),
                              'name': base['album'], 'date': base['date'], 'children': [], 'cover': None, 'cover_tag': None}
            alb = items[aid]; alb['children'].append(jid); alb['date'] = max(alb['date'], base['date'])
            if not alb['cover'] and base['cover']:
                alb['cover'], alb['cover_tag'] = base['cover'], base['cover_tag']
        elif x['category'] == 'series':
            sname = x['series'] or 'Unbekannte Serie'
            sid = series_of(lid, sname)
            season = x['season'] if x['season'] is not None else 1
            zid = season_of(sid, season)
            base.update(type='Episode', parent=zid, series_id=sid, series=sname, season_id=zid, season=season, episode=x['episode'])
            if sid not in items:
                items[sid] = {'jid': sid, 'type': 'Series', 'folder': True, 'lib': lid, 'parent': lib_of(lid), 'name': sname,
                              'date': base['date'], 'children': [], 'cover': None, 'cover_tag': None, 'year': x['year']}
            if zid not in items:
                items[zid] = {'jid': zid, 'type': 'Season', 'folder': True, 'lib': lid, 'parent': sid, 'series_id': sid,
                              'series': sname, 'index': season, 'name': 'Staffel %d' % season if season else 'Specials',
                              'date': base['date'], 'children': [], 'cover': None, 'cover_tag': None}
                items[sid]['children'].append(zid)
            ser, sea = items[sid], items[zid]
            sea['children'].append(jid)
            for o in (ser, sea):
                o['date'] = max(o['date'], base['date'])
                if not o['cover'] and base['cover']:
                    o['cover'], o['cover_tag'] = base['cover'], base['cover_tag']
        else:
            base.update(type='Movie' if (lib_by_id.get(lid, {}).get('category') in ('movies', 'mixed')) else 'Video')
        items[jid] = base
    for l in libs:
        jid = lib_of(l['id'])
        ctype = {'movies': 'movies', 'series': 'tvshows', 'music': 'music'}.get(l['category'], 'movies')
        items[jid] = {'jid': jid, 'type': 'CollectionFolder', 'folder': True, 'lib': l['id'], 'parent': None,
                      'name': l['name'], 'collection': ctype, 'date': 0, 'cover': None, 'cover_tag': None}
    # Staffeln/Folgen sortieren
    for o in items.values():
        if o['type'] == 'Series':
            o['children'].sort(key=lambda z: items[z]['index'])
        elif o['type'] in ('Season', 'MusicAlbum'):
            o['children'].sort(key=lambda e: ((items[e].get('episode') or 0), items[e]['name'].lower()))
    data = {'items': items, 'libs': [lib_of(l['id']) for l in libs]}
    with _cache_lock:
        _cache['data'] = data; _cache['at'] = time.time()
    return data


def invalidate():
    with _cache_lock:
        _cache['data'] = None


# ---------------------------------------------------------------- Benutzerdaten
def user_state(user_id):
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        prog = {r[0]: (r[1], r[2], r[3], r[4]) for r in c.execute(
            'SELECT media_id,position,duration,updated,completed FROM playback_progress WHERE user_id=?', (user_id,))}
        favs = {r[0] for r in c.execute('SELECT item_id FROM jf_favorites WHERE user_id=?', (user_id,))}
    return prog, favs


def leaf_ids(cat, o):
    if not o.get('folder'):
        return [o['jid']]
    if o['type'] == 'CollectionFolder':
        return [x['jid'] for x in cat['items'].values() if not x.get('folder') and x['lib'] == o['lib']]
    out = []
    for ch in o.get('children', []):
        out += leaf_ids(cat, cat['items'][ch])
    return out


def user_data(cat, o, state):
    prog, favs = state
    d = {'Key': o['jid'], 'ItemId': o['jid'], 'IsFavorite': o['jid'] in favs, 'PlayCount': 0, 'Played': False, 'PlaybackPositionTicks': 0}
    if o.get('folder'):
        leaves = leaf_ids(cat, o)
        played = sum(1 for j in leaves if prog.get(cat['items'][j]['mid'], (0, 0, 0, 0))[3])
        d['UnplayedItemCount'] = max(0, len(leaves) - played)
        d['Played'] = bool(leaves) and played == len(leaves)
        if leaves:
            d['PlayedPercentage'] = round(100.0 * played / len(leaves), 1)
        return d
    p = prog.get(o['mid'])
    if p:
        pos, dur, upd, done = p
        d['Played'] = bool(done); d['PlayCount'] = 1 if done else 0
        if not done and pos > 0:
            d['PlaybackPositionTicks'] = int(pos * TICKS)
            if dur:
                d['PlayedPercentage'] = round(100.0 * pos / dur, 1)
        d['LastPlayedDate'] = iso(upd)
    return d


def runtime_ticks(o, state):
    if o.get('duration'):
        return int(o['duration'] * TICKS)
    p = state[0].get(o.get('mid'))
    return int(p[1] * TICKS) if p and p[1] else None


def dto(cat, o, state, sid, full=False):
    t = o['type']
    d = {'Name': o['name'], 'ServerId': sid, 'Id': o['jid'], 'Type': t, 'IsFolder': bool(o.get('folder')),
         'DateCreated': iso(o.get('date') or 0), 'SortName': (o['name'] or '').lower(), 'LocationType': 'FileSystem',
         'ChannelId': None, 'CanDelete': False, 'CanDownload': not o.get('folder'),
         'ImageTags': {}, 'BackdropImageTags': [], 'ImageBlurHashes': {}, 'UserData': user_data(cat, o, state)}
    if o.get('parent'):
        d['ParentId'] = o['parent']
    if o.get('cover_tag'):
        d['ImageTags']['Primary'] = o['cover_tag']
        if t in ('Movie', 'Series', 'Video'):
            d['BackdropImageTags'] = [o['cover_tag']]
    if t == 'CollectionFolder':
        d['CollectionType'] = o['collection']; d['CanDownload'] = False
        d['Etag'] = o['jid'][:16]
    if o.get('year'):
        d['ProductionYear'] = o['year']; d['PremiereDate'] = '%04d-01-01T00:00:00.0000000Z' % o['year']
    if o.get('overview'):
        d['Overview'] = o['overview']
    if o.get('genres'):
        d['Genres'] = o['genres']; d['GenreItems'] = [{'Name': g, 'Id': _h('genre', g) + '00'} for g in o['genres']]
    if o.get('rating'):
        d['CommunityRating'] = o['rating']
    if not o.get('folder'):
        d['MediaType'] = 'Audio' if o['kind'] == 'audio' else 'Video'
        d['Container'] = o['container']
        rt = runtime_ticks(o, state)
        if rt:
            d['RunTimeTicks'] = rt
        if d['MediaType'] == 'Video':
            d['VideoType'] = 'VideoFile'
            if o.get('width'):
                d['Width'] = o['width']; d['Height'] = o['height']
        d['HasSubtitles'] = False
        d['PlayAccess'] = 'Full'
        d['LocationType'] = 'FileSystem'
    if t == 'Episode':
        ser = cat['items'].get(o['series_id'], {})
        d.update(SeriesName=o['series'], SeriesId=o['series_id'], SeasonId=o['season_id'], ParentIndexNumber=o['season'],
                 SeasonName='Staffel %d' % o['season'] if o['season'] else 'Specials')
        if o.get('episode') is not None:
            d['IndexNumber'] = o['episode']
        if ser.get('cover_tag'):
            d['SeriesPrimaryImageTag'] = ser['cover_tag']
            d['ParentBackdropItemId'] = o['series_id']; d['ParentBackdropImageTags'] = [ser['cover_tag']]
    if t == 'Season':
        d.update(IndexNumber=o['index'], SeriesId=o['series_id'], SeriesName=o['series'], ChildCount=len(o['children']))
        ser = cat['items'].get(o['series_id'], {})
        if ser.get('cover_tag'):
            d['SeriesPrimaryImageTag'] = ser['cover_tag']
    if t == 'Series':
        d['ChildCount'] = len(o['children']); d['RecursiveItemCount'] = len(leaf_ids(cat, o)); d['Status'] = 'Ended'
        d['AirDays'] = []
    if t == 'MusicAlbum':
        d['ChildCount'] = len(o['children']); d['Artists'] = []; d['AlbumArtists'] = []
    if t == 'Audio':
        d.update(Album=o['album'], AlbumId=o['album_id'], Artists=[], AlbumArtists=[])
        alb = cat['items'].get(o['album_id'], {})
        if alb.get('cover_tag'):
            d['AlbumPrimaryImageTag'] = alb['cover_tag']
    if full and not o.get('folder'):
        d['MediaSources'] = [media_source(o, state)]
        d['Path'] = Path(o['path']).name
        d['People'] = []; d['Studios'] = []; d['Tags'] = []; d['Taglines'] = []
        d['RemoteTrailers'] = []; d['ProviderIds'] = {}; d['ExternalUrls'] = []
        d['MediaStreams'] = d['MediaSources'][0]['MediaStreams']
    if full:
        d.setdefault('People', []); d.setdefault('Studios', []); d.setdefault('Tags', []); d.setdefault('GenreItems', [])
        d.setdefault('RemoteTrailers', []); d.setdefault('ProviderIds', {}); d.setdefault('ExternalUrls', [])
        d['LockedFields'] = []; d['LockData'] = False
    return d


def blocked(o):
    return o['kind'] == 'video' and (not o.get('width') or not o.get('height') or o['width'] > 1920 or o['height'] > 1080)


def media_source(o, state):
    ext = o['container']
    streams = []
    known = o.get('streams')
    if known:
        for i, st in enumerate(known):
            d = {'Type': st['type'], 'Index': i, 'Codec': st.get('codec') or '', 'Language': st.get('language') or 'und',
                 'IsDefault': bool(st.get('default', True)), 'IsExternal': False, 'SupportsExternalStream': False,
                 'IsForced': False, 'IsTextSubtitleStream': st['type'] == 'Subtitle' and st.get('codec') in ('subrip', 'ass', 'ssa', 'mov_text')}
            lang = (st.get('language') or 'und')
            label = (st.get('codec') or '').upper()
            if st['type'] == 'Video':
                d.update(Width=o.get('width'), Height=o.get('height'))
                d['DisplayTitle'] = ('%sp ' % o['height'] if o.get('height') else '') + label
            else:
                d['DisplayTitle'] = ' - '.join(x for x in (st.get('title'), lang if lang != 'und' else '', label) if x) or label
                if st['type'] == 'Audio':
                    d['Channels'] = 2
            streams.append(d)
    elif o['kind'] == 'video':
        streams.append({'Type': 'Video', 'Index': 0, 'IsDefault': True, 'Width': o.get('width'), 'Height': o.get('height'),
                        'Codec': '', 'DisplayTitle': '%sp' % (o.get('height') or ''), 'IsExternal': False, 'SupportsExternalStream': False})
        streams.append({'Type': 'Audio', 'Index': 1, 'IsDefault': True, 'Codec': '', 'Channels': 2, 'Language': 'und',
                        'DisplayTitle': 'Audio', 'IsExternal': False, 'SupportsExternalStream': False})
    else:
        streams.append({'Type': 'Audio', 'Index': 0, 'IsDefault': True, 'Codec': ext, 'Channels': 2, 'DisplayTitle': ext.upper(),
                        'IsExternal': False, 'SupportsExternalStream': False})
    audio_idx = next((x['Index'] for x in streams if x['Type'] == 'Audio'), None)
    ms = {'Protocol': 'File', 'Id': o['jid'], 'Path': Path(o['path']).name, 'Type': 'Default', 'Container': ext,
          'Size': o.get('bytes') or 0, 'Name': o['name'], 'IsRemote': False, 'ETag': o['jid'][:16],
          'ReadAtNativeFramerate': False, 'IgnoreDts': False, 'IgnoreIndex': False, 'GenPtsInput': False,
          'SupportsTranscoding': False, 'SupportsDirectStream': True, 'SupportsDirectPlay': True, 'IsInfiniteStream': False,
          'RequiresOpening': False, 'RequiresClosing': False, 'RequiresLooping': False, 'SupportsProbing': False,
          'VideoType': 'VideoFile' if o['kind'] == 'video' else None, 'MediaStreams': streams, 'MediaAttachments': [],
          'Formats': [], 'RequiredHttpHeaders': {}, 'DefaultAudioStreamIndex': audio_idx,
          'TranscodingSubProtocol': 'http', 'HasSegments': False}
    rt = runtime_ticks(o, state)
    if rt:
        ms['RunTimeTicks'] = rt
    return ms


# ---------------------------------------------------------------- Benutzer
def user_dto(user, sid):
    uid = uid_of(user[0])
    cfg = load_userconfig(user[0])
    return {
        'Name': user[1], 'ServerId': sid, 'Id': uid, 'HasPassword': True, 'HasConfiguredPassword': True,
        'HasConfiguredEasyPassword': False, 'EnableAutoLogin': False, 'LastLoginDate': iso(time.time()),
        'LastActivityDate': iso(time.time()), 'Configuration': cfg,
        'Policy': {
            'IsAdministrator': user[2] == 'admin', 'IsHidden': True, 'IsDisabled': False, 'EnableCollectionManagement': False,
            'EnableSubtitleManagement': False, 'EnableLyricManagement': False, 'BlockedTags': [], 'AllowedTags': [],
            'EnableUserPreferenceAccess': True, 'AccessSchedules': [], 'BlockUnratedItems': [],
            'EnableRemoteControlOfOtherUsers': False, 'EnableSharedDeviceControl': False, 'EnableRemoteAccess': True,
            'EnableLiveTvManagement': False, 'EnableLiveTvAccess': False, 'EnableMediaPlayback': True,
            'EnableAudioPlaybackTranscoding': False, 'EnableVideoPlaybackTranscoding': False, 'EnablePlaybackRemuxing': False,
            'ForceRemoteSourceTranscoding': False, 'EnableContentDeletion': False, 'EnableContentDeletionFromFolders': [],
            'EnableContentDownloading': True, 'EnableSyncTranscoding': False, 'EnableMediaConversion': False,
            'EnabledDevices': [], 'EnableAllDevices': True, 'EnabledChannels': [], 'EnableAllChannels': True,
            'EnabledFolders': [], 'EnableAllFolders': True, 'InvalidLoginAttemptCount': 0, 'LoginAttemptsBeforeLockout': -1,
            'MaxActiveSessions': 0, 'EnablePublicSharing': False, 'BlockedMediaFolders': [], 'BlockedChannels': [],
            'RemoteClientBitrateLimit': 0, 'AuthenticationProviderId': 'Jellyfin.Server.Implementations.Users.DefaultAuthenticationProvider',
            'PasswordResetProviderId': 'Jellyfin.Server.Implementations.Users.DefaultPasswordResetProvider', 'SyncPlayAccess': 'None'}}


DEFAULT_USERCONFIG = {'AudioLanguagePreference': '', 'PlayDefaultAudioTrack': True, 'SubtitleLanguagePreference': '',
                      'DisplayMissingEpisodes': False, 'GroupedFolders': [], 'SubtitleMode': 'Default',
                      'DisplayCollectionsView': False, 'EnableLocalPassword': False, 'OrderedViews': [], 'LatestItemsExcludes': [],
                      'MyMediaExcludes': [], 'HidePlayedInLatest': True, 'RememberAudioSelections': True,
                      'RememberSubtitleSelections': True, 'EnableNextEpisodeAutoPlay': True, 'CastReceiverId': 'F007D354'}


def load_userconfig(user_id):
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        r = c.execute('SELECT payload FROM jf_userconfig WHERE user_id=?', (user_id,)).fetchone()
    cfg = dict(DEFAULT_USERCONFIG)
    if r:
        try:
            cfg.update(json.loads(r[0]))
        except ValueError:
            pass
    return cfg


# ---------------------------------------------------------------- Anfrage-Helfer
def auth_token(h):
    q = urllib.parse.parse_qs(urllib.parse.urlsplit(h.path).query)
    for k in ('api_key', 'ApiKey', 'apikey'):
        if q.get(k):
            return q[k][0]
    for hdr in ('X-Emby-Token', 'X-MediaBrowser-Token'):
        if h.headers.get(hdr):
            return h.headers.get(hdr)
    for hdr in ('Authorization', 'X-Emby-Authorization'):
        v = h.headers.get(hdr, '')
        m = re.search(r'Token="([^"]*)"', v)
        if m:
            return m.group(1)
        if v.startswith('Bearer '):
            return v[7:]
    return ''


def auth_fields(h):
    v = h.headers.get('Authorization', '') or h.headers.get('X-Emby-Authorization', '')
    return dict(re.findall(r'(\w+)="([^"]*)"', v))


def current_user(h):
    t = auth_token(h)
    return S.accounts.user(t) if t else None


def body_json(h, limit=1_000_000):
    try:
        n = int(h.headers.get('Content-Length', '0'))
    except ValueError:
        n = 0
    if n <= 0 or n > limit:
        if n > limit:
            h.rfile.read(n)
        return {}
    raw = h.rfile.read(n)
    try:
        d = json.loads(raw or b'{}')
        return d if isinstance(d, dict) else {}
    except ValueError:
        return {}


def J(h, obj, status=200):
    body = json.dumps(obj, ensure_ascii=False).encode()
    return h.send(status, body, 'application/json; charset=utf-8', {'X-Frame-Options': 'SAMEORIGIN'})


def none(h):
    h.send(204, b'', 'text/plain', {})
    return True


def qparams(h):
    q = urllib.parse.parse_qs(urllib.parse.urlsplit(h.path).query, keep_blank_values=True)
    return {k.lower(): v[-1] for k, v in q.items()}


def csv(v):
    return [x.strip() for x in (v or '').split(',') if x.strip()]


def truthy(v):
    return str(v).lower() == 'true'


# ---------------------------------------------------------------- Abfragen
SORTS = {
    'sortname': lambda o: (o.get('name') or '').lower(), 'name': lambda o: (o.get('name') or '').lower(),
    'datecreated': lambda o: o.get('date') or 0, 'premieredate': lambda o: o.get('year') or 0,
    'productionyear': lambda o: o.get('year') or 0, 'communityrating': lambda o: o.get('rating') or 0,
    'indexnumber': lambda o: o.get('episode') or o.get('index') or 0,
    'parentindexnumber': lambda o: o.get('season') or 0, 'runtime': lambda o: o.get('bytes') or 0,
}


def query_items(cat, q, user, state, forced_parent=None):
    items = cat['items']
    parent = norm_id(forced_parent or q.get('parentid', ''))
    types = {t.lower() for t in csv(q.get('includeitemtypes'))}
    exclude = {t.lower() for t in csv(q.get('excludeitemtypes'))}
    recursive = truthy(q.get('recursive'))
    ids = [norm_id(x) for x in csv(q.get('ids'))]
    media_types = {t.lower() for t in csv(q.get('mediatypes'))}
    if ids:
        pool = [items[i] for i in ids if i in items]
    elif parent:
        p = items.get(parent)
        if not p:
            return []
        if p['type'] == 'CollectionFolder':
            if recursive or types:
                pool = [o for o in items.values() if o['lib'] == p['lib'] and o['type'] != 'CollectionFolder']
            else:
                pool = [o for o in items.values() if o.get('parent') == parent]
        elif recursive:
            pool = [items[j] for j in leaf_ids(cat, p)]
            if p['type'] == 'Series':
                pool += [items[z] for z in p['children']]
        else:
            pool = [items[ch] for ch in p.get('children', [])]
    else:
        pool = [o for o in items.values() if o['type'] != 'CollectionFolder'] if (recursive or types) else [items[i] for i in cat['libs']]
    if types:
        pool = [o for o in pool if o['type'].lower() in types]
    if exclude:
        pool = [o for o in pool if o['type'].lower() not in exclude]
    if media_types:
        pool = [o for o in pool if not o.get('folder') and ('audio' if o['kind'] == 'audio' else 'video') in media_types]
    if q.get('isfolder') in ('true', 'false'):
        pool = [o for o in pool if bool(o.get('folder')) == truthy(q['isfolder'])]
    filters = {f.lower() for f in csv(q.get('filters'))}
    if truthy(q.get('isfavorite')):
        filters.add('isfavorite')
    if q.get('isplayed') == 'true':
        filters.add('isplayed')
    if q.get('isplayed') == 'false':
        filters.add('isunplayed')
    if filters:
        def ok(o):
            ud = user_data(cat, o, state)
            if 'isfavorite' in filters and not ud['IsFavorite']: return False
            if 'isplayed' in filters and not ud['Played']: return False
            if 'isunplayed' in filters and ud['Played']: return False
            if 'isresumable' in filters and not ud.get('PlaybackPositionTicks'): return False
            return True
        pool = [o for o in pool if ok(o)]
    term = (q.get('searchterm') or '').strip().lower()
    if term:
        pool = [o for o in pool if term in (o.get('name') or '').lower()]
    sw = (q.get('namestartswith') or '').lower()
    if sw:
        pool = [o for o in pool if (o.get('name') or '').lower().startswith(sw)]
    swo = (q.get('namestartswithorgreater') or '').lower()
    if swo:
        pool = [o for o in pool if (o.get('name') or '').lower() >= swo]
    nlt = (q.get('namelessthan') or '').lower()
    if nlt:
        pool = [o for o in pool if (o.get('name') or '').lower() < nlt]
    years = {int(y) for y in csv(q.get('years')) if y.isdigit()}
    if years:
        pool = [o for o in pool if o.get('year') in years]
    genres = {g.lower() for g in csv(q.get('genres'))} | {g.lower() for g in (q.get('genres') or '').split('|') if g}
    if genres:
        pool = [o for o in pool if genres & {g.lower() for g in o.get('genres', [])}]
    sort = [s.lower() for s in csv(q.get('sortby'))] or (['indexnumber'] if parent and items.get(parent, {}).get('type') in ('Season', 'Series', 'MusicAlbum') else ['sortname'])
    desc = (q.get('sortorder') or '').lower().startswith('desc')
    if 'random' in sort:
        import random
        random.shuffle(pool)
    else:
        for s in reversed(sort):
            if s == 'dateplayed':
                prog = state[0]
                pool.sort(key=lambda o: prog.get(o.get('mid'), (0, 0, 0, 0))[2], reverse=desc)
            elif s in SORTS:
                pool.sort(key=SORTS[s], reverse=desc)
    return pool


def page(h, cat, pool, q, state, sid):
    total = len(pool)
    try:
        start = max(0, int(q.get('startindex') or 0))
    except ValueError:
        start = 0
    try:
        limit = int(q.get('limit')) if q.get('limit') else None
    except ValueError:
        limit = None
    chunk = pool[start:start + limit] if limit is not None else pool[start:]
    return J(h, {'Items': [dto(cat, o, state, sid) for o in chunk], 'TotalRecordCount': total, 'StartIndex': start})


def resume_list(cat, state, q):
    prog = state[0]
    out = []
    for mid, (pos, dur, upd, done) in prog.items():
        if done or pos <= 0:
            continue
        o = cat['items'].get(media_of(mid))
        if not o:
            continue
        mt = {t.lower() for t in csv(q.get('mediatypes'))}
        if mt and ('audio' if o['kind'] == 'audio' else 'video') not in mt:
            continue
        pid = norm_id(q.get('parentid', ''))
        if pid and cat['items'].get(pid, {}).get('type') == 'CollectionFolder' and o['lib'] != cat['items'][pid]['lib']:
            continue
        out.append((upd, o))
    out.sort(key=lambda x: -x[0])
    return [o for _, o in out]


def next_up(cat, state, q):
    prog = state[0]
    want = norm_id(q.get('seriesid', ''))
    out = []
    for o in cat['items'].values():
        if o['type'] != 'Series' or (want and o['jid'] != want):
            continue
        eps = leaf_ids(cat, o)
        last_i, last_t = -1, 0
        for i, e in enumerate(eps):
            p = prog.get(cat['items'][e]['mid'])
            if p and (p[3] or p[0] > 0) and p[2] >= last_t:
                last_i, last_t = i, p[2]
        if last_i < 0:
            continue
        for e in eps[last_i:]:
            p = prog.get(cat['items'][e]['mid'])
            if not (p and p[3]):
                out.append((last_t, cat['items'][e])); break
    out.sort(key=lambda x: -x[0])
    return [o for _, o in out]


# ---------------------------------------------------------------- Dateien
def send_file(h, f, mime, cache='no-store'):
    """Datei mit Range-Unterstützung senden (für Video/Audio/Bilder)."""
    try:
        base = S.MEDIA.resolve()
        rf = Path(f).resolve(strict=True)
        if base not in rf.parents:
            return h.send(403, b'{"error":"FORBIDDEN"}')
        st = rf.stat()
        size = st.st_size
        start, end = 0, size - 1
        rng = h.headers.get('Range', '')
        if rng:
            m = re.fullmatch(r'bytes=(\d*)-(\d*)', rng.strip())
            if not m or (not m.group(1) and not m.group(2)):
                return h.send(416, b'', 'text/plain', {'Content-Range': 'bytes */%d' % size})
            a, b = m.groups()
            if a:
                start = int(a)
                if b:
                    end = min(end, int(b))
            else:
                start = max(0, size - int(b))
            if start >= size or end < start:
                return h.send(416, b'', 'text/plain', {'Content-Range': 'bytes */%d' % size})
        fd = os.open(str(rf), os.O_RDONLY | getattr(os, 'O_NOFOLLOW', 0))
        try:
            if not stat.S_ISREG(os.fstat(fd).st_mode):
                return h.send(403, b'{"error":"FORBIDDEN"}')
            length = end - start + 1
            h.send_response(206 if rng else 200)
            h.send_header('Content-Type', mime)
            h.send_header('Accept-Ranges', 'bytes')
            h.send_header('Content-Length', str(length))
            if rng:
                h.send_header('Content-Range', 'bytes %d-%d/%d' % (start, end, size))
            h.send_header('Cache-Control', cache)
            h.send_header('X-Content-Type-Options', 'nosniff')
            h.end_headers()
            if h.command == 'HEAD':
                return
            with os.fdopen(fd, 'rb') as stream:
                fd = -1
                stream.seek(start)
                while length > 0:
                    buf = stream.read(min(262144, length))
                    if not buf:
                        break
                    h.wfile.write(buf); length -= len(buf)
        finally:
            if fd >= 0:
                os.close(fd)
    except (OSError, BrokenPipeError, ConnectionResetError):
        pass


WEB = None


# Abyss theme (MIT, github.com/AumGupta/abyss-jellyfin), shipped unchanged in app/abyss/:
# /web/abyss/* = theme CSS, /web/ui/* = Spotlight; both are linked into index.html when it is served,
# so the Jellyfin files themselves stay untouched.
ABYSS_HEAD = b'<link rel="stylesheet" href="abyss/abyss.css" data-bmc-abyss>'
ABYSS_BODY = b'<script src="ui/spotlight-loader.js" data-abyss-spotlight></script>'


def serve_web(h, rel):
    rel = urllib.parse.unquote(rel or 'index.html')
    if rel in ('', '/'):
        rel = 'index.html'
    root = (S.ROOT / 'jfweb').resolve()
    if rel.startswith('abyss/') or rel.startswith('ui/'):
        root = (S.ROOT / 'abyss').resolve()
        rel = rel[len('abyss/'):] if rel.startswith('abyss/') else rel
    try:
        f = (root / rel).resolve(strict=True)
        if root not in f.parents or not f.is_file():
            raise OSError
    except OSError:
        return h.send(404, b'{"error":"NOT_FOUND"}')
    mime = mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
    if f.suffix == '.js':
        mime = 'text/javascript; charset=utf-8'
    elif f.suffix in ('.html', '.css', '.json', '.txt'):
        mime = (mime or 'text/plain') + '; charset=utf-8'
    elif f.suffix == '.woff2':
        mime = 'font/woff2'
    hashed = bool(re.search(r'\.[0-9a-f]{16,}\.', f.name))
    cache = 'public, max-age=31536000, immutable' if hashed else 'no-cache'
    data = f.read_bytes()
    if rel == 'index.html' and root == (S.ROOT / 'jfweb').resolve() and (S.ROOT / 'abyss' / 'abyss.css').is_file():
        data = data.replace(b'</head>', ABYSS_HEAD + b'</head>', 1).replace(b'</body>', ABYSS_BODY + b'</body>', 1)
    etag = '"%x-%x"' % (int(f.stat().st_mtime), len(data))
    if h.headers.get('If-None-Match') == etag:
        h.send_response(304); h.send_header('ETag', etag); h.end_headers(); return
    return h.send(200, data, mime, {'Cache-Control': cache, 'ETag': etag, 'X-Frame-Options': 'SAMEORIGIN'})


# ---------------------------------------------------------------- Hauptweiche
def handle(h, method):
    """True, wenn die Anfrage hier beantwortet wurde."""
    u = urllib.parse.urlsplit(h.path)
    path = u.path
    # optionales Präfix /emby oder /jellyfin (manche Apps)
    for pre in ('/emby/', '/mediabrowser/', '/jellyfin/'):
        if path.lower().startswith(pre):
            path = path[len(pre) - 1:]
    p = path.lower().rstrip('/') or '/'
    if p == '/' and method in ('GET', 'HEAD'):
        h.send(302, b'', 'text/plain', {'Location': '/web/'}); return True
    if path == '/web' or path.lower() == '/web/index.html' and False:
        h.send(302, b'', 'text/plain', {'Location': '/web/'}); return True
    if path.lower().startswith('/web/') and method in ('GET', 'HEAD') and not p.startswith('/web/configurationpage'):
        serve_web(h, path[5:]); return True
    try:
        r = route(h, method, path, p)
    except (BrokenPipeError, ConnectionResetError):
        return True
    if r is False:
        return False
    return True


def route(h, method, path, p):
    sid = server_id()
    q = qparams(h)
    parts = path.strip('/').split('/')
    lp = [x.lower() for x in parts]

    # ---------- öffentlich
    if p in ('/system/info/public', '/system/info'):
        user = current_user(h)
        info = {'LocalAddress': ('https' if S.TLS_CERT and S.TLS_KEY else 'http') + '://' + (h.headers.get('Host') or ''),
                'ServerName': PRODUCT, 'Version': SERVER_VERSION, 'ProductName': 'Jellyfin Server', 'OperatingSystem': 'Linux',
                'Id': sid, 'StartupWizardCompleted': True}
        if p == '/system/info':
            if not user:
                return J(h, {'error': 'AUTH_REQUIRED'}, 401)
            info.update(OperatingSystemDisplayName='WD My Cloud', HasPendingRestart=False, IsShuttingDown=False,
                        SupportsLibraryMonitor=False, WebSocketPortNumber=0, CompletedInstallations=[], CanSelfRestart=False,
                        CanLaunchWebBrowser=False, ProgramDataPath='', WebPath='', ItemsByNamePath='', CachePath='', LogPath='',
                        InternalMetadataPath='', TranscodingTempPath='', CastReceiverApplications=[], HasUpdateAvailable=False,
                        EncoderLocation='System', SystemArchitecture='Arm')
        return J(h, info)
    if p == '/system/ping':
        return J(h, PRODUCT)
    if p == '/system/endpoint':
        return J(h, {'IsLocal': True, 'IsInNetwork': True})
    if p == '/branding/configuration':
        return J(h, {'LoginDisclaimer': '', 'CustomCss': '', 'SplashscreenEnabled': False})
    if p in ('/branding/css', '/branding/css.css'):
        h.send(200, b'', 'text/css; charset=utf-8', {}); return True
    if p == '/users/public':
        return J(h, [])
    if p == '/quickconnect/enabled':
        return J(h, False)
    if p == '/users/authenticatebyname' and method == 'POST':
        return login(h, sid)
    if p == '/socket':
        return h.send(404, b'', 'text/plain', {})
    if p.startswith('/localization/'):
        return localization(h, p)

    # ---------- ab hier angemeldet
    user = current_user(h)
    if not user:
        if p.startswith(('/videos/', '/audio/', '/items/')) and '/images/' in p:
            pass  # Bilder dürfen ohne Anmeldung (tragen keine geheimen Daten)
        else:
            return J(h, {'error': 'AUTH_REQUIRED'}, 401) if is_api(p) else False
    cat = catalog()
    state = user_state(user[0]) if user else ({}, set())

    if p == '/sessions/logout' and method == 'POST':
        S.accounts.logout(auth_token(h)); return none(h)
    if p in ('/users/me',) or (len(lp) == 2 and lp[0] == 'users' and norm_id(lp[1]) and method == 'GET'):
        return J(h, user_dto(user, sid))
    if p == '/users' and method == 'GET':
        if user[2] != 'admin':
            return J(h, [user_dto(user, sid)])
        return J(h, [user_dto((u['id'], u['name'], u['role']), sid) for u in S.accounts.list_users()])
    if p == '/users/configuration' or (len(lp) == 3 and lp[0] == 'users' and lp[2] == 'configuration'):
        if method == 'POST':
            cfg = body_json(h)
            with S.sqlite_session(S.DATA / 'library.sqlite') as c:
                c.execute('INSERT OR REPLACE INTO jf_userconfig(user_id,payload) VALUES(?,?)', (user[0], json.dumps(cfg)[:20000]))
            return none(h)
    if lp[0] == 'displaypreferences' and len(lp) == 2:
        return display_prefs(h, method, user, lp[1], q)
    if p in ('/userviews',) or (len(lp) == 3 and lp[0] == 'users' and lp[2] == 'views'):
        views = [cat['items'][i] for i in cat['libs']]
        return J(h, {'Items': [dto(cat, o, state, sid) for o in views], 'TotalRecordCount': len(views), 'StartIndex': 0})
    if p == '/userviews/groupingoptions' or (len(lp) == 4 and lp[2] == 'groupingoptions'):
        return J(h, [{'Name': cat['items'][i]['name'], 'Id': i} for i in cat['libs']])
    if p in ('/useritems/resume', '/items/resume') or (len(lp) == 4 and lp[0] == 'users' and lp[2] == 'items' and lp[3] == 'resume'):
        return page(h, cat, resume_list(cat, state, q), q, state, sid)
    if p in ('/items/latest',) or (len(lp) == 4 and lp[0] == 'users' and lp[2] == 'items' and lp[3] == 'latest'):
        return latest(h, cat, state, q, sid)
    if p == '/shows/nextup':
        return page(h, cat, next_up(cat, state, q), q, state, sid)
    if p == '/shows/upcoming':
        return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})
    if len(lp) == 3 and lp[0] == 'shows' and lp[2] in ('seasons', 'episodes'):
        sid_ = norm_id(lp[1]); ser = cat['items'].get(sid_)
        if not ser:
            return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})
        if lp[2] == 'seasons':
            pool = [cat['items'][z] for z in ser['children']]
        else:
            season = norm_id(q.get('seasonid', ''))
            pool = [cat['items'][e] for e in (cat['items'][season]['children'] if season in cat['items'] else leaf_ids(cat, ser))]
        return page(h, cat, pool, q, state, sid)
    if p in ('/items', '/users/%s/items' % (lp[1] if len(lp) > 1 else '')) and method == 'GET':
        return page(h, cat, query_items(cat, q, user, state), q, state, sid)
    if p == '/items/filters' or p == '/items/filters2':
        pool = query_items(cat, q, user, state)
        gs = sorted({g for o in pool for g in o.get('genres', [])})
        ys = sorted({o['year'] for o in pool if o.get('year')}, reverse=True)
        if p.endswith('2'):
            return J(h, {'Genres': [{'Name': g, 'Id': _h('genre', g) + '00'} for g in gs], 'Tags': []})
        return J(h, {'Genres': gs, 'Tags': [], 'OfficialRatings': [], 'Years': ys})
    if p == '/items/counts':
        its = cat['items'].values()
        cnt = lambda t: sum(1 for o in its if o['type'] == t)
        return J(h, {'MovieCount': cnt('Movie'), 'SeriesCount': cnt('Series'), 'EpisodeCount': cnt('Episode'), 'SongCount': cnt('Audio'),
                     'AlbumCount': cnt('MusicAlbum'), 'ArtistCount': 0, 'ProgramCount': 0, 'TrailerCount': 0, 'MusicVideoCount': 0,
                     'BoxSetCount': 0, 'BookCount': 0, 'ItemCount': len(cat['items'])})
    if p in ('/genres', '/musicgenres', '/studios', '/persons', '/artists', '/artists/albumartists'):
        if p == '/genres':
            gs = sorted({g for o in query_items(cat, q, user, state) for g in o.get('genres', [])})
            return J(h, {'Items': [{'Name': g, 'Id': _h('genre', g) + '00', 'Type': 'Genre', 'ServerId': sid, 'ImageTags': {}} for g in gs],
                         'TotalRecordCount': len(gs), 'StartIndex': 0})
        return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})
    if p == '/search/hints':
        q2 = dict(q); q2['recursive'] = 'true'
        pool = query_items(cat, q2, user, state)[:int(q.get('limit') or 30)]
        hints = [{'ItemId': o['jid'], 'Id': o['jid'], 'Name': o['name'], 'Type': o['type'], 'MediaType': 'Video' if o.get('kind') == 'video' else ('Audio' if o.get('kind') == 'audio' else None),
                  'PrimaryImageTag': o.get('cover_tag'), 'ProductionYear': o.get('year'), 'IsFolder': bool(o.get('folder'))} for o in pool]
        return J(h, {'SearchHints': hints, 'TotalRecordCount': len(hints)})

    # Favoriten / Gesehen
    m = re.fullmatch(r'/(?:users/[0-9a-f-]+/)?(favoriteitems|userfavoriteitems|playeditems|userplayeditems)/([0-9a-f-]+)', p)
    if m and method in ('POST', 'DELETE'):
        iid = norm_id(m.group(2)); o = cat['items'].get(iid)
        if not o:
            return J(h, {'error': 'NOT_FOUND'}, 404)
        on = method == 'POST'
        if 'favorite' in m.group(1):
            with S.sqlite_session(S.DATA / 'library.sqlite') as c:
                if on:
                    c.execute('INSERT OR IGNORE INTO jf_favorites(user_id,item_id) VALUES(?,?)', (user[0], iid))
                else:
                    c.execute('DELETE FROM jf_favorites WHERE user_id=? AND item_id=?', (user[0], iid))
        else:
            now = int(time.time())
            with S.sqlite_session(S.DATA / 'library.sqlite') as c:
                for leaf in leaf_ids(cat, o):
                    mid = cat['items'][leaf]['mid']
                    if on:
                        c.execute('INSERT INTO playback_progress(user_id,media_id,position,duration,updated,completed) VALUES(?,?,0,0,?,1) '
                                  'ON CONFLICT(user_id,media_id) DO UPDATE SET position=0,completed=1,updated=excluded.updated', (user[0], mid, now))
                    else:
                        c.execute('DELETE FROM playback_progress WHERE user_id=? AND media_id=?', (user[0], mid))
        return J(h, user_data(cat, o, user_state(user[0])))
    m = re.fullmatch(r'/(?:users/[0-9a-f-]+/items|useritems)/([0-9a-f-]+)/userdata', p)
    if m:
        o = cat['items'].get(norm_id(m.group(1)))
        return J(h, user_data(cat, o, state)) if o else J(h, {'error': 'NOT_FOUND'}, 404)

    # Einzelnes Element + Zubehör
    m = re.fullmatch(r'/(?:users/[0-9a-f-]+/)?items/([0-9a-f-]{32,36})(?:/(.*))?', p)
    if m:
        iid = norm_id(m.group(1)); rest = m.group(2) or ''
        o = cat['items'].get(iid)
        if rest.startswith('images'):
            return image(h, cat, o, rest)
        if not o:
            return J(h, {'error': 'NOT_FOUND'}, 404)
        if rest == '' and method == 'GET':
            return J(h, dto(cat, o, state, sid, full=True))
        if rest == 'playbackinfo':
            body = body_json(h) if method == 'POST' else {}
            if blocked(o):
                return J(h, {'MediaSources': [], 'PlaySessionId': secrets.token_hex(16), 'ErrorCode': 'NotAllowed'})
            return J(h, {'MediaSources': [media_source(o, state)], 'PlaySessionId': secrets.token_hex(16)})
        if rest in ('similar', 'instantmix'):
            pool = [x for x in cat['items'].values() if x['type'] == o['type'] and x['jid'] != o['jid'] and x['lib'] == o['lib']]
            import random
            random.shuffle(pool)
            return page(h, cat, pool, {'limit': q.get('limit') or '12'}, state, sid)
        if rest in ('localtrailers', 'specialfeatures'):
            return J(h, [])
        if rest == 'thememedia':
            empty = {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0, 'OwnerId': iid}
            return J(h, {'ThemeVideosResult': empty, 'ThemeSongsResult': empty, 'SoundtrackSongsResult': empty})
        if rest == 'intros':
            return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})
        if rest == 'ancestors':
            out = []; cur = o.get('parent')
            while cur and cur in cat['items']:
                out.append(dto(cat, cat['items'][cur], state, sid)); cur = cat['items'][cur].get('parent')
            return J(h, out)
        if rest == 'criticreviews':
            return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})
        if rest in ('download', 'file'):
            if o.get('folder'):
                return J(h, {'error': 'NOT_FOUND'}, 404)
            return send_file(h, o['path'], mime_for(o))
        return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})
    if p == '/playback/bitratetest':
        try:
            n = max(1, min(int(q.get('size') or 500000), 10_000_000))
        except ValueError:
            n = 500000
        return h.send(200, os.urandom(n), 'application/octet-stream', {})
    if p.startswith('/mediasegments/'):
        return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})

    # Streams
    m = re.fullmatch(r'/(videos|audio)/([0-9a-f-]{32,36})/(?:stream|universal|main|master)(?:\.[a-z0-9]+)?', p)
    if m:
        o = cat['items'].get(norm_id(m.group(2)))
        if not o or o.get('folder'):
            return J(h, {'error': 'NOT_FOUND'}, 404)
        if blocked(o):
            return J(h, {'error': 'UNSUPPORTED_4K_NAS'}, 403)
        return send_file(h, o['path'], mime_for(o))
    m = re.fullmatch(r'/videos/([0-9a-f-]{32,36})/.*', p)
    if m and '/images/' in p:
        return image(h, cat, cat['items'].get(norm_id(m.group(1))), p.split('/', 3)[3])

    # Wiedergabe-Meldungen
    if p in ('/sessions/playing', '/sessions/playing/progress', '/sessions/playing/stopped') and method == 'POST':
        return report(h, cat, user, p)
    if p in ('/sessions/playing/ping',):
        return none(h)
    if p.startswith('/sessions/capabilities'):
        body_json(h); return none(h)
    if p == '/sessions':
        return J(h, [])
    if p in ('/web/configurationpages', '/plugins', '/packages', '/repositories', '/scheduledtasks', '/notifications/types',
             '/livetv/channels', '/channels', '/playlists', '/collections', '/syncplay/list', '/devices'):
        if p == '/channels' or p == '/livetv/channels':
            return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})
        return J(h, [])
    if p == '/livetv/info':
        return J(h, {'Services': [], 'IsEnabled': False, 'EnabledUsers': []})
    if p == '/system/configuration':
        return J(h, {'EnableMetrics': False, 'IsStartupWizardCompleted': True, 'UICulture': 'de', 'ServerName': PRODUCT,
                     'EnableFolderView': False, 'EnableGroupingIntoCollections': False, 'DisplaySpecialsWithinSeasons': True,
                     'EnableExternalContentInSuggestions': False, 'QuickConnectAvailable': False, 'LibraryMonitorDelay': 60,
                     'ActivityLogRetentionDays': 30, 'CastReceiverApplications': []})
    if p.startswith('/system/configuration/'):
        return J(h, {})
    if p == '/library/virtualfolders' or p == '/library/mediafolders':
        lst = [{'Name': cat['items'][i]['name'], 'ItemId': i, 'Id': i, 'CollectionType': cat['items'][i]['collection'],
                'Locations': [], 'Type': 'CollectionFolder', 'LibraryOptions': {}} for i in cat['libs']]
        return J(h, lst if p.endswith('virtualfolders') else {'Items': lst, 'TotalRecordCount': len(lst)})
    if p == '/library/refresh' and method == 'POST':
        if user[2] == 'admin' and S.scan_lock.acquire(blocking=False):
            threading.Thread(target=lambda: (S.run_scan('manual', lock_held=True), invalidate()), daemon=True).start()
        return none(h)
    if is_api(p):
        key = method + ' ' + p
        if key not in _unknown_logged and len(_unknown_logged) < 500:
            _unknown_logged.add(key)
            print('JF unbekannt:', key, flush=True)
        if method == 'GET':
            return J(h, {'Items': [], 'TotalRecordCount': 0, 'StartIndex': 0})
        return none(h)
    return False


API_ROOTS = ('system', 'branding', 'users', 'user', 'useritems', 'userviews', 'items', 'shows', 'movies', 'videos', 'audio', 'sessions',
             'displaypreferences', 'localization', 'quickconnect', 'genres', 'musicgenres', 'studios', 'persons', 'artists',
             'search', 'livetv', 'channels', 'playlists', 'collections', 'plugins', 'packages', 'scheduledtasks', 'library',
             'web', 'notifications', 'syncplay', 'devices', 'mediasegments', 'favoriteitems', 'userfavoriteitems', 'playeditems',
             'userplayeditems', 'repositories', 'playback', 'startup', 'trickplay', 'environment', 'auth', 'tmdb', 'lyrics', 'backup')


def is_api(p):
    return p.strip('/').split('/')[0] in API_ROOTS


def mime_for(o):
    ext = '.' + (o.get('container') or '')
    return S.MIME.get(ext, mimetypes.guess_type('x' + ext)[0] or 'application/octet-stream')


def image(h, cat, o, rest):
    if not o or not o.get('cover'):
        return h.send(404, b'', 'text/plain', {})
    cover = Path(o['cover'])
    try:
        if cover.is_symlink() or cover.stat().st_size > S.COVER_MAX_BYTES:
            return h.send(404, b'', 'text/plain', {})
    except OSError:
        return h.send(404, b'', 'text/plain', {})
    mime = 'image/png' if cover.suffix.lower() == '.png' else 'image/jpeg'
    return send_file(h, cover, mime, 'public, max-age=604800')


def latest(h, cat, state, q, sid):
    pid = norm_id(q.get('parentid', ''))
    lib = cat['items'].get(pid, {}).get('lib') if pid else None
    try:
        limit = int(q.get('limit') or 16)
    except ValueError:
        limit = 16
    types = {t.lower() for t in csv(q.get('includeitemtypes'))}
    pool = []
    for o in cat['items'].values():
        if lib is not None and o['lib'] != lib:
            continue
        if o['type'] in ('Movie', 'Video', 'Series', 'MusicAlbum') and (not types or o['type'].lower() in types or
                                                                        ('episode' in types and o['type'] == 'Series')):
            pool.append(o)
    pool.sort(key=lambda o: -(o.get('date') or 0))
    return J(h, [dto(cat, o, state, sid) for o in pool[:limit]])


def report(h, cat, user, p):
    d = body_json(h)
    iid = norm_id(str(d.get('ItemId') or ''))
    o = cat['items'].get(iid)
    if not o or o.get('folder'):
        return none(h)
    pos = int((d.get('PositionTicks') or 0) / TICKS)
    now = int(time.time())
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        r = c.execute('SELECT duration FROM playback_progress WHERE user_id=? AND media_id=?', (user[0], o['mid'])).fetchone()
        dur = int(r[0]) if r and r[0] else 0
        ticks = d.get('RunTimeTicks') or (d.get('NowPlayingItem') or {}).get('RunTimeTicks')
        if ticks:
            dur = int(ticks / TICKS)
        done = 1 if (dur and pos >= dur * 0.9) else 0
        if p.endswith('stopped') and done:
            pos = 0
        c.execute('INSERT INTO playback_progress(user_id,media_id,position,duration,updated,completed) VALUES(?,?,?,?,?,?) '
                  'ON CONFLICT(user_id,media_id) DO UPDATE SET position=excluded.position,duration=CASE WHEN excluded.duration>0 THEN excluded.duration ELSE playback_progress.duration END,'
                  'updated=excluded.updated,completed=CASE WHEN excluded.completed=1 THEN 1 ELSE playback_progress.completed END',
                  (user[0], o['mid'], pos, dur, now, done))
    return none(h)


def display_prefs(h, method, user, pref_id, q):
    client = (q.get('client') or 'emby')[:40]
    if method == 'POST':
        d = body_json(h)
        with S.sqlite_session(S.DATA / 'library.sqlite') as c:
            c.execute('INSERT OR REPLACE INTO jf_displayprefs(user_id,pref_id,client,payload) VALUES(?,?,?,?)',
                      (user[0], pref_id[:80], client, json.dumps(d)[:50000]))
        return none(h)
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        r = c.execute('SELECT payload FROM jf_displayprefs WHERE user_id=? AND pref_id=? AND client=?', (user[0], pref_id[:80], client)).fetchone()
    if r:
        try:
            return J(h, json.loads(r[0]))
        except ValueError:
            pass
    return J(h, {'Id': pref_id, 'SortBy': 'SortName', 'RememberIndexing': False, 'PrimaryImageHeight': 250, 'PrimaryImageWidth': 250,
                 'CustomPrefs': {}, 'ScrollDirection': 'Horizontal', 'ShowBackdrop': True, 'RememberSorting': False,
                 'SortOrder': 'Ascending', 'ShowSidebar': False, 'Client': client})


def localization(h, p):
    if p == '/localization/options':
        return J(h, [{'Name': 'Deutsch', 'Value': 'de'}, {'Name': 'English', 'Value': 'en-US'}])
    if p == '/localization/cultures':
        return J(h, [{'Name': 'German', 'DisplayName': 'Deutsch', 'TwoLetterISOLanguageName': 'de', 'ThreeLetterISOLanguageName': 'ger',
                      'ThreeLetterISOLanguageNames': ['ger', 'deu']},
                     {'Name': 'English', 'DisplayName': 'English', 'TwoLetterISOLanguageName': 'en', 'ThreeLetterISOLanguageName': 'eng',
                      'ThreeLetterISOLanguageNames': ['eng']}])
    if p == '/localization/countries':
        return J(h, [{'Name': 'DE', 'DisplayName': 'Deutschland', 'TwoLetterISORegionName': 'DE', 'ThreeLetterISORegionName': 'DEU'}])
    return J(h, [])


def login(h, sid):
    d = body_json(h)
    name = str(d.get('Username') or '')[:128]
    pw = str(d.get('Pw') or d.get('Password') or '')[:256]
    client = h.client_address[0]
    now = time.time()
    with S.login_lock:
        hits = [t for t in S.login_attempts.get('jf:' + client, []) if now - t < 900]
        if len(hits) >= 5:
            return J(h, {'error': 'Zu viele Versuche. Bitte 15 Minuten warten.'}, 429)
        S.login_attempts['jf:' + client] = hits
    fields = auth_fields(h)
    device = (fields.get('Device') or 'Browser') + ' · ' + (fields.get('Client') or 'Jellyfin Web')
    token = S.accounts.login(name, pw, True, urllib.parse.unquote(device)[:80])
    if not token:
        with S.login_lock:
            S.login_attempts.setdefault('jf:' + client, []).append(now)
        return J(h, {'error': 'Benutzername oder Passwort falsch.'}, 401)
    with S.login_lock:
        S.login_attempts.pop('jf:' + client, None)
    user = S.accounts.user(token)
    ud = user_dto(user, sid)
    session = {'PlayState': {'CanSeek': False, 'IsPaused': False, 'IsMuted': False, 'RepeatMode': 'RepeatNone'},
               'AdditionalUsers': [], 'Capabilities': {'PlayableMediaTypes': [], 'SupportedCommands': []},
               'RemoteEndPoint': client, 'PlayableMediaTypes': [], 'Id': secrets.token_hex(16), 'UserId': ud['Id'],
               'UserName': user[1], 'Client': fields.get('Client', ''), 'LastActivityDate': iso(now),
               'DeviceName': fields.get('Device', ''), 'DeviceId': fields.get('DeviceId', ''),
               'ApplicationVersion': fields.get('Version', ''), 'IsActive': True, 'SupportsMediaControl': False,
               'SupportsRemoteControl': False, 'HasCustomDeviceName': False, 'ServerId': sid, 'SupportedCommands': []}
    return J(h, {'User': ud, 'SessionInfo': session, 'AccessToken': token, 'ServerId': sid})
