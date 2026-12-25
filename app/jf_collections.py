"""Automatische Film-Sammlungen (z. B. „Hotel Transsilvanien“) aus den TMDb-Sammlungsdaten.

Ein Hintergrund-Thread fragt für jeden Film mit TMDb-Nummer einmal nach, zu welcher Sammlung er gehört
(merkt sich das in data/meta/collections.json). Sammlungen mit mindestens 3 vorhandenen Filmen erscheinen
im Bereich „Sammlungen“ neben den selbst angelegten. Es werden keine Medienordner angefasst.
"""
import hashlib
import json
import threading
import time
from pathlib import Path

S = None     # server-Modul
A = None     # jf_api
M = None     # jf_meta
_lock = threading.Lock()
_mem = {'at': 0, 'data': None}
_wake = threading.Event()
PROG = {'running': False, 'done': 0, 'total': 0, 'phase': ''}   # Fortschritt für die Admin-Seite
MIN_MOVIES = 2          # ab 2 vorhandenen Filmen einer Reihe


def setup(server_module, api_module, meta_module):
    global S, A, M
    S, A, M = server_module, api_module, meta_module
    threading.Thread(target=_loop, name='bmc-collections', daemon=True).start()


def enabled():
    try:
        return bool(M.settings().get('AutoCollections', True))
    except Exception:
        return False


def _file():
    return S.DATA / 'meta' / 'collections.json'


def _load():
    f = _file()
    try:
        mt = f.stat().st_mtime
    except OSError:
        return {'m': {}, 'c': {}}
    if _mem['data'] is None or _mem['at'] != mt:
        try:
            _mem['data'] = json.loads(f.read_text('utf-8'))
        except (OSError, ValueError):
            _mem['data'] = {'m': {}, 'c': {}}
        _mem['at'] = mt
    return _mem['data']


def _store(d):
    f = _file()
    f.parent.mkdir(parents=True, exist_ok=True)
    tmp = f.with_suffix('.tmp')
    tmp.write_text(json.dumps(d, ensure_ascii=False), 'utf-8')
    tmp.replace(f)


def _movies(cat):
    for o in cat['items'].values():
        if o.get('type') == 'Movie' and not o.get('dup_of'):
            tid = str((o.get('ids') or {}).get('tmdb') or '')
            if tid.isdigit():
                yield tid, o


def add(cat, items, view):
    """Sammlungen in items einhängen (view = Bereich „Sammlungen“). Gibt die Anzahl zurück."""
    if not enabled():
        return 0
    d = _load()
    groups = {}
    for tid, o in _movies(cat):
        cid = d['m'].get(tid)
        if cid:
            groups.setdefault(str(cid), []).append(o)
    n = 0
    for cid, movies in sorted(groups.items(), key=lambda g: (d['c'].get(g[0]) or {}).get('name', '').lower()):
        info = d['c'].get(cid) or {}
        if len(movies) < MIN_MOVIES or not info.get('name'):
            continue
        movies.sort(key=lambda o: (o.get('year') or 9999, o.get('name') or ''))
        jid = '93' + hashlib.md5(('coll' + cid).encode()).hexdigest()[:30]
        first = next((x for x in movies if x.get('cover')), {})
        cover = info.get('poster') if info.get('poster') and Path(info['poster']).is_file() else first.get('cover')
        o = {'jid': jid, 'type': 'BoxSet', 'folder': True, 'lib': None, 'parent': view['jid'], 'auto': True,
             'name': info['name'], 'date': max(x.get('date') or 0 for x in movies),
             'children': [x['jid'] for x in movies], 'entries': [(x['jid'], x['jid']) for x in movies],
             'media_type': 'Video', 'kind': 'boxset', 'overview': info.get('overview') or '',
             'cover': cover, 'cover_tag': (hashlib.md5(str(cover).encode()).hexdigest()[:12] if cover else None)}
        # Fehlende Filme der Reihe (schon erschienen, aber nicht vorhanden): nur hier in der Sammlung als graues Cover,
        # NICHT in items (sonst tauchten sie in „Filme“, Suche, „Neu“ … auf)
        have = {str((x.get('ids') or {}).get('tmdb') or '') for x in movies}
        miss = []
        today = time.strftime('%Y-%m-%d')
        for pt in info.get('parts') or []:
            if str(pt.get('id')) in have or not pt.get('date') or pt['date'] > today:
                continue
            mid = '94' + hashlib.md5(('fehlt' + str(pt['id'])).encode()).hexdigest()[:30]
            pc = pt.get('poster') if pt.get('poster') and Path(pt['poster']).is_file() else None
            miss.append({'jid': mid, 'type': 'Movie', 'missing': True, 'parent': jid, 'name': pt.get('title') or '?',
                         'year': int(pt['date'][:4]), 'kind': 'video', 'sort_name': (pt.get('title') or '').lower(), 'date': 0,
                         'ids': {'tmdb': str(pt['id'])}, 'overview': pt.get('overview') or '',
                         'cover': pc, 'cover_tag': (hashlib.md5(str(pc).encode()).hexdigest()[:12] if pc else None)})
        o['missing_items'] = miss
        cat.setdefault('missing', {}).update({x['jid']: x for x in miss})
        items[jid] = o
        view['children'].append(jid)
        n += 1
    return n


