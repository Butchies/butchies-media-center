"""Automatische Film-Sammlungen (z. B. „Hotel Transsilvanien“) aus den TMDb-Sammlungsdaten.

Ein Hintergrund-Thread fragt für jeden Film mit TMDb-Nummer einmal nach, zu welcher Sammlung er gehört
(merkt sich das in data/meta/collections.json). Sammlungen mit mindestens 3 vorhandenen Filmen erscheinen
im Bereich „Sammlungen“ neben den selbst angelegten. Es werden keine Medienordner angefasst.
"""
import hashlib
import json
import threading
import time

S = None     # server-Modul
A = None     # jf_api
M = None     # jf_meta
_lock = threading.Lock()
_mem = {'at': 0, 'data': None}
_wake = threading.Event()
MIN_MOVIES = 3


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
        cover = info.get('poster') or first.get('cover')
        o = {'jid': jid, 'type': 'BoxSet', 'folder': True, 'lib': None, 'parent': view['jid'], 'auto': True,
             'name': info['name'], 'date': max(x.get('date') or 0 for x in movies),
             'children': [x['jid'] for x in movies], 'entries': [(x['jid'], x['jid']) for x in movies],
             'media_type': 'Video', 'kind': 'boxset', 'overview': info.get('overview') or '',
             'cover': cover, 'cover_tag': (hashlib.md5(str(cover).encode()).hexdigest()[:12] if cover else None)}
        items[jid] = o
        view['children'].append(jid)
        n += 1
    return n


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


def _run_once():
    cat = A.catalog()
    with _lock:
        d = json.loads(json.dumps(_load()))
    todo = [tid for tid, _ in _movies(cat) if tid not in d['m']]
    new = 0
    lang = M.settings()['Language']
    for i, tid in enumerate(todo):
        try:
            r = M.tmdb('/movie/%s' % tid, language=lang) or {}
        except M.TmdbError as e:
            print('BMC Sammlungen:', e, flush=True)
            break
        bc = r.get('belongs_to_collection') or {}
        cid = str(bc.get('id') or '')
        d['m'][tid] = int(cid) if cid else 0
        if cid and cid not in d['c']:
            try:
                c = M.tmdb('/collection/%s' % cid, language=lang) or {}
            except M.TmdbError:
                c = {}
            name = (c.get('name') or bc.get('name') or '').strip()
            for cut in (' - Filmreihe', ' – Filmreihe', ' Filmreihe', ' Collection', ' Sammlung'):
                if name.endswith(cut) and len(name) > len(cut) + 1:
                    name = name[:-len(cut)].strip(' -–')
            pp = c.get('poster_path') or bc.get('poster_path')
            poster = None
            if pp:
                poster = M.download(pp, 'w500', S.DATA / 'meta' / 'coll' / ('%s%s' % (cid, pp[pp.rfind('.'):] if '.' in pp else '.jpg')))
            d['c'][cid] = {'name': name, 'overview': c.get('overview') or '', 'poster': poster}
            new += 1
        if i % 25 == 24:
            with _lock:
                _store(d)
        time.sleep(0.3)
    with _lock:
        _store(d)
    return bool(todo)
