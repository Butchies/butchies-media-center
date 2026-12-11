"""Metadaten für das Butchies Media Center: Plakate, Hintergründe, Logos, Beschreibung, Genres, Schauspieler.

Quellen (in dieser Reihenfolge, die eigene Datei gewinnt immer):
  1. lokale Dateien neben dem Film / im Serienordner: Film.nfo, movie.nfo, tvshow.nfo, Film-fanart.jpg, fanart.jpg …
  2. TMDB (themoviedb.org) – nur wenn im Dashboard → Plugins → „TMDb-Metadaten“ ein eigener API-Schlüssel eingetragen ist.
Heruntergeladene Bilder liegen in data/meta/ – die Mediendateien und Ordner des Nutzers werden nie verändert.
"""
import hashlib
import json
import os
import re
import ssl
import threading
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

import jf_sources
from pathlib import Path

S = None
A = None  # jf_api
_wake = threading.Event()
_state = {'running': False, 'done': 0, 'total': 0, 'last_error': '', 'last_run': 0, 'saved': 0}
TMDB_API = os.environ.get('BMC_TMDB_API', 'https://api.themoviedb.org/3')   # Umgebungsvariablen nur für Tests
TMDB_IMG = os.environ.get('BMC_TMDB_IMG', 'https://image.tmdb.org/t/p/')
IMG_EXT = ('.jpg', '.jpeg', '.png', '.webp')
MAX_IMG = 15 * 1024 * 1024
RETRY_NONE = 7 * 86400     # nichts gefunden -> nach 7 Tagen erneut versuchen (ältere Einträge)
RETRY_NONE_NEW = 6 * 3600  # neu hinzugekommene Filme/Serien (jünger als 3 Tage): schon nach 6 Stunden
NEW_AGE = 3 * 86400
RETRY_ERR = 6 * 3600       # Netzfehler -> nach 6 Stunden
RECHECK = 6 * 3600         # Sicherheitsnetz für den Hintergrundlauf
RETRY_REV = 'v3.88'        # erhöhen = alle „Nicht gefunden“ einmal erneut versuchen


def setup(server_module, api_module):
    global S, A
    S, A = server_module, api_module
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        c.execute('CREATE TABLE IF NOT EXISTS jf_meta (key TEXT PRIMARY KEY, sig TEXT NOT NULL, data TEXT NOT NULL, '
                  'tmdb_status TEXT, tmdb_at REAL)')
        # eigene Änderungen (Metadaten bearbeiten / Identifizieren) – haben Vorrang vor allem anderen
        c.execute('CREATE TABLE IF NOT EXISTS jf_edits (key TEXT PRIMARY KEY, data TEXT NOT NULL, updated REAL)')
        # Merker „Bilder neben dem Film schon geprüft/abgelegt“ – damit das nicht bei jedem Lauf wiederholt wird
        c.execute('CREATE TABLE IF NOT EXISTS jf_saved (key TEXT PRIMARY KEY, mark TEXT NOT NULL)')
    # Neue/entfernte Dateien oder Scan von Hand: Katalog neu aufbauen und Metadaten-Lauf starten
    if hasattr(S, 'SCAN_CHANGED_HOOKS'):
        S.SCAN_CHANGED_HOOKS.append(lambda: (A.invalidate(False), wake()))
    (S.DATA / 'meta' / 'img').mkdir(parents=True, exist_ok=True)
    (S.DATA / 'meta' / 'people').mkdir(parents=True, exist_ok=True)
    threading.Thread(target=_loop, name='jf-meta', daemon=True).start()


def wake():
    _wake.set()


def status():
    return dict(_state)


# ------------------------------------------------------------ Einstellungen
def settings():
    cfg = A.jf_settings().get('tmdb') or {}
    return {'ApiKey': cfg.get('ApiKey', ''), 'Language': cfg.get('Language') or 'de-DE',
            'Enabled': bool(cfg.get('Enabled', True)), 'Country': cfg.get('Country') or 'DE',
            'SaveLocal': bool(cfg.get('SaveLocal', False)), 'Fallback': bool(cfg.get('Fallback', True)),
            'PeopleEn': bool(cfg.get('PeopleEn', True)),
            'AutoCollections': bool(cfg.get('AutoCollections', True))}


def tmdb_on():
    s = settings()
    return bool(s['Enabled'] and s['ApiKey'].strip())


# ------------------------------------------------------------ lokale NFO-Dateien
def _txt(root, tag, limit=4000):
    e = root.find(tag)
    return (e.text or '').strip()[:limit] if e is not None and e.text else ''


def parse_nfo(path):
    try:
        p = Path(path)
        if p.is_symlink() or not p.is_file() or p.stat().st_size > 512 * 1024:
            return {}
        raw = p.read_bytes()
        # Kodi erlaubt eine Zeile mit Link nach dem XML – nur den XML-Teil lesen
        end = raw.rfind(b'>')
        root = ET.fromstring(raw[:end + 1]) if end > 0 else None
    except (OSError, ET.ParseError, ValueError):
        return {}
    if root is None or root.tag not in ('movie', 'episodedetails', 'tvshow', 'musicvideo'):
        return {}
    d = {}
    for k, tag in (('title', 'title'), ('original_title', 'originaltitle'), ('overview', 'plot'), ('tagline', 'tagline'),
                   ('official_rating', 'mpaa')):
        v = _txt(root, tag)
        if v:
            d[k] = v
    if not d.get('overview'):
        v = _txt(root, 'outline')
        if v:
            d['overview'] = v
    genres = [g.text.strip() for g in root.findall('genre') if g.text and g.text.strip()]
    if len(genres) == 1 and '/' in genres[0]:
        genres = [g.strip() for g in genres[0].split('/') if g.strip()]
    if genres:
        d['genres'] = genres[:12]
    studios = [g.text.strip() for g in root.findall('studio') if g.text and g.text.strip()]
    if studios:
        d['studios'] = studios[:6]
    for k, tag, n in (('tags', 'tag', 20), ('countries', 'country', 6)):
        vals = [g.text.strip()[:60] for g in root.findall(tag) if g.text and g.text.strip()]
        if vals:
            d[k] = vals[:n]
    v = _yt_id(_txt(root, 'trailer', 400))
    if v:
        d['trailer'] = v
    v = _txt(root, 'sorttitle', 200)
    if v:
        d['sort_name'] = v
    v = _txt(root, 'status', 30)
    if v.lower() in ('continuing', 'ended'):
        d['status'] = v.capitalize()
    date = _txt(root, 'premiered', 32) or _txt(root, 'aired', 32) or _txt(root, 'releasedate', 32)
    m = re.match(r'(\d{4})-(\d{2})-(\d{2})', date)
    if m:
        d['premiere'] = m.group(0)
    y = _txt(root, 'year', 4)
    if y.isdigit():
        d['year'] = int(y)
    elif m:
        d['year'] = int(m.group(1))
    r = _txt(root, 'rating', 8)
    if not r:
        e = root.find('ratings/rating/value')
        r = (e.text or '').strip() if e is not None else ''
    try:
        rv = float(r.replace(',', '.'))
        if 0 < rv <= 10:
            d['rating'] = round(rv, 1)
    except ValueError:
        pass
    people = []
    for a in root.findall('actor')[:25]:
        n = _txt(a, 'name', 120)
        if n:
            people.append({'name': n, 'role': _txt(a, 'role', 120), 'type': 'Actor'})
    for tag, typ in (('director', 'Director'), ('credits', 'Writer')):
        for e in root.findall(tag)[:4]:
            if e.text and e.text.strip():
                people.append({'name': e.text.strip()[:120], 'role': '', 'type': typ})
    if people:
        d['people'] = people
    ids = {}
    for u in root.findall('uniqueid'):
        t = (u.get('type') or '').lower()
        if u.text and t in ('tmdb', 'imdb', 'tvdb'):
            ids[t] = u.text.strip()
    for tag, t in (('tmdbid', 'tmdb'), ('imdbid', 'imdb'), ('tvdbid', 'tvdb')):
        v = _txt(root, tag, 40)
        if v:
            ids.setdefault(t, v)
    v = _txt(root, 'id', 40)
    if v.startswith('tt'):
        ids.setdefault('imdb', v)
    if ids:
        d['ids'] = ids
    return d