def rescan():
    """„Sammlungen neu einlesen“ (Administrator): Filme ohne Sammlung und alle Filmlisten noch einmal bei TMDb nachfragen."""
    with _lock:
        d = json.loads(json.dumps(_load()))
        d['m'] = {k: v for k, v in d['m'].items() if v}       # „gehört zu keiner Reihe“ vergessen -> neu prüfen
        for info in d['c'].values():
            info.pop('parts', None)                            # Filmlisten (für „Fehlt“) neu holen
        _store(d)
    films = sum(1 for _ in _movies(A.catalog()))
    PROG.update(running=True, done=0, total=films, phase='startet')
    _wake.set()
    return {'ok': True, 'Movies': films, 'Collections': len(d['c'])}


def wake():
    _wake.set()


def _loop():
    time.sleep(60)
    while True:
        _wake.clear()
        try:
            if enabled() and M.tmdb_on():
                if _run_once():
                    A.invalidate()
        except Exception as e:  # nie abstürzen
            print('BMC Sammlungen:', type(e).__name__, str(e)[:160], flush=True)
        _wake.wait(6 * 3600)


def _poster(cid, lang, pp=None):
    """Eigenes Sammlungs-Plakat von TMDb holen: erst in deiner Sprache, dann Englisch, dann das beste aus der Bilderliste
    (viele Sammlungen haben in „de-DE“ kein eigenes Plakat – deshalb blieb früher nur das Cover eines einzelnen Films)."""
    cands = [pp] if pp else []
    if not cands:
        for lg in (lang, 'en-US'):
            try:
                c = M.tmdb('/collection/%s' % cid, language=lg) or {}
            except M.TmdbError:
                c = {}
            if c.get('poster_path'):
                cands.append(c['poster_path']); break
    if not cands:
        try:
            im = M.tmdb('/collection/%s/images' % cid) or {}
        except M.TmdbError:
            im = {}
        ps = sorted(im.get('posters') or [], key=lambda x: ((x.get('iso_639_1') or '') in (lang[:2], ''), x.get('vote_average') or 0), reverse=True)
        cands = [x['file_path'] for x in ps[:1] if x.get('file_path')]
    for path in cands:
        got = M.download(path, 'w500', S.DATA / 'meta' / 'coll' / ('%s%s' % (cid, path[path.rfind('.'):] if '.' in path else '.jpg')))
        if got:
            return got
    return None


def _used(cat, d, cid):
    """Wird die Sammlung angezeigt (mind. MIN_MOVIES vorhandene Filme)?"""
    return sum(1 for tid, _ in _movies(cat) if str(d['m'].get(tid)) == str(cid)) >= MIN_MOVIES


