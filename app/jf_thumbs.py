"""Sparsame Bildkopien für Cover und was dazugehört (3.46.0).

- Die Originale (neben den Filmen oder im Datenordner) werden NIE verändert oder gelöscht.
- Jedes neue Bild wird einmal verkleinert und dauerhaft unter data/meta/klein/ gespeichert; vorhandene Bilder
  arbeitet ein Hintergrund-Lauf nach und nach ab. Bringt die Kopie kaum etwas, bleibt das Original (Merkdatei .orig).
- Logos (durchsichtig) und andere durchsichtige PNGs bleiben, wie sie sind.
- Darsteller-Fotos (data/meta/people, von TMDb geholt) sind nur vorübergehend: 7 Tage ungesehen oder
  über 50 MB -> weg; beim nächsten Ansehen holt der Server sie neu.

Das mitgelieferte FFmpeg ist abgespeckt und kann keine einzelnen Bilddateien öffnen (kein image2-Demuxer).
Deshalb wird das Bild hier in ein winziges AVI mit einem Bild verpackt – den Behälter kann es lesen.
"""
import collections
import hashlib
import os
import struct
import subprocess
import threading
import time
from pathlib import Path

S = None       # server
A = None       # jf_api

VERSION = '2'                      # ändern -> alle Kopien werden neu erzeugt
MAX_W = {'primary': 1000, 'backdrop': 3840, 'thumb': 1280, 'banner': 1280, 'art': 1280}   # nie vergrößern
QUALITY = '4'                      # JPEG-Stufe von FFmpeg (2 = fast verlustfrei, 31 = grob)
MIN_GAIN = 0.8                     # Kopie nur behalten, wenn sie mindestens 20 % kleiner ist
SOURCE_MAX = 30 * 1024 * 1024      # größere Bilder werden nicht angefasst
PEOPLE_DAYS = 7
PEOPLE_MAX = 50 * 1024 * 1024
START_DELAY = float(os.environ.get('BMC_THUMB_DELAY', '120'))   # erst den Start und den Scan in Ruhe lassen
PAUSE = float(os.environ.get('BMC_THUMB_PAUSE', '1'))           # Verschnaufpause zwischen zwei Bildern (NAS schonen)
ROUND = float(os.environ.get('BMC_THUMB_ROUND', '600'))         # so oft nach neuen Bildern sehen

_lock = threading.Lock()           # immer nur ein Bild gleichzeitig
_queue = collections.deque(maxlen=500)
_queued = set()
_wake = threading.Event()
_warned = [False]


def setup(server_module, api_module):
    global S, A
    S, A = server_module, api_module
    threading.Thread(target=_loop, daemon=True).start()


def _dir():
    return S.DATA / 'meta' / 'klein'


def _paths(src, kind):
    """(Kopie, Merkdatei) – der Name ändert sich, sobald sich das Original ändert."""
    st = src.stat()
    key = hashlib.sha1(('%s|%s|%d|%d|%d' % (VERSION, src, st.st_mtime_ns, st.st_size, MAX_W[kind]))
                       .encode('utf-8', 'surrogateescape')).hexdigest()
    base = _dir() / key[:2] / key
    return base.with_suffix('.jpg'), base.with_suffix('.orig')


def _codec(data):
    """FourCC für JPEG oder undurchsichtiges PNG, sonst None (WebP, durchsichtig, unbekannt bleiben original)."""
    if data[:3] == b'\xff\xd8\xff':
        return b'MJPG'
    if data[:8] == b'\x89PNG\r\n\x1a\n' and len(data) > 33:
        if data[25] in (4, 6):
            return None
        pos = 8
        while pos + 8 <= len(data):
            size, typ = struct.unpack('>I4s', data[pos:pos + 8])
            if typ == b'tRNS':
                return None
            if typ == b'IDAT':
                return b'MPNG'
            pos += 12 + size
    return None


def _avi(data, fourcc):
    """Kleinstmögliches AVI mit genau einem Bild."""
    def chunk(tag, body):
        return tag + struct.pack('<I', len(body)) + body + (b'\0' if len(body) & 1 else b'')

    def lst(tag, body):
        return chunk(b'LIST', tag + body)

    avih = struct.pack('<14I', 40000, 0, 0, 0, 1, 0, 1, len(data), 0, 0, 0, 0, 0, 0)
    strh = b'vids' + fourcc + struct.pack('<IHHIIIIIIII4H', 0, 0, 0, 0, 1, 25, 0, 1, len(data), 0, 0, 0, 0, 0, 0)
    strf = struct.pack('<IiiHH4sIiiII', 40, 0, 0, 1, 24, fourcc, len(data), 0, 0, 0, 0)
    body = b'AVI ' + lst(b'hdrl', chunk(b'avih', avih) + lst(b'strl', chunk(b'strh', strh) + chunk(b'strf', strf)))
    body += lst(b'movi', chunk(b'00dc', data))
    return b'RIFF' + struct.pack('<I', len(body)) + body


def _nice():
    try:
        os.nice(10)
    except OSError:
        pass