def _first(paths):
    root = S.MEDIA.resolve()
    for c in paths:
        try:
            if c.is_file() and not c.is_symlink() and root in c.resolve().parents and c.stat().st_size <= MAX_IMG:
                return c
        except OSError:
            pass
    return None


def _img_names(base, names):
    return [base / (n + e) for n in names for e in IMG_EXT]


def series_folder(ep_path):
    p = Path(ep_path).parent
    return p.parent if S.SEASON_FOLDER_RE.fullmatch(p.name) else p


def local_movie(o):
    src = Path(o['path'])
    nfo = parse_nfo(src.with_suffix('.nfo'))
    single = _single_video(src.parent)
    if not nfo and single:
        nfo = parse_nfo(src.parent / 'movie.nfo')
    names = [src.stem + '-fanart', src.stem + '-backdrop', src.stem + '.fanart']
    folder = ['fanart', 'backdrop', 'background'] if single else []
    bd = _first(_img_names(src.parent, names) + _img_names(src.parent, folder))
    if bd:
        nfo['backdrop'] = str(bd)
    return nfo


def local_episode(o):
    src = Path(o['path'])
    nfo = parse_nfo(src.with_suffix('.nfo'))
    th = _first(_img_names(src.parent, [src.stem + '-thumb', src.stem]))
    if th:
        nfo['thumb'] = str(th)
    return nfo


def local_series(folder):
    d = parse_nfo(folder / 'tvshow.nfo')
    for key, names in (('poster', ['poster', 'folder', 'cover']), ('backdrop', ['fanart', 'backdrop', 'background']),
                       ('logo', ['logo', 'clearlogo'])):
        f = _first(_img_names(folder, names))
        if f:
            d[key] = str(f)
    return d


def _single_video(folder):
    try:
        return sum(1 for e in os.scandir(folder) if e.is_file() and Path(e.name).suffix.lower() in S.VIDEO) <= 1
    except OSError:
        return False


def _sig(paths):
    out = []
    for p in paths:
        try:
            out.append('%x' % Path(p).stat().st_mtime_ns)
        except OSError:
            out.append('-')
    return ','.join(out)


def local_sig(o, kind):
    if kind == 'series':
        f = Path(o['_folder'])
        return _sig([f / 'tvshow.nfo', f]) + ('|t' if tmdb_on() else '')
    src = Path(o['path'])
    if not _single_cached(src.parent):
        # Mehrere Filme in einem Ordner: nur die eigenen Dateien des Films zählen. Früher zählte die Ordner-Zeit –
        # dann galt jeder neue Film im Ordner als Änderung ALLER anderen Filme dort, die alle neu gesucht wurden
        # (neue Filme kamen erst sehr spät dran, nicht gefundene verloren ihre Daten).
        own = [src.with_suffix('.nfo')] + _img_names(src.parent, [src.stem + '-fanart', src.stem + '-backdrop', src.stem + '.fanart'])
        return 'f:' + _sig_existing(own) + ('|t' if tmdb_on() else '')
    return _sig([src.with_suffix('.nfo'), src.parent / 'movie.nfo', src.parent]) + ('|t' if tmdb_on() else '')


_single_memo = {}


def _single_cached(folder):
    k = str(folder)
    if k not in _single_memo:
        _single_memo[k] = _single_video(folder)
    return _single_memo[k]


def _sig_existing(paths):
    out = []
    for p in paths:
        try:
            out.append('%s=%x' % (Path(p).name, Path(p).stat().st_mtime_ns))
        except OSError:
            pass
    return ','.join(out)


# ------------------------------------------------------------ TMDB
_ctx = None


def _ssl():
    global _ctx
    if _ctx is None:
        ctx = ssl.create_default_context()
        if not ctx.get_ca_certs():
            for f in (os.environ.get('SSL_CERT_FILE') or '', '/etc/ssl/certs/ca-certificates.crt', '/etc/ssl/cert.pem',
                      '/etc/pki/tls/certs/ca-bundle.crt', '/opt/etc/ssl/certs/ca-certificates.crt',
                      '/usr/local/share/ca-certificates/ca-certificates.crt', '/usr/share/ca-certificates/ca-bundle.crt',
                      str(S.ROOT / 'cacert.pem')):
                if f and os.path.isfile(f):
                    try:
                        ctx.load_verify_locations(f)
                        break
                    except (OSError, ssl.SSLError):
                        pass
        _ctx = ctx
    return _ctx


class TmdbError(Exception):
    pass


def tmdb(path, **params):
    s = settings()
    key = s['ApiKey'].strip()
    headers = {'Accept': 'application/json', 'User-Agent': 'ButchiesMediaCenter/3'}
    if len(key) > 40:  # Lese-Token (v4)
        headers['Authorization'] = 'Bearer ' + key
    else:
        params['api_key'] = key
    url = TMDB_API + path + '?' + urllib.parse.urlencode({k: v for k, v in params.items() if v not in (None, '')})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=20, context=_ssl()) as r:
                return json.loads(r.read(4_000_000).decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(2 + attempt * 3); continue
            if e.code == 404:
                return None
            if e.code == 401:
                raise TmdbError('TMDB-Schlüssel ungültig (401)')
            raise TmdbError('TMDB-Fehler %d' % e.code)
        except (urllib.error.URLError, OSError, ValueError) as e:
            if attempt == 2:
                raise TmdbError('Keine Verbindung zu TMDB: %s' % (getattr(e, 'reason', None) or e))
            time.sleep(2)
    raise TmdbError('TMDB antwortet nicht')


def download(tmdb_path, size, target):
    if not tmdb_path:
        return None
    return download_url(TMDB_IMG + size + tmdb_path, target)


def download_url(url, target):
    target = Path(target)
    if target.is_file() and target.stat().st_size > 0:
        return str(target)
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': jf_sources.UA}),
                                    timeout=30, context=_ssl()) as r:
            data = r.read(MAX_IMG + 1)
        if len(data) > MAX_IMG or len(data) < 100:
            return None
        tmp = target.with_suffix(target.suffix + '.part')
        tmp.write_bytes(data); os.replace(str(tmp), str(target))
        try:
            os.chmod(str(target), 0o666)  # damit du die Datei über Windows (Netzwerk) löschen/ändern kannst
        except OSError:
            pass
        return str(target)
    except (urllib.error.URLError, OSError):
        return None


def _imgfile(key, kind, tmdb_path):
    ext = Path(tmdb_path or '').suffix.lower() or '.jpg'
    return S.DATA / 'meta' / 'img' / ('%s-%s-%s%s' % (key, kind, hashlib.md5((tmdb_path or '').encode()).hexdigest()[:8], ext))


def _pick_logo(images, lang):
    logos = (images or {}).get('logos') or []
    for want in (lang[:2], 'en', None):
        for l in logos:
            if l.get('iso_639_1') == want and l.get('file_path', '').endswith('.png'):
                return l['file_path']
    return None


def _people(credits):
    out = []
    for c in ((credits or {}).get('cast') or [])[:20]:
        out.append({'name': c.get('name') or '', 'role': c.get('character') or '', 'type': 'Actor',
                    'tmdb': c.get('id'), 'profile': c.get('profile_path')})
    for c in ((credits or {}).get('crew') or []):
        if c.get('job') in ('Director', 'Screenplay', 'Writer') and len(out) < 30:
            out.append({'name': c.get('name') or '', 'role': '', 'type': 'Director' if c['job'] == 'Director' else 'Writer',
                        'tmdb': c.get('id'), 'profile': c.get('profile_path')})
    return [p for p in out if p['name']]