def _parts(c, cid):
    """Filmliste einer TMDb-Sammlung; kleines Plakat (w185) nur für die Grau-Anzeige, im Datenordner der App."""
    out = []
    for pt in c.get('parts') or []:
        if not pt.get('id'):
            continue
        poster = None
        if pt.get('poster_path'):
            pp = pt['poster_path']
            poster = M.download(pp, 'w185', S.DATA / 'meta' / 'coll' / 'fehlt' / ('%s%s' % (pt['id'], pp[pp.rfind('.'):] if '.' in pp else '.jpg')))
        out.append({'id': pt['id'], 'title': pt.get('title') or '', 'date': pt.get('release_date') or '',
                    'overview': (pt.get('overview') or '')[:600], 'poster': str(poster) if poster else None})
    return out


def _run_once():
    cat = A.catalog()
    with _lock:
        d = json.loads(json.dumps(_load()))
    old = time.time() - 30 * 86400            # „keine Reihe“ nach 30 Tagen noch einmal prüfen (TMDb ergänzt Reihen später)
    for tid in [t for t, v in d['m'].items() if not v and (d.get('z') or {}).get(t, 0) < old]:
        d['m'].pop(tid, None)
    todo = [tid for tid, _ in _movies(cat) if tid not in d['m']]
    new = 0
    again = 0
    lists = [cid for cid, info in d['c'].items() if 'parts' not in info]
    PROG.update(running=True, done=0, total=len(todo) + len(lists), phase='Filme prüfen')
    try:
        return _run_body(cat, d, todo, new, again)
    finally:
        PROG.update(running=False, phase='fertig')


def _run_body(cat, d, todo, new, again):
    lang = M.settings()['Language']
    for i, tid in enumerate(todo):
        try:
            r = M.tmdb('/movie/%s' % tid, language=lang) or {}
        except M.TmdbError as e:
            print('BMC Sammlungen:', e, flush=True)
            break
        PROG['done'] += 1
        bc = r.get('belongs_to_collection') or {}
        cid = str(bc.get('id') or '')
        d['m'][tid] = int(cid) if cid else 0
        if not cid:
            d.setdefault('z', {})[tid] = int(time.time())
        if cid and cid not in d['c']:
            try:
                c = M.tmdb('/collection/%s' % cid, language=lang) or {}
            except M.TmdbError:
                c = {}
            name = (c.get('name') or bc.get('name') or '').strip()
            for cut in (' - Filmreihe', ' – Filmreihe', ' Filmreihe', ' Collection', ' Sammlung'):
                if name.endswith(cut) and len(name) > len(cut) + 1:
                    name = name[:-len(cut)].strip(' -–')
            poster = _poster(cid, lang, c.get('poster_path') or bc.get('poster_path'))
            d['c'][cid] = {'name': name, 'overview': c.get('overview') or '', 'poster': poster, 'ptry': time.time(),
                           'parts': _parts(c, cid)}
            new += 1
        if i % 25 == 24:
            with _lock:
                _store(d)
        time.sleep(0.3)
    # ältere Sammlungen kennen ihre Filmliste noch nicht -> einmal nachholen (für die grauen „fehlt“-Cover)
    for cid, info in d['c'].items():
        if 'parts' in info:
            continue
        PROG['done'] += 1; PROG['phase'] = 'Filmlisten holen'
        if not _used(cat, d, cid):
            continue
        try:
            c = M.tmdb('/collection/%s' % cid, language=lang) or {}
        except M.TmdbError:
            break
        info['parts'] = _parts(c, cid); again += 1
        time.sleep(0.3)
    # Sammlungen ohne Plakat (früher fehlgeschlagen oder Datei gelöscht): höchstens einmal am Tag neu versuchen
    for cid, info in d['c'].items():
        have = info.get('poster') and Path(info['poster']).is_file()
        if have or time.time() - info.get('ptry', 0) < 86400:
            continue
        info['ptry'] = time.time()
        got = _poster(cid, lang)
        if got:
            info['poster'] = got; again += 1
        time.sleep(0.3)
    with _lock:
        _store(d)
    return bool(todo) or bool(again)
