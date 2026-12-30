"""Ungefährer Standort (Stadt, Land) zu einer Internet-Adresse – komplett offline auf dem NAS.

Quelle: „IP to City Lite“ von DB-IP (kostenlos, CC BY 4.0, https://db-ip.com), einmal im Monat im Hintergrund geladen.
Daraus wird eine kleine Nachschlage-Datei gebaut (nur IPv4): data/meta/geoip/ipv4.bin (je 12 Byte: von, bis, Ort-Nr.)
und names.txt (eine Zeile je Ort). Abfragen lesen nur ein paar Byte aus der Datei – kaum Arbeitsspeicher.
Es wird KEINE Adresse an fremde Dienste geschickt.
"""
import bisect
import gzip
import io
import mmap
import os
import socket
import struct
import threading
import time
import urllib.request

S = None
_lock = threading.Lock()
_db = None            # (mmap, n, names)
_started = False
STATUS = {'state': 'aus', 'rows': 0, 'month': ''}

LAND = {'DE': 'Deutschland', 'AT': 'Österreich', 'CH': 'Schweiz', 'NL': 'Niederlande', 'BE': 'Belgien', 'FR': 'Frankreich',
        'PL': 'Polen', 'CZ': 'Tschechien', 'DK': 'Dänemark', 'LU': 'Luxemburg', 'IT': 'Italien', 'ES': 'Spanien', 'PT': 'Portugal',
        'GB': 'Großbritannien', 'IE': 'Irland', 'SE': 'Schweden', 'NO': 'Norwegen', 'FI': 'Finnland', 'HU': 'Ungarn',
        'SK': 'Slowakei', 'SI': 'Slowenien', 'HR': 'Kroatien', 'GR': 'Griechenland', 'TR': 'Türkei', 'US': 'USA', 'CA': 'Kanada',
        'RU': 'Russland', 'UA': 'Ukraine', 'RO': 'Rumänien', 'BG': 'Bulgarien', 'RS': 'Serbien', 'TH': 'Thailand', 'EG': 'Ägypten'}


def _dir():
    return S.DATA / 'meta' / 'geoip'


def setup(server_module):
    global S, _started
    S = server_module
    if not _started:
        _started = True
        threading.Thread(target=_loop, daemon=True, name='bmc-geoip').start()


def _ip4(s):
    try:
        return struct.unpack('!I', socket.inet_aton(s))[0]
    except OSError:
        return None


def _open():
    global _db
    d = _dir()
    try:
        names = (d / 'names.txt').read_text('utf-8').split('\n')
        f = open(d / 'ipv4.bin', 'rb')
        mm = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)
        f.close()
    except (OSError, ValueError):
        return False
    with _lock:
        _db = (mm, len(mm) // 12, names)
    STATUS.update(state='bereit', rows=len(mm) // 12, month=(d / 'month.txt').read_text().strip() if (d / 'month.txt').exists() else '')
    return True


class _Starts:
    def __init__(self, mm, n):
        self.mm, self.n = mm, n

    def __len__(self):
        return self.n

    def __getitem__(self, i):
        return struct.unpack_from('!I', self.mm, i * 12)[0]


def lookup(ip):
    """-> 'Jena, Deutschland' oder None"""
    if _db is None and not _open():
        return None
    v = _ip4(ip)
    if v is None:
        return None
    mm, n, names = _db
    i = bisect.bisect_right(_Starts(mm, n), v) - 1
    if i < 0:
        return None
    a, b, k = struct.unpack_from('!III', mm, i * 12)
    if not (a <= v <= b) or k >= len(names):
        return None
    return names[k] or None


def _build(month):
    url = 'https://download.db-ip.com/free/dbip-city-lite-%s.csv.gz' % month
    d = _dir(); d.mkdir(parents=True, exist_ok=True)
    tmp = d / 'download.csv.gz'
    STATUS.update(state='lädt %s' % month)
    req = urllib.request.Request(url, headers={'User-Agent': 'ButchiesMediaCenter'})
    try:
        import jf_meta
        ctx = jf_meta._ssl()            # gleiche Zertifikate wie für TMDb (NAS-Python hat keine eigenen)
    except Exception:
        ctx = None
    with urllib.request.urlopen(req, timeout=60, context=ctx) as r, open(tmp, 'wb') as out:
        while True:
            b = r.read(1 << 20)
            if not b:
                break
            out.write(b)
    STATUS.update(state='baut Liste')
    idx = {}; names = []; rows = 0
    with open(d / 'ipv4.tmp', 'wb') as out, gzip.open(tmp, 'rt', encoding='utf-8', errors='replace') as f:
        buf = io.BytesIO()
        for line in f:
            if ':' in line.split(',', 1)[0]:
                continue                       # IPv6 überspringen
            p = line.rstrip('\n').split(',')
            if len(p) < 6:
                continue
            a, b = _ip4(p[0]), _ip4(p[1])
            if a is None or b is None:
                continue
            city = p[5].strip('"'); land = LAND.get(p[3], p[3])
            name = ('%s, %s' % (city, land)) if city else land
            k = idx.get(name)
            if k is None:
                k = idx[name] = len(names); names.append(name)
            buf.write(struct.pack('!III', a, b, k)); rows += 1
            if buf.tell() > (1 << 20):
                out.write(buf.getvalue()); buf = io.BytesIO()
            if rows % 200000 == 0:
                time.sleep(0.05)               # NAS nicht auslasten
        out.write(buf.getvalue())
    (d / 'names.tmp').write_text('\n'.join(names), 'utf-8')
    with _lock:
        global _db
        if _db:
            try:
                _db[0].close()
            except Exception:
                pass
        _db = None
        os.replace(d / 'ipv4.tmp', d / 'ipv4.bin'); os.replace(d / 'names.tmp', d / 'names.txt')
    (d / 'month.txt').write_text(month)
    try:
        tmp.unlink()
    except OSError:
        pass
    print('BMC Standort-Liste: %d Bereiche, %d Orte (%s)' % (rows, len(names), month), flush=True)
    _open()


def _loop():
    time.sleep(90)
    while True:
        wait = 24 * 3600
        try:
            d = _dir()
            have = (d / 'month.txt').read_text().strip() if (d / 'month.txt').exists() else ''
            if have:
                _open()
            month = time.strftime('%Y-%m')
            if have != month:
                try:
                    _build(month)
                except Exception:
                    # Anfang des Monats ist die neue Liste evtl. noch nicht da -> Vormonat
                    t = time.localtime(); prev = '%04d-%02d' % ((t.tm_year, t.tm_mon - 1) if t.tm_mon > 1 else (t.tm_year - 1, 12))
                    if have != prev:
                        _build(prev)
        except Exception as e:
            STATUS.update(state='Fehler: %s – neuer Versuch in 1 Stunde' % str(e)[:80])
            print('BMC Standort-Liste:', type(e).__name__, str(e)[:120], flush=True)
            wait = 3600
        time.sleep(wait)