def _yt_id(text):
    """YouTube-Kennung aus Link oder Kodi-Adresse (plugin://…video_id=XYZ) holen."""
    m = re.search(r'(?:v=|video_id=|youtu\.be/|/embed/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])', text or '')
    return m.group(1) if m else ''


def _pick_trailer(videos, lang):
    """Besten YouTube-Trailer wählen: Trailer vor Teaser, eigene Sprache vor Englisch, offizielle zuerst."""
    best, score = '', -1
    for v in (videos or {}).get('results') or []:
        if v.get('site') != 'YouTube' or not v.get('key') or v.get('type') not in ('Trailer', 'Teaser'):
            continue
        sc = (4 if v['type'] == 'Trailer' else 0) + (2 if v.get('iso_639_1') == lang[:2] else 1 if v.get('iso_639_1') == 'en' else 0) + (1 if v.get('official') else 0)
        if sc > score:
            best, score = v['key'], sc
    return best


def fetch_hq_images(kind, key, tid):
    """Poster, Hintergrund und Logo eines schon erkannten Eintrags in Originalauflösung nachladen (nur was klappt wird ersetzt)."""
    lang = settings()['Language']
    d = tmdb('/%s/%s' % ('tv' if kind == 'series' else 'movie', tid), language=lang, append_to_response='images',
             include_image_language='%s,en,null' % lang[:2])
    out = {'hq': 1}
    if not d:
        return out
    for k, pth, name in (('poster', d.get('poster_path'), 'poster-hq'), ('backdrop', d.get('backdrop_path'), 'backdrop-hq')):
        f = download(pth, 'original', _imgfile(key, name, pth))
        if f:
            out[k] = f
    lp = _pick_logo(d.get('images'), lang)
    f = download(lp, 'original', _imgfile(key, 'logo-hq', lp))
    if f:
        out['logo'] = f
    return out


def fetch_trailer(kind, tid):
    lang = settings()['Language']
    d = tmdb('/%s/%s/videos' % ('tv' if kind == 'series' else 'movie', tid), language=lang, include_video_language='%s,en' % lang[:2])
    return _pick_trailer(d, lang) if d else ''


def more_queries(name):
    """Weitere Suchtexte wie bei Emby, wenn der ganze Titel nichts findet: ohne Untertitel (nach „ - “ / „:“),
    ohne Klammerzusätze, dann schrittweise kürzer (mindestens 2 Wörter)."""
    name = ' '.join(str(name or '').split())
    out = []
    def add(v):
        v = ' '.join(re.sub(r'[\[\]()]', ' ', v or '').split()).strip(' -:')
        if v and v.lower() != name.lower() and v.lower() not in [o.lower() for o in out]:
            out.append(v)
    add(re.sub(r'\s*[\[(][^\])]*[\])]\s*', ' ', name))
    for sep in (' - ', ': ', ' – '):
        if sep in name:
            add(name.split(sep)[0])
    words = name.split()
    for n in range(len(words) - 1, 1, -1):
        add(' '.join(words[:n]))
    return out[:6]


def _more_search(path, datekey, name, year, lang):
    """Letzte Suchwege vor Wikipedia: gekürzte Titel (nur mit passendem Jahr ±1) und die Suche auf Englisch."""
    yk = 'first_air_date_year' if 'tv' in path else 'year'
    if year:
        for v in more_queries(name):
            r = (tmdb(path, query=v, language=lang, include_adult='false') or {}).get('results') or []
            res = jf_sources.year_ok(r, year, datekey)
            if res:
                return res
    if lang[:2] != 'en':
        for v in [name] + (more_queries(name)[:2] if year else []):
            r = (tmdb(path, query=v, language='en-US', include_adult='false', **({yk: year} if year else {})) or {}).get('results') or []
            res = jf_sources.year_ok(r, year, datekey)
            if res:
                return res
    return []


def fetch_movie(key, name, year, ids, fallback=True):
    s = settings(); lang = s['Language']
    tid = (ids or {}).get('tmdb')
    if not tid and (ids or {}).get('imdb'):
        r = tmdb('/find/' + ids['imdb'], external_source='imdb_id') or {}
        hit = (r.get('movie_results') or [None])[0]
        tid = hit and hit.get('id')
    if not tid:
        res = (tmdb('/search/movie', query=name, year=year or '', language=lang, include_adult='false') or {}).get('results') or []
        if not res and year:
            res = (tmdb('/search/movie', query=name, language=lang, include_adult='false') or {}).get('results') or []
        if not res:  # andere Schreibweisen probieren (ue -> ü, ohne „Extended/Theatrical“ …), nur mit passendem Jahr
            for v in jf_sources.variants(name)[1:]:
                r = (tmdb('/search/movie', query=v, year=year or '', language=lang, include_adult='false') or {}).get('results') or []
                if not r and year:
                    r = (tmdb('/search/movie', query=v, language=lang, include_adult='false') or {}).get('results') or []
                res = jf_sources.year_ok(r, year, 'release_date')
                if res:
                    break
        if not res:
            res = _more_search('/search/movie', 'release_date', name, year, lang)
        if not res:
            return _fallback('movie', key, name, year) if fallback else None
        tid = res[0]['id']
    d = tmdb('/movie/%s' % tid, language=lang, append_to_response='credits,images,release_dates,keywords,videos',
             include_image_language='%s,en,null' % lang[:2])
    if not d:
        return None
    out = {'title': d.get('title'), 'original_title': d.get('original_title'), 'overview': d.get('overview') or '',
           'tagline': d.get('tagline') or '', 'genres': [g['name'] for g in d.get('genres') or []],
           'studios': [c['name'] for c in (d.get('production_companies') or [])[:4]],
           'premiere': d.get('release_date') or '', 'rating': round(d['vote_average'], 1) if d.get('vote_average') else None,
           'people': _people(d.get('credits')), 'ids': {'tmdb': str(d['id'])},
           'tags': [k['name'] for k in ((d.get('keywords') or {}).get('keywords') or [])[:15] if k.get('name')],
           'countries': [c['name'] for c in (d.get('production_countries') or [])[:4] if c.get('name')],
           'trailer': _pick_trailer(d.get('videos'), lang)}
    if d.get('imdb_id'):
        out['ids']['imdb'] = d['imdb_id']
    if out['premiere'][:4].isdigit():
        out['year'] = int(out['premiere'][:4])
    if not out['overview'] and lang[:2] != 'en':
        en = tmdb('/movie/%s' % tid, language='en-US') or {}
        out['overview'] = en.get('overview') or ''
    for r in ((d.get('release_dates') or {}).get('results') or []):
        if r.get('iso_3166_1') == s['Country']:
            cert = next((x.get('certification') for x in r.get('release_dates') or [] if x.get('certification')), '')
            if cert:
                out['official_rating'] = ('FSK-' + cert) if s['Country'] == 'DE' and cert.isdigit() else cert
    out['poster'] = download(d.get('poster_path'), 'original', _imgfile(key, 'poster-hq', d.get('poster_path')))
    out['backdrop'] = download(d.get('backdrop_path'), 'original', _imgfile(key, 'backdrop-hq', d.get('backdrop_path')))
    lp = _pick_logo(d.get('images'), lang)
    out['logo'] = download(lp, 'original', _imgfile(key, 'logo-hq', lp))
    out['hq'] = 1   # Bilder in Originalauflösung (TMDb „original“)
    return out