def make(path, kind):
    """Sparsame Kopie erzeugen (falls noch nicht da). Rückgabe: Pfad der Kopie oder None (= Original nehmen)."""
    src = Path(path)
    try:
        out, orig = _paths(src, kind)
    except OSError:
        return None
    if out.is_file():
        return str(out)
    if orig.is_file():
        return None
    ff = A.ffmpeg_bin()
    if not ff:
        return None
    with _lock:
        if out.is_file():
            return str(out)
        tmp_in = tmp_out = None
        try:
            size = src.stat().st_size
            if size > SOURCE_MAX:
                return None
            data = src.read_bytes()
            out.parent.mkdir(parents=True, exist_ok=True)
            fourcc = _codec(data)
            if fourcc is None:
                orig.write_bytes(b'')
                return None
            tmp_in, tmp_out = out.with_suffix('.in.avi'), out.with_suffix('.teil')
            tmp_in.write_bytes(_avi(data, fourcc))
            r = subprocess.run([ff, '-nostdin', '-v', 'error', '-y', '-f', 'avi', '-i', str(tmp_in), '-frames:v', '1',
                                '-vf', 'scale=min(%d\\,iw):-2:flags=lanczos,format=yuvj420p' % MAX_W[kind],
                                '-c:v', 'mjpeg', '-q:v', QUALITY, '-f', 'mjpeg', str(tmp_out)],
                               stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
                               timeout=120, preexec_fn=_nice)
            new = tmp_out.stat().st_size if tmp_out.is_file() else 0
            if r.returncode or new < 100:
                if not _warned[0]:
                    _warned[0] = True
                    print('BMC Bilder: Verkleinern nicht möglich (%s): %s'
                          % (src.name, r.stderr.decode('utf-8', 'replace').strip()[-300:]), flush=True)
                orig.write_bytes(b'')
                return None
            # Bilder über der normalen Grenze zeigt der Server nur als Kopie -> dann immer behalten
            if new > size * MIN_GAIN and size <= S.COVER_MAX_BYTES:
                orig.write_bytes(b'')
                return None
            os.replace(str(tmp_out), str(out))
            return str(out)
        except (OSError, subprocess.SubprocessError):
            return None              # z. B. Platte kurz weg: später noch einmal versuchen
        finally:
            for t in (tmp_in, tmp_out):
                if t is not None:
                    try:
                        t.unlink()
                    except OSError:
                        pass


def get(path, kind):
    """Für die Auslieferung: Kopie, falls vorhanden. Sonst nicht warten (Original) und Bild vormerken."""
    if kind not in MAX_W:
        return None
    src = Path(path)
    try:
        out, orig = _paths(src, kind)
        size = src.stat().st_size
    except OSError:
        return None
    if out.is_file():
        return str(out)
    if size > S.COVER_MAX_BYTES:
        return make(src, kind)       # zu groß fürs Original -> jetzt gleich erzeugen
    if not orig.is_file() and (str(src), kind) not in _queued:
        _queued.add((str(src), kind))
        _queue.append((str(src), kind))
        _wake.set()
    return None


def wanted(cat):
    """Alle Bilder der Mediathek, die eine Kopie bekommen sollen."""
    seen = set()
    for o in list(cat['items'].values()):
        found = [(o.get('cover'), 'primary'), (o.get('backdrop'), 'backdrop')]
        found += [(b[0], 'backdrop') for b in o.get('backdrops') or []]
        found += [(v[0], k.lower()) for k, v in (o.get('extra_images') or {}).items() if v]
        for p, kind in found:
            if p and kind in MAX_W and (p, kind) not in seen:
                seen.add((p, kind))
                yield p, kind


def clean_people(now=None):
    """Darsteller-Fotos: alt (lange nicht angesehen) und über der Obergrenze löschen."""
    now = now or time.time()
    files = []
    try:
        for e in os.scandir(str(S.DATA / 'meta' / 'people')):
            if e.is_file(follow_symlinks=False):
                st = e.stat()
                files.append((st.st_mtime, st.st_size, e.path))
    except OSError:
        return 0
    files.sort(reverse=True)         # zuletzt angesehene zuerst
    total = removed = 0
    for mtime, size, p in files:
        total += size
        if now - mtime > PEOPLE_DAYS * 86400 or total > PEOPLE_MAX:
            try:
                os.unlink(p)
                removed += 1
            except OSError:
                pass
    return removed


def _remove_orphans(keep):
    """Kopien löschen, deren Original es nicht mehr gibt (erst nach einem Tag)."""
    old = time.time() - 86400
    for f in _dir().glob('*/*'):
        try:
            if f.stem.split('.')[0] not in keep and f.stat().st_mtime < old:
                f.unlink()
        except OSError:
            pass


def _round():
    keep, done, before, after, complete = set(), 0, 0, 0, True
    for p, kind in list(wanted(A.catalog())):
        while _queue:                # gerade angesehene Bilder haben Vorrang
            q = _queue.popleft()
            _queued.discard(q)
            make(*q)
        try:
            src = Path(p)
            out, orig = _paths(src, kind)
            keep.add(out.stem)
            if out.is_file() or orig.is_file():
                continue
            size = src.stat().st_size
        except OSError:
            complete = False
            continue
        res = make(src, kind)
        if res:
            done += 1
            before += size
            after += os.path.getsize(res)
        time.sleep(PAUSE)
    if done:
        print('BMC Bilder: %d verkleinert, %.1f MB -> %.1f MB' % (done, before / 1048576, after / 1048576), flush=True)
    if keep and complete:            # nie aufräumen, wenn die Mediathek leer oder nicht erreichbar ist
        _remove_orphans(keep)


def _loop():
    time.sleep(START_DELAY)
    last = 0
    while True:
        try:
            if time.time() - last >= ROUND:
                clean_people()
                _round()
                last = time.time()
            while _queue:
                q = _queue.popleft()
                _queued.discard(q)
                make(*q)
                time.sleep(PAUSE)
        except Exception as e:       # der Hintergrund-Lauf darf den Server nie stören
            print('BMC Bilder: %s' % str(e)[:200], flush=True)
            last = time.time()
        _wake.wait(min(ROUND, 60))
        _wake.clear()
