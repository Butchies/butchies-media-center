"""Titelmusik für Serien automatisch holen (Quelle: Titelmusik-Archiv von Plex, tvthemes.plexapp.com/<TVDB-Nummer>.mp3).

Die Dateien landen nur im Datenordner (data/meta/themes/<tvdb>.mp3) – die Medienordner werden nie verändert.
Nicht gefundene Serien werden erst nach 30 Tagen erneut versucht.
"""
import json
import threading
import time
import urllib.request

S = None
A = None
URL = 'http://tvthemes.plexapp.com/%s.mp3'
MAX = 15 * 1024 * 1024
RETRY = 30 * 86400
_wake = threading.Event()


def setup(server_module, api_module):
    global S, A
    S, A = server_module, api_module
    threading.Thread(target=_loop, name='bmc-themes', daemon=True).start()


def enabled():
    try:
        return bool(A.jf_settings().get('theme_dl', True)) and bool(A.jf_settings().get('theme_on', True))
    except Exception:
        return False


def folder():
    return S.DATA / 'meta' / 'themes'


def path_for(tvdb):
    tvdb = str(tvdb or '')
    if not tvdb.isdigit():
        return None
    f = folder() / ('%s.mp3' % tvdb)
    return f if f.is_file() and f.stat().st_size > 1000 else None


def wake():
    _wake.set()


def _loop():
    time.sleep(90)
    while True:
        _wake.clear()
        try:
            if enabled():
                _run_once()
        except Exception as e:  # nie abstürzen
            print('BMC Titelmusik:', type(e).__name__, str(e)[:160], flush=True)
        _wake.wait(6 * 3600)


def _fetch(tvdb, target):
    req = urllib.request.Request(URL % tvdb, headers={'User-Agent': 'ButchiesMediaCenter/3'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = r.read(MAX + 1)
    except Exception:
        return False
    if len(data) > MAX or len(data) < 1000 or not (data[:3] == b'ID3' or data[:2] in (b'\xff\xfb', b'\xff\xf3', b'\xff\xf2')):
        return False
    tmp = target.with_suffix('.part')
    tmp.write_bytes(data)
    tmp.replace(target)
    return True


def _run_once():
    cat = A.catalog()
    folder().mkdir(parents=True, exist_ok=True)
    log = folder() / 'status.json'
    try:
        st = json.loads(log.read_text('utf-8'))
    except (OSError, ValueError):
        st = {}
    now = time.time()
    got = 0
    for o in list(cat['items'].values()):
        if not enabled():
            break
        if o.get('type') != 'Series':
            continue
        tvdb = str((o.get('ids') or {}).get('tvdb') or '')
        if not tvdb.isdigit() or path_for(tvdb):
            continue
        if now - st.get(tvdb, 0) < RETRY:
            continue
        try:
            if A.theme_file(cat, o, local_only=True)[1]:   # eigene theme.mp3 im Ordner hat Vorrang
                continue
        except Exception:
            pass
        if _fetch(tvdb, folder() / ('%s.mp3' % tvdb)):
            got += 1
            st.pop(tvdb, None)
        else:
            st[tvdb] = now
        time.sleep(1)
    tmp = log.with_suffix('.tmp')
    tmp.write_text(json.dumps(st), 'utf-8')
    tmp.replace(log)
    if got:
        print('BMC Titelmusik: %d neu geladen' % got, flush=True)