def fetch_series(key, name, year, ids, fallback=True):
    s = settings(); lang = s['Language']
    tid = (ids or {}).get('tmdb')
    if not tid and (ids or {}).get('tvdb'):
        r = tmdb('/find/' + ids['tvdb'], external_source='tvdb_id') or {}
        hit = (r.get('tv_results') or [None])[0]
        tid = hit and hit.get('id')
    if not tid and (ids or {}).get('imdb'):
        r = tmdb('/find/' + ids['imdb'], external_source='imdb_id') or {}
        hit = (r.get('tv_results') or [None])[0]
        tid = hit and hit.get('id')
    if not tid:
        res = (tmdb('/search/tv', query=name, first_air_date_year=year or '', language=lang) or {}).get('results') or []
        if not res and year:
            res = (tmdb('/search/tv', query=name, language=lang) or {}).get('results') or []
        if not res:
            for v in jf_sources.variants(name)[1:]:
                r = (tmdb('/search/tv', query=v, language=lang) or {}).get('results') or []
                res = jf_sources.year_ok(r, year, 'first_air_date')
                if res:
                    break
        if not res:
            res = _more_search('/search/tv', 'first_air_date', name, year, lang)
        if not res:
            return _fallback('series', key, name, year) if fallback else None
        tid = res[0]['id']
    d = tmdb('/tv/%s' % tid, language=lang, append_to_response='credits,images,content_ratings,external_ids,keywords,videos',
             include_image_language='%s,en,null' % lang[:2])
    if not d:
        return None
    out = {'title': d.get('name'), 'original_title': d.get('original_name'), 'overview': d.get('overview') or '',
           'tagline': d.get('tagline') or '', 'genres': [g['name'] for g in d.get('genres') or []],
           'studios': [c['name'] for c in (d.get('networks') or [])[:3]],
           'premiere': d.get('first_air_date') or '', 'rating': round(d['vote_average'], 1) if d.get('vote_average') else None,
           'people': _people(d.get('credits')), 'ids': {'tmdb': str(d['id'])},
           'status': 'Continuing' if d.get('in_production') else 'Ended',
           'tags': [k['name'] for k in ((d.get('keywords') or {}).get('results') or [])[:15] if k.get('name')],
           'countries': [c['name'] for c in (d.get('production_countries') or [])[:4] if c.get('name')],
           'trailer': _pick_trailer(d.get('videos'), lang)}

    ext = d.get('external_ids') or {}
    if ext.get('imdb_id'):
        out['ids']['imdb'] = ext['imdb_id']
    if ext.get('tvdb_id'):
        out['ids']['tvdb'] = str(ext['tvdb_id'])
    if out['premiere'][:4].isdigit():
        out['year'] = int(out['premiere'][:4])
    if not out['overview'] and lang[:2] != 'en':
        out['overview'] = (tmdb('/tv/%s' % tid, language='en-US') or {}).get('overview') or ''
    for r in ((d.get('content_ratings') or {}).get('results') or []):
        if r.get('iso_3166_1') == s['Country'] and r.get('rating'):
            out['official_rating'] = ('FSK-' + r['rating']) if s['Country'] == 'DE' and r['rating'].isdigit() else r['rating']
    out['poster'] = download(d.get('poster_path'), 'original', _imgfile(key, 'poster-hq', d.get('poster_path')))
    out['backdrop'] = download(d.get('backdrop_path'), 'original', _imgfile(key, 'backdrop-hq', d.get('backdrop_path')))
    lp = _pick_logo(d.get('images'), lang)
    out['logo'] = download(lp, 'w500', _imgfile(key, 'logo', lp))
    out['seasons'] = {}
    return out


def fetch_season(series_key, tid, season):
    s = settings()
    d = tmdb('/tv/%s/season/%d' % (tid, season), language=s['Language'])
    if not d:
        return {}
    eps = {}
    for e in d.get('episodes') or []:
        n = e.get('episode_number')
        if n is None:
            continue
        eps[n] = {'title': e.get('name') or '', 'overview': e.get('overview') or '', 'premiere': e.get('air_date') or '',
                  'rating': round(e['vote_average'], 1) if e.get('vote_average') else None, 'still': e.get('still_path')}
    poster = download(d.get('poster_path'), 'original', _imgfile(series_key, 's%d-hq' % season, d.get('poster_path')))
    return {'episodes': eps, 'poster': poster, 'overview': d.get('overview') or ''}


def person_image(tmdb_id, profile):
    target = S.DATA / 'meta' / 'people' / ('%s%s' % (int(tmdb_id), Path(profile or '').suffix or '.jpg'))
    if target.is_file():
        return str(target)
    if not tmdb_on() or not profile:
        return None
    return download(profile, 'h632', target)


_PI_LOCK = threading.Lock()


def person_info(tmdb_id):
    """Lebenslauf, Geburt, Tod und Ort eines Darstellers (Zwischenspeicher 30 Tage).
    Fehlt der Text in der eigenen Sprache und ist „Englisch als Ersatz“ an, kommt der englische."""
    try:
        tid = int(tmdb_id)
    except (TypeError, ValueError):
        return {}
    s = settings()
    f = S.DATA / 'meta' / 'people' / ('%d.json' % tid)
    try:
        c = json.loads(f.read_text('utf-8'))
        fresh = time.time() - c.get('at', 0) < 30 * 86400
        if fresh and c.get('lang') == s['Language'] and c.get('en') == s['PeopleEn']:
            return c
    except (OSError, ValueError):
        c = {}
    if not tmdb_on():
        return c
    with _PI_LOCK:
        try:
            d = tmdb('/person/%d' % tid, language=s['Language']) or {}
            bio, src = (d.get('biography') or '').strip(), s['Language'][:2]
            if not bio and s['PeopleEn'] and not s['Language'].startswith('en'):
                bio, src = ((tmdb('/person/%d' % tid, language='en-US') or {}).get('biography') or '').strip(), 'en'
        except TmdbError:
            return c
        c = {'bio': bio[:6000], 'src': src if bio else '', 'birth': d.get('birthday') or '', 'death': d.get('deathday') or '',
             'place': d.get('place_of_birth') or '', 'lang': s['Language'], 'en': s['PeopleEn'], 'at': time.time()}
        try:
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_text(json.dumps(c, ensure_ascii=False), 'utf-8')
        except OSError:
            pass
    return c


def person_credits(tmdb_id):
    """Alle Filme/Serien eines Darstellers laut TMDb (Zwischenspeicher 7 Tage): Liste von
    {type: movie|tv, id, title, date, year, poster, role}, neueste zuerst. Leer ohne TMDb-Schlüssel."""
    try:
        tid = int(tmdb_id)
    except (TypeError, ValueError):
        return []
    s = settings()
    f = S.DATA / 'meta' / 'people' / ('%d-credits3.json' % tid)
    cached = []
    try:
        c = json.loads(f.read_text('utf-8'))
        cached = c.get('items') or []
        if time.time() - c.get('at', 0) < 7 * 86400 and c.get('lang') == s['Language']:
            return cached
    except (OSError, ValueError):
        pass
    if not tmdb_on():
        return cached
    try:
        d = tmdb('/person/%d/combined_credits' % tid, language=s['Language']) or {}
    except TmdbError:
        return cached
    out, seen = [], set()
    for kind, rows in (('cast', d.get('cast') or []), ('crew', d.get('crew') or [])):
        for r in rows:
            mt = r.get('media_type')
            if mt not in ('movie', 'tv') or not r.get('id'):
                continue
            if kind == 'crew' and r.get('job') != 'Director':
                continue
            role = (r.get('character') or '').strip() if kind == 'cast' else 'Regie'
            gen = set(r.get('genre_ids') or [])
            if kind == 'cast':
                # Nur echte Schauspielrollen: keine Dokus, Talkshows, Shows, Auftritte als „sie selbst“, Moderation, Archivmaterial,
                # keine Zeichentrick-/Sprechrollen und keine Einträge ohne Rollenname
                if gen & {99, 10767, 10763, 10764, 16}:
                    continue
                if not role or re.search(r'(?i)\bself\b|himself|herself|selbst|archive|footage|\bhost\b|presenter|moderat|narrat|erzähl|podcast|guest|gast|interview|thanks|\bvoice\b|\bstimme\b|sprecher|synchron|uncredited|nicht genannt|cameo', role):
                    continue
            key = (mt, r['id'])
            if key in seen:
                continue
            seen.add(key)
            date = (r.get('release_date') if mt == 'movie' else r.get('first_air_date')) or ''
            out.append({'type': mt, 'id': r['id'], 'title': (r.get('title') if mt == 'movie' else r.get('name')) or '',
                        'date': date, 'year': date[:4], 'poster': r.get('poster_path') or '', 'role': role[:80]})
    out.sort(key=lambda x: x['date'] or '0000', reverse=True)
    uniq, tk = [], set()
    for x in out:
        k = (re.sub(r'\W+', '', x['title'].lower()), x['year'])
        if k in tk:
            continue
        tk.add(k); uniq.append(x)
    out = uniq[:200]
    try:
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps({'items': out, 'lang': s['Language'], 'at': time.time()}, ensure_ascii=False), 'utf-8')
    except OSError:
        pass
    return out


# ------------------------------------------------------------ Speicher
def _fallback(kind, key, name, year):
    """Wenn TMDb nichts findet: Deutsche Wikipedia/Wikidata fragen (kein Schlüssel nötig).
    Hat Wikidata eine TMDb-/IMDb-Nummer, holt TMDb damit die vollständigen Daten; sonst nehmen wir Titel,
    Beschreibung und Bild aus der Wikipedia."""
    if not settings()['Fallback']:
        return None
    try:
        hit = jf_sources.find(kind, name, year, _ssl())
    except Exception as e:  # nie abstürzen
        _state['last_error'] = 'Wikipedia: %s' % str(e)[:120]
        return None
    if not hit:
        return None
    fetch = fetch_series if kind == 'series' else fetch_movie
    for k in ('tmdb', 'imdb'):
        if (hit.get('ids') or {}).get(k):
            try:
                full = fetch(key, name, year, {k: hit['ids'][k]}, fallback=False)
            except TmdbError:
                full = None
            if full:
                full['source'] = 'TMDb über Wikidata'
                return full
    out = {'title': hit['title'], 'overview': hit['overview'], 'ids': {k: v for k, v in (hit.get('ids') or {}).items() if k == 'imdb'},
           'source': 'Wikipedia'}
    if year:
        out['year'] = int(year)
    if hit.get('thumb'):
        ext = Path(urllib.parse.urlparse(hit['thumb']).path).suffix.lower()
        ext = ext if ext in IMG_EXT else '.jpg'
        out['poster'] = download_url(hit['thumb'], S.DATA / 'meta' / 'img' / ('%s-poster-wiki%s' % (key, ext)))
    return out


def load_all():
    out = {}
    try:
        with S.sqlite_session(S.DATA / 'library.sqlite') as c:
            for k, d in c.execute('SELECT key,data FROM jf_meta'):
                try:
                    out[k] = json.loads(d)
                except ValueError:
                    pass
    except Exception:
        pass
    return out


def load_edits():
    out = {}
    try:
        with S.sqlite_session(S.DATA / 'library.sqlite') as c:
            for k, d in c.execute('SELECT key,data FROM jf_edits'):
                try:
                    out[k] = json.loads(d)
                except ValueError:
                    pass
    except Exception:
        pass
    return out


def save_edit(key, changes):
    old = load_edits().get(key) or {}
    old.update(changes)
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        c.execute('INSERT OR REPLACE INTO jf_edits(key,data,updated) VALUES(?,?,?)', (key, json.dumps(old, ensure_ascii=False), time.time()))


def drop_edit(key, fields):
    """Eigene Änderungen für bestimmte Felder verwerfen (z. B. „Alle Bilder ersetzen“)."""
    old = load_edits().get(key)
    if not old:
        return
    for f in fields:
        old.pop(f, None)
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        if old:
            c.execute('INSERT OR REPLACE INTO jf_edits(key,data,updated) VALUES(?,?,?)', (key, json.dumps(old, ensure_ascii=False), time.time()))
        else:
            c.execute('DELETE FROM jf_edits WHERE key=?', (key,))


def search(kind, name, year, ids):
    """Treffer für „Identifizieren“ (Jellyfin RemoteSearchResult)."""
    s = settings(); lang = s['Language']
    res = []
    tid = (ids or {}).get('tmdb')
    if tid:
        d = tmdb('/%s/%s' % ('tv' if kind == 'series' else 'movie', tid), language=lang)
        res = [d] if d else []
    elif (ids or {}).get('imdb'):
        r = tmdb('/find/' + ids['imdb'], external_source='imdb_id') or {}
        res = r.get('tv_results' if kind == 'series' else 'movie_results') or []
    elif (ids or {}).get('tvdb'):
        r = tmdb('/find/' + ids['tvdb'], external_source='tvdb_id') or {}
        res = r.get('tv_results' if kind == 'series' else 'movie_results') or []
    elif name:
        if kind == 'series':
            res = (tmdb('/search/tv', query=name, first_air_date_year=year or '', language=lang) or {}).get('results') or []
        else:
            res = (tmdb('/search/movie', query=name, year=year or '', language=lang, include_adult='false') or {}).get('results') or []
    out = []
    for r in res[:20]:
        date = r.get('first_air_date' if kind == 'series' else 'release_date') or ''
        x = {'Name': r.get('name' if kind == 'series' else 'title') or '', 'ProviderIds': {'Tmdb': str(r['id'])},
             'SearchProviderName': 'TheMovieDb', 'Overview': r.get('overview') or '', 'AlbumArtist': None, 'Artists': []}
        if date[:4].isdigit():
            x['ProductionYear'] = int(date[:4]); x['PremiereDate'] = date + 'T00:00:00.0000000Z'
        if r.get('poster_path'):
            x['ImageUrl'] = TMDB_IMG + 'w185' + r['poster_path']
        out.append(x)
    return out


def identify(kind, key, o, tmdb_id):
    """Treffer fest zuordnen und sofort neu laden."""
    # Neu identifizieren = komplett wechseln: alte eigene Änderungen (Titel, Bilder …) und alte IDs aus der NFO verwerfen,
    # sonst bleiben Titel/Beschreibung/Bilder des falschen Films stehen.
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        c.execute('DELETE FROM jf_edits WHERE key=?', (key,))
    save_edit(key, {'ids': {'tmdb': str(tmdb_id)}})
    local = local_series(Path(o['_folder'])) if kind == 'series' else local_movie(o)
    local['ids'] = {'tmdb': str(tmdb_id)}
    online = (fetch_series if kind == 'series' else fetch_movie)(key, local.get('title') or o['name'], None, local['ids'])
    data = merge(online, local) if online else local   # Online-Treffer gewinnt, Datei-Angaben füllen nur Lücken
    data['_online'] = online
    if online:
        try:
            replace_beside(kind, o, data)   # alte Bilder im Ordner durch die neuen ersetzen
        except Exception:
            pass
        for k in ('poster', 'backdrop', 'logo'):
            if online.get(k):
                data[k] = online[k]
    _save(key, local_sig(o, kind), data, 'ok' if online else 'none', time.time())
    if kind == 'series':  # Folgen mit der neuen Serie neu abgleichen
        cat = A.catalog(fresh=True)
        eps = [cat['items'][e]['mid'] for z in cat['items'][o['jid']]['children'] for e in cat['items'][z]['children']]
        seasons = list(cat['items'][o['jid']]['children'])
        with S.sqlite_session(S.DATA / 'library.sqlite') as c:
            for k in eps + seasons:
                c.execute('DELETE FROM jf_meta WHERE key=?', (k,))
    A.invalidate(False)
    wake()


def _save(key, sig, data, status_, at):
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        c.execute('INSERT OR REPLACE INTO jf_meta(key,sig,data,tmdb_status,tmdb_at) VALUES(?,?,?,?,?)',
                  (key, sig, json.dumps(data, ensure_ascii=False), status_, at))


def forget(keys):
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        for k in keys:
            c.execute('DELETE FROM jf_meta WHERE key=?', (k,))
    wake()


def merge(local, online):
    """Lokale Angaben gewinnen; Online-Daten füllen nur Lücken."""
    out = dict(online or {})
    for k, v in (local or {}).items():
        if v not in (None, '', [], {}):
            out[k] = v
    if online and local and online.get('ids'):
        out['ids'] = dict(online['ids'], **(local.get('ids') or {}))
    return out


# ------------------------------------------------------------ Hintergrund
def _work_list():
    cat = A.catalog(fresh=True)
    work = []
    for o in cat['items'].values():
        t = o.get('type')
        if t == 'Movie':
            work.append(('movie', o['mid'], o))
        elif t == 'Series':
            first = next((cat['items'][e] for z in o['children'] for e in cat['items'][z]['children']), None)
            if first:
                so = dict(o, _folder=str(series_folder(first['path'])))
                work.append(('series', o['jid'], so))
    for o in cat['items'].values():
        if o.get('type') == 'Episode':
            work.append(('episode', o['mid'], o))
    return work


def _loop():
    time.sleep(int(os.environ.get('BMC_META_DELAY', '30')))
    while True:
        _wake.clear()
        try:
            changed = _run_once()
            if changed:
                A.invalidate(False)
                try:
                    import jf_collections; jf_collections.wake()
                    import jf_themes; jf_themes.wake()
                except Exception:
                    pass
        except Exception as e:  # nie abstürzen
            _state['last_error'] = '%s: %s' % (type(e).__name__, str(e)[:160])
            print('JF Metadaten:', _state['last_error'], flush=True)
        _state['running'] = False
        # Kein Dauer-Takt mehr: der nächste Lauf startet, wenn der Scan Neues findet oder jemand Einstellungen ändert
        # (Sicherheitsnetz: spätestens nach 6 Stunden, z. B. für Wiederholungen nach Netzfehlern).
        _wake.wait(RECHECK)


def _run_once():
    work = _work_list()
    _single_memo.clear()
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        known = {k: (sig, st, at) for k, sig, st, at in c.execute('SELECT key,sig,tmdb_status,tmdb_at FROM jf_meta')}
    # Wie bei Emby: neu hinzugekommene Filme/Serien zuerst (jüngste Datei zuerst), Folgen danach in alter Reihenfolge
    order = {'movie': 0, 'series': 0, 'episode': 1}
    work.sort(key=lambda w: (order[w[0]], 0 if w[1] not in known else 1, -(w[2].get('date') or 0) if w[1] not in known else 0))
    meta = load_all()
    edits = load_edits()
    _state.update(running=True, done=0, total=len(work), last_run=time.time())
    online = tmdb_on()
    changed = 0
    season_cache = {}
    now = time.time()
    # Einmalig nach dem Update: „Nicht gefunden“ noch einmal versuchen (neue Suchwege + Wikipedia/Wikidata)
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        retry_none = c.execute("SELECT 1 FROM jf_saved WHERE key='_retry_none' AND mark=?", (RETRY_REV,)).fetchone() is None
    for kind, key, o in work:
        _state['done'] += 1
        sig = local_sig(o, kind)
        old = known.get(key)
        if old and (edits.get(key) or {}).get('lock_data'):
            continue  # „Daten sperren“: nichts mehr automatisch ändern
        need_online = online and kind != 'episode' and (
            not old or old[1] in (None, 'off') or
            (old[1] == 'none' and (retry_none or now - (old[2] or 0) > (RETRY_NONE_NEW if now - (o.get('date') or 0) < NEW_AGE else RETRY_NONE))) or
            (old[1] == 'error' and now - (old[2] or 0) > RETRY_ERR))
        if kind == 'episode':
            ser = meta.get(o['series_id']) or {}
            tid = (ser.get('ids') or {}).get('tmdb')
            ep_sig = sig + '|' + (tid or '')
            if old and old[0] == ep_sig:
                continue
            local = local_episode(o)
            online_ep = {}
            if online and tid and o.get('episode') is not None:
                sk = (tid, o['season'])
                if sk not in season_cache:
                    try:
                        season_cache[sk] = fetch_season(o['series_id'], tid, o['season'])
                    except TmdbError as e:
                        _state['last_error'] = str(e); season_cache[sk] = None
                    time.sleep(0.25)
                sea = season_cache[sk]
                if sea is None:
                    continue  # Netzfehler: später erneut
                ep = (sea.get('episodes') or {}).get(o['episode'])
                if ep:
                    online_ep = {k: v for k, v in ep.items() if k != 'still'}
                    if ep.get('still'):
                        online_ep['thumb'] = download(ep['still'], 'w780', _imgfile(key, 'still-hq', ep['still']))
                if sea.get('poster'):
                    _season_poster(o['season_id'], sea['poster'])
            _save(key, ep_sig, merge(local, online_ep), 'local', now)
            changed += 1
            continue
        od0 = (meta.get(key) or {}).get('_online')
        fill = bool(online and old and old[0] == sig and old[1] == 'ok' and isinstance(od0, dict) and 'trailer' not in od0
                    and (od0.get('ids') or {}).get('tmdb') and not need_online)   # Trailer-Link für früher geladene Einträge nachholen
        fill_hq = bool(online and old and old[0] == sig and old[1] == 'ok' and isinstance(od0, dict) and not od0.get('hq')
                       and (od0.get('ids') or {}).get('tmdb') and od0.get('source') != 'Wikipedia' and not need_online)   # Bilder in Originalauflösung nachholen
        if old and old[0] == sig and not need_online and not fill and not fill_hq:
            continue
        local = local_series(Path(o['_folder'])) if kind == 'series' else local_movie(o)
        forced = (edits.get(key) or {}).get('ids')
        if forced:
            local['ids'] = dict(local.get('ids') or {}, **forced)
        prev = meta.get(key) or {}
        prev_on = prev.get('_online') if isinstance(prev.get('_online'), dict) else None
        lt = str((local.get('ids') or {}).get('tmdb') or '')
        same = bool(prev_on) and (not lt or lt == str((prev_on.get('ids') or {}).get('tmdb') or ''))
        # Nur eigene Dateien geändert (NFO, Bilder) und schon erkannt: Online-Daten behalten, nicht neu suchen
        keep = bool(old and old[1] == 'ok' and same)
        online_data, st, at = (prev_on if old and (old[0] == sig or keep) else None), (old[1] if old else 'off'), (old[2] if old else 0)
        if fill or fill_hq:
            try:
                online_data = dict(od0)
                if fill:
                    online_data['trailer'] = fetch_trailer(kind, od0['ids']['tmdb'])
                if fill_hq:
                    online_data.update(fetch_hq_images(kind, key, od0['ids']['tmdb']))
            except TmdbError as e:
                _state['last_error'] = str(e); continue
            time.sleep(0.3)
        elif online and (need_online or not online_data):
            name = local.get('title') or o['name']
            year = local.get('year') or o.get('year')
            try:
                online_data = (fetch_series if kind == 'series' else fetch_movie)(key, name, year, local.get('ids'))
                st, at = ('ok' if online_data else 'none'), now
                if not online_data and old and old[1] == 'ok' and prev_on:
                    online_data, st = prev_on, 'ok'   # früher erkannt: Daten nie durch „nicht gefunden“ verlieren
            except TmdbError as e:
                _state['last_error'] = str(e); st, at = 'error', now
                if 'ungültig' in str(e):
                    online = False
            time.sleep(0.3)
        elif not online:
            online_data, st = None, 'off'
        data = merge(local, online_data)
        data['_online'] = online_data
        _save(key, sig, data, st, at)
        meta[key] = data
        changed += 1
        if not old or changed % 20 == 0:
            A.invalidate(False)   # neuer Eintrag: Daten sofort anzeigen, nicht erst am Ende des ganzen Laufs
    if online and retry_none:
        with S.sqlite_session(S.DATA / 'library.sqlite') as c:
            c.execute("INSERT OR REPLACE INTO jf_saved(key,mark) VALUES('_retry_none',?)", (RETRY_REV,))
    if settings()['SaveLocal']:
        _save_all_beside(work, meta)
    return changed


def _save_mark(data):
    """Kennzeichen der Online-Bilder eines Eintrags (leer = nichts zum Ablegen da)."""
    online = (data or {}).get('_online') or {}
    parts = [str(online.get(k) or '') for k in ('poster', 'backdrop', 'logo')]
    return hashlib.md5('|'.join(parts).encode()).hexdigest()[:16] if any(parts) else ''


def _item_folder(kind, o):
    return Path(o['_folder']) if kind == 'series' else Path(o['path']).parent


def _save_all_beside(work, meta):
    """Legt die Bilder pro Film/Serie nur ein einziges Mal ab (Merker in jf_saved) und zieht danach den
    Fingerabdruck der betroffenen Ordner nach – sonst würde der nächste Lauf alles noch einmal einlesen,
    weil sich der Ordner durch die neuen Bilder geändert hat."""
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        done = dict(c.execute('SELECT key,mark FROM jf_saved').fetchall())
    marks, dirs = {}, set()
    for kind, key, o in work:
        if kind not in ('movie', 'series') or not meta.get(key):
            continue
        mark = _save_mark(meta[key])
        if not mark or done.get(key) == mark:
            continue
        try:
            n = save_beside(kind, o, meta[key])
        except OSError as e:
            _state['last_error'] = 'Bilder speichern: %s' % e
            continue
        marks[key] = mark
        if n:
            _state['saved'] += n
            dirs.add(_item_folder(kind, o))
    if not marks:
        return
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        c.executemany('INSERT OR REPLACE INTO jf_saved(key,mark) VALUES(?,?)', list(marks.items()))
        if dirs:
            for kind, key, o in work:
                if _item_folder(kind, o) not in dirs:
                    continue
                sig = local_sig(o, kind)
                if kind == 'episode':
                    tid = ((meta.get(o['series_id']) or {}).get('ids') or {}).get('tmdb')
                    sig = sig + '|' + (tid or '')
                c.execute('UPDATE jf_meta SET sig=? WHERE key=?', (sig, key))


# ------------------------------------------------------------ Bilder neben den Filmen ablegen (wie Emby)
def _has_any(paths):
    return any(x.is_file() for x in paths)


def _copy_new(src, target):
    """Kopiert ein heruntergeladenes Bild als neue Datei in den Medienordner – überschreibt nie etwas."""
    if not src or not Path(src).is_file():
        return 0
    target = Path(target)
    root = S.MEDIA.resolve()
    if root not in target.parent.resolve().parents and target.parent.resolve() != root:
        return 0
    if target.exists():
        return 0
    try:
        with open(str(target), 'xb') as f:   # 'x' = nur anlegen, nie überschreiben
            f.write(Path(src).read_bytes())
    except FileExistsError:
        return 0
    return 1


def save_beside(kind, o, data):
    """Legt Poster, Hintergrund und Logo neben dem Film ab (Film: „<Name>-poster.jpg“, „-fanart.jpg“, „-logo.png“;
    Serie: „poster.jpg“, „fanart.jpg“, „logo.png“ im Serienordner) – nur wenn dort noch kein eigenes Bild liegt."""
    n = 0
    online = data.get('_online') or {}
    if online.get('source') == 'Wikipedia':
        return 0  # Wikipedia-Bilder sind nicht immer ein Poster – nicht dauerhaft neben den Film legen
    if kind == 'movie':
        src = Path(o['path']); d = src.parent; st = src.stem
        single = _single_video(d)
        own_poster = [d / (st + e) for e in IMG_EXT] + _img_names(d, [st + '-poster', st + '-thumb', st + '-cover'])
        if single:
            own_poster += _img_names(d, ['poster', 'folder', 'cover'])
        own_fan = _img_names(d, [st + '-fanart', st + '-backdrop', st + '.fanart']) + (_img_names(d, ['fanart', 'backdrop', 'background']) if single else [])
        own_logo = _img_names(d, [st + '-logo', st + '-clearlogo']) + (_img_names(d, ['logo', 'clearlogo']) if single else [])
        for key, own, name in (('poster', own_poster, st + '-poster'), ('backdrop', own_fan, st + '-fanart'), ('logo', own_logo, st + '-logo')):
            f = online.get(key)
            if f and not _has_any(own):
                n += _copy_new(f, d / (name + Path(f).suffix.lower()))
    elif kind == 'series' and o.get('_folder'):
        d = Path(o['_folder'])
        for key, names, name in (('poster', ['poster', 'folder', 'cover'], 'poster'), ('backdrop', ['fanart', 'backdrop', 'background'], 'fanart'),
                                 ('logo', ['logo', 'clearlogo'], 'logo')):
            f = online.get(key)
            if f and not _has_any(_img_names(d, names)):
                n += _copy_new(f, d / (name + Path(f).suffix.lower()))
    return n


def replace_beside(kind, o, data):
    """Nach „Identifizieren“: Poster, Hintergrund und Logo im Medienordner durch die Bilder des neuen Treffers ERSETZEN
    (vorhandene Dateien werden mit gleichem Namen überschrieben, fehlende neu angelegt)."""
    import shutil
    online = data.get('_online') or {}
    root = S.MEDIA.resolve(); n = 0
    def put(f, own, new):
        nonlocal n
        if not f or not Path(f).is_file():
            return
        targets = [t for t in own if Path(t).is_file()] or [new.with_suffix(Path(f).suffix.lower())]
        for t in targets:
            t = Path(t)
            if root not in t.parent.resolve().parents and t.parent.resolve() != root:
                continue
            try:
                shutil.copyfile(f, t); n += 1
            except OSError:
                pass
    if kind == 'movie':
        src = Path(o['path']); d = src.parent; st = src.stem
        single = _single_video(d)
        own_poster = [d / (st + e) for e in IMG_EXT] + _img_names(d, [st + '-poster', st + '-thumb', st + '-cover'])
        if single:
            own_poster += _img_names(d, ['poster', 'folder', 'cover'])
        own_fan = _img_names(d, [st + '-fanart', st + '-backdrop', st + '.fanart']) + (_img_names(d, ['fanart', 'backdrop', 'background']) if single else [])
        own_logo = _img_names(d, [st + '-logo', st + '-clearlogo']) + (_img_names(d, ['logo', 'clearlogo']) if single else [])
        put(online.get('poster'), own_poster, d / (st + '-poster'))
        put(online.get('backdrop'), own_fan, d / (st + '-fanart'))
        put(online.get('logo'), own_logo, d / (st + '-logo'))
    elif kind == 'series' and o.get('_folder'):
        d = Path(o['_folder'])
        put(online.get('poster'), _img_names(d, ['poster', 'folder', 'cover']), d / 'poster')
        put(online.get('backdrop'), _img_names(d, ['fanart', 'backdrop', 'background']), d / 'fanart')
        put(online.get('logo'), _img_names(d, ['logo', 'clearlogo']), d / 'logo')
    return n


def _lacks(o):
    """Was bei einem Film/einer Serie fehlt (für die Übersicht): Poster, Hintergrund, Beschreibung – Logo nur als Hinweis."""
    out = []
    if not o.get('cover'):
        out.append('Poster')
    if not o.get('backdrop'):
        out.append('Hintergrund')
    if not o.get('overview'):
        out.append('Beschreibung')
    return out


def overview():
    """Übersicht für die Einstellungsseite: wie viele Filme/Serien erkannt sind, welche nicht und wo etwas fehlt."""
    cat = A.catalog(fresh=True)
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        rows = {k: st for k, st in c.execute('SELECT key,tmdb_status FROM jf_meta')}
        wiki = c.execute("SELECT COUNT(*) FROM jf_meta WHERE tmdb_status='ok' AND data LIKE '%\"source\": \"%'").fetchone()[0]
    counts = {'ok': 0, 'none': 0, 'error': 0, 'off': 0, 'new': 0, 'gaps': 0}
    missing, errors, gaps = [], [], []
    for o in cat['items'].values():
        t = o.get('type')
        if t not in ('Movie', 'Series'):
            continue
        key = o['mid'] if t == 'Movie' else o['jid']
        st = rows.get(key)
        st = 'new' if st is None else (st if st in counts else 'off')
        counts[st] += 1
        lacks = _lacks(o)
        if st in ('none', 'error') or lacks:
            path = o.get('path') or ''
            try:
                path = str(Path(path).relative_to(S.MEDIA)) if path else ''
            except ValueError:
                pass
            row = {'Id': o['jid'], 'Name': o.get('name') or '', 'Type': t, 'Year': o.get('year'), 'Path': path,
                   'Lacks': lacks + ([] if o.get('logo') else ['Logo'])}
            if st in ('none', 'error'):
                (missing if st == 'none' else errors).append(row)
            if lacks:
                counts['gaps'] += 1
                gaps.append(row)
    for lst in (missing, errors, gaps):
        lst.sort(key=lambda x: x['Name'].lower())
    return {'Counts': counts, 'Missing': missing[:400], 'Errors': errors[:100], 'Gaps': gaps[:400],
            'Saved': _state.get('saved', 0), 'FromWiki': wiki}


def _season_poster(season_jid, path):
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        row = c.execute('SELECT data FROM jf_meta WHERE key=?', (season_jid,)).fetchone()
        if row and json.loads(row[0]).get('poster') == path:
            return
        c.execute('INSERT OR REPLACE INTO jf_meta(key,sig,data,tmdb_status,tmdb_at) VALUES(?,?,?,?,?)',
                  (season_jid, 'season', json.dumps({'poster': path}), 'ok', time.time()))


# ------------------------------------------------------------ in den Katalog einbauen
def _tag(path):
    try:
        return '%x' % (Path(path).stat().st_mtime_ns // 1000000) + hashlib.md5(str(path).encode()).hexdigest()[:4]
    except OSError:
        return None


def person_id(name):
    return '90' + hashlib.md5(('person\x1f' + name.lower()).encode()).hexdigest()[:30]


EDIT_TEXT = ('overview', 'tagline', 'official_rating', 'premiere', 'status', 'original_title', 'sort_name')
EDIT_LIST = ('genres', 'studios', 'tags', 'countries')
NOT_FIELDS = ('ids', 'images', 'locked', 'lock_data')


def apply(items):
    """Metadaten in die Katalog-Objekte übernehmen. Gibt die Personen-Liste zurück.
    Reihenfolge: Datei-Angaben (NFO/Bilder) > TMDb, eigene Änderungen (jf_edits) gewinnen immer."""
    import jf_images
    meta = load_all()
    edits = load_edits()
    for k, e in edits.items():
        if k not in meta:
            meta[k] = {}
    people = {}
    for o in items.values():
        t = o.get('type')
        key = o['mid'] if t in ('Movie', 'Video', 'Episode') else o['jid'] if t in ('Series', 'Season', 'MusicAlbum') else None
        m = meta.get(key) if key else None
        if m is None:
            continue
        ed = edits.get(key) or {}
        edited = any(x not in NOT_FIELDS for x in ed)
        m = dict(m, **{x: v for x, v in ed.items() if x not in NOT_FIELDS})
        custom = o.get('custom') and 'title' not in ed
        for k in ('overview', 'genres', 'rating', 'year'):
            if k in ed:
                o[k] = ed[k]
        if ed.get('locked') or ed.get('lock_data'):
            o['locked'] = list(ed.get('locked') or []); o['lock_data'] = bool(ed.get('lock_data'))
        if edited:
            o['edited'] = True
        if m.get('title') and not custom and t in ('Movie', 'Video', 'Series', 'Episode', 'Season', 'MusicAlbum'):
            if t not in ('Season', 'MusicAlbum') or 'title' in ed:
                o['name'] = m['title']
        if m.get('original_title') and m.get('original_title') != o.get('name'):
            o['original_title'] = m['original_title']
        for k in EDIT_TEXT:
            if k == 'original_title':
                continue
            if m.get(k) and not (k == 'overview' and o.get('overview') and 'overview' not in ed):
                o[k] = m[k]
        for k in ('tags', 'countries'):
            if m.get(k):
                o[k] = m[k]
        if m.get('genres') and (not o.get('genres') or set(o['genres']) <= set(m['genres'])):
            o['genres'] = m['genres']
        if m.get('year') and not o.get('year'):
            o['year'] = m['year']
        if m.get('rating') and not o.get('rating'):
            o['rating'] = m['rating']
        if m.get('studios'):
            o['studios'] = m['studios']
        if m.get('trailer'):
            o['trailer'] = m['trailer']
        if m.get('ids'):
            o['ids'] = m['ids']
        poster = m.get('thumb') if t == 'Episode' else m.get('poster')
        own = bool(o.get('cover')) and (t == 'Movie' or (t == 'Episode' and Path(o['cover']).stem.lower().startswith(Path(o['path']).stem.lower())))
        if poster and not own:
            tg = _tag(poster)
            if tg:
                o['cover'], o['cover_tag'] = poster, tg
        elif t == 'Episode' and not own and o.get('cover'):
            # kein Folgenbild vorhanden: das Serien-Plakat aus dem Ordner ist kein Bild dieser Folge (würde ins Querformat gequetscht)
            o['cover'], o['cover_tag'] = None, None
        if m.get('backdrop'):
            tg = _tag(m['backdrop'])
            if tg:
                o['backdrop'], o['backdrop_tag'] = m['backdrop'], tg
        if m.get('logo') and not o.get('logo'):
            tg = _tag(m['logo'])
            if tg:
                o['logo'], o['logo_tag'] = m['logo'], tg
        if m.get('people'):
            lst = []
            for p in m['people']:
                pid = person_id(p['name'])
                lst.append({'Name': p['name'], 'Id': pid, 'Role': p.get('role') or '', 'Type': p.get('type') or 'Actor'})
                pe = people.setdefault(pid, {'jid': pid, 'type': 'Person', 'name': p['name'], 'folder': True, 'lib': None,
                                             'parent': None, 'items': set(), 'date': 0})
                pe['items'].add(o['jid'])
                if p.get('tmdb') and p.get('profile') and not pe.get('profile'):
                    pe['tmdb'], pe['profile'] = p['tmdb'], p['profile']
                    pe['cover_tag'] = hashlib.md5(p['profile'].encode()).hexdigest()[:12]
            o['people'] = lst
        if isinstance(ed.get('images'), dict):
            jf_images.apply_edit(o, ed['images'])
    return people
