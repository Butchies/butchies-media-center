"""Geräte: Typ/Modell aus der Gerätekennung, ungefährer Standort, Protokoll und Rechte pro Gerät.

- Modell/System: aus User-Agent und App-Kennung (keine MAC – die verrät ein Browser nie)
- Standort: Heimnetz = „Zuhause“, sonst Stadt/Land aus der Offline-Liste (jf_geoip), nichts geht nach draußen
- Protokoll: Anmelden, Wiedergabe Start/Stopp, Bearbeiten, Löschen … (Tabelle device_log, 1 Jahr)
- Rechte: play, dl (alle Nutzer, Standard an); edit, del, admin (nur Administrator, Standard an) – pro Gerät abschaltbar
"""
import json
import re
import threading
import time

S = None
A = None
RIGHTS = ('play', 'dl', 'edit', 'del', 'admin')
_lock = threading.Lock()
_rights = {}        # device_id -> dict (Zwischenspeicher)
_meta_seen = {}     # device_id -> (ua, ip) zuletzt gespeichert


def setup(server_module, api_module):
    global S, A
    S, A = server_module, api_module
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        have = {r[1] for r in c.execute('PRAGMA table_info(jf_devices)').fetchall()}
        for col in ('ua', 'ip', 'model', 'os', 'kind', 'place', 'rights'):
            if col not in have:
                c.execute('ALTER TABLE jf_devices ADD COLUMN %s TEXT' % col)
        c.execute('CREATE TABLE IF NOT EXISTS device_log (device_id TEXT NOT NULL, at INTEGER NOT NULL, icon TEXT, text TEXT, place TEXT)')
        c.execute('CREATE INDEX IF NOT EXISTS idx_devlog ON device_log(device_id, at)')
        c.execute('DELETE FROM device_log WHERE at<?', (int(time.time()) - 365 * 86400,))
        for did, r in c.execute('SELECT device_id, rights FROM jf_devices WHERE rights IS NOT NULL').fetchall():
            try:
                _rights[did] = json.loads(r) or {}
            except ValueError:
                pass


# ---------------- Gerät erkennen ----------------
ECHO = {'AEOEL': 'Echo Show 11', 'AEOKN': 'Echo Show 5', 'AEOHY': 'Echo Show 8', 'AEOTA': 'Echo Show 15', 'AEOCH': 'Echo Show 5',
        'AEOCN': 'Echo Show 8', 'AEOCW': 'Echo Show 10', 'AEORK': 'Echo Show 8', 'AEOBP': 'Echo Show'}


def parse(ua, client='', device=''):
    """-> (kind, model, os). kind: tv | echo | phone | tablet | web"""
    ua = ua or ''; client = client or ''; device = re.sub(r'%20|%2B', ' ', device or '')
    os_ = ''
    m = re.search(r'Windows NT (\d+\.\d+)', ua)
    if m:
        os_ = {'10.0': 'Windows 10/11', '6.3': 'Windows 8.1', '6.1': 'Windows 7'}.get(m.group(1), 'Windows')
    elif 'CrOS' in ua:
        os_ = 'ChromeOS'
    elif re.search(r'iPhone|iPad', ua):
        m = re.search(r'OS (\d+)[_.]', ua); os_ = 'iOS %s' % m.group(1) if m else 'iOS'
    elif 'Mac OS X' in ua:
        os_ = 'macOS'
    elif 'Android' in ua:
        m = re.search(r'Android (\d+)', ua); os_ = 'Android %s' % m.group(1) if m else 'Android'
    elif 'Linux' in ua:
        os_ = 'Linux'
    br = ''
    for pat, name in ((r'Silk/(\d+)', 'Silk'), (r'Edg/(\d+)', 'Edge'), (r'OPR/(\d+)', 'Opera'), (r'Firefox/(\d+)', 'Firefox'),
                      (r'SamsungBrowser/(\d+)', 'Samsung Internet'), (r'Chrome/(\d+)', 'Chrome'), (r'Version/(\d+).*Safari', 'Safari')):
        m = re.search(pat, ua)
        if m:
            br = '%s %s' % (name, m.group(1)); break
    m = re.search(r'(AEO[A-Z]{1,3})[ ;)]', ua)
    if m or 'Silk/' in ua:
        code = m.group(1) if m else ''
        return 'echo', 'Amazon %s%s' % (ECHO.get(code, 'Echo Show'), ' (%s)' % code if code else ''), 'Fire OS'
    if 'ButchiesTV/' in ua or re.search(r'Android TV|AFT[A-Z]|BRAVIA|SmartTV|Tizen|Web0S|webOS', ua) or re.search(r'TV', client) \
            or re.search(r'\bTV\b|TCL|BRAVIA|Shield|Fire ?TV|Chromecast|Philips|Hisense', device):
        name = device if device and not re.search(r'Fernseher|Gerät|Browser|Chrome|Firefox|Edge|Safari|Opera|Android|Web', device) else ''
        m = re.search(r'Android [\d.]+; ([^;)]+?)(?: Build|\))', ua)
        if not name and m and m.group(1).strip() not in ('K', 'TV'):
            name = m.group(1).strip()
        return 'tv', name or 'Fernseher', os_ or 'Android TV'
    if re.search(r'iPad|Tablet', ua):
        return 'tablet', 'iPad' if 'iPad' in ua else 'Tablet', os_
    if re.search(r'Mobile|iPhone|Android', ua):
        m = re.search(r'Android [\d.]+; ([^;)]+?)(?: Build|\))', ua)
        model = m.group(1).strip() if m and m.group(1).strip() != 'K' else ('iPhone' if 'iPhone' in ua else 'Handy')
        return 'phone', model + (' · ' + br if br else ''), os_
    return 'web', ('PC · ' + br) if br else (device or 'Browser'), os_


def place_of(ip):
    try:
        import ipaddress
        a = ipaddress.ip_address(ip)
        if a.is_private or a.is_loopback:
            return 'Zuhause'
    except ValueError:
        return ''
    try:
        import jf_geoip
        p = jf_geoip.lookup(ip)
    except Exception:
        p = None
    return ('Unterwegs – %s (ungefähr)' % p) if p else 'Unterwegs'


def seen(h, did):
    """Bei jeder Anfrage (aus jf_sessions.touch): Kennung/Adresse merken, wenn neu."""
    if not did:
        return
    ua = (h.headers.get('User-Agent') or '')[:400]
    try:
        ip = S.client_ip(h)
    except Exception:
        ip = h.client_address[0]
    if _meta_seen.get(did) == (ua, ip):
        return
    _meta_seen[did] = (ua, ip)
    f = A.auth_fields(h)
    kind, model, os_ = parse(ua, f.get('Client') or '', f.get('Device') or '')
    place = place_of(ip)
    try:
        with S.sqlite_session(S.DATA / 'library.sqlite') as c:
            c.execute('UPDATE jf_devices SET ua=?,ip=?,model=?,os=?,kind=?,place=? WHERE device_id=?', (ua, ip, model, os_, kind, place, did))
    except Exception as e:
        print('BMC Geräte:', type(e).__name__, str(e)[:100], flush=True)


# ---------------- Protokoll ----------------
def device_id(h):
    f = A.auth_fields(h)
    return re.sub(r'[\x00-\x1f]', '', str(f.get('DeviceId') or h.headers.get('X-Emby-Device-Id') or ''))[:120]


def log(h_or_did, icon, text):
    did = h_or_did if isinstance(h_or_did, str) else device_id(h_or_did)
    if not did:
        return
    place = ''
    if not isinstance(h_or_did, str):
        try:
            place = place_of(S.client_ip(h_or_did))
        except Exception:
            pass
    try:
        with S.sqlite_session(S.DATA / 'library.sqlite') as c:
            c.execute('INSERT INTO device_log(device_id,at,icon,text,place) VALUES(?,?,?,?,?)',
                      (did, int(time.time()), icon, str(text)[:300], place.replace(' (ungefähr)', '')))
    except Exception as e:
        print('BMC Geräteprotokoll:', type(e).__name__, str(e)[:100], flush=True)


# ---------------- Rechte ----------------
def rights_of(did):
    return dict(_rights.get(did) or {})


def allowed(h, right):
    """Darf DIESES Gerät das? Nicht gesetzt = erlaubt (die Benutzerrechte gelten wie immer zusätzlich)."""
    r = _rights.get(device_id(h))
    return not r or r.get(right, True) is not False


def set_rights(did, d):
    r = {k: bool(d[k]) for k in RIGHTS if k in d}
    with _lock:
        _rights[did] = r
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        c.execute('UPDATE jf_devices SET rights=? WHERE device_id=?', (json.dumps(r), did))


# ---------------- Admin-Seite ----------------
GENERIC = re.compile(r'^(Chrome|Firefox|Edge|Safari|Opera|Chrome Android|Firefox Android|Samsung Internet|Browser|Gerät|Fernseher|t)$', re.I)


def listing():
    """Geräte für die Admin-Seite. Browser bekommen nach dem Löschen ihrer Daten oft eine neue Kennung –
    gleiche Geräte (gleiches Modell, gleiche App, gleicher Benutzer) werden deshalb zu EINER Kachel zusammengefasst;
    Einträge, die 30 Tage nicht mehr da waren, räumt der Server weg. Die interne Laufband-Kennung (Abyss Spotlight) ist kein Gerät."""
    now = int(time.time())
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        old = [r[0] for r in c.execute('SELECT device_id FROM jf_devices WHERE last_seen<?', (now - 30 * 86400,)).fetchall()]
        if old:
            c.executemany('DELETE FROM jf_devices WHERE device_id=?', [(d,) for d in old])
        rows = c.execute('SELECT device_id,user_name,client,device,version,last_seen,custom_name,model,os,kind,place,ip '
                         'FROM jf_devices ORDER BY last_seen DESC LIMIT 300').fetchall()
    out, groups = [], {}
    for did, uname, client, dev, ver, last, custom, model, os_, kind, place, ip in rows:
        if did == 'abyss-spotlight' or (client or '').startswith('Abyss'):
            continue
        dev = re.sub(r'%20|%2B', ' ', dev or ''); client = re.sub(r'%20|%2B', ' ', client or '')
        if not kind:
            kind, model2, os2 = parse('', client, dev)
            model, os_ = model or model2, os_ or os2
        nice = ''
        if model and GENERIC.match(dev.strip()):
            a = model.split(' · ')
            nice = ('%s (PC)' % re.sub(r' \d+$', '', a[1])) if a[0] == 'PC' and len(a) > 1 else a[0]
        name = custom or nice or dev or did
        key = (custom or '', kind, (model or dev).split(' · ')[0].lower(), client.lower(), uname or '')
        g = groups.get(key)
        if g:                       # älterer Eintrag desselben Geräts -> nur mitzählen
            g['Older'].append(did)
            continue
        e = {'Id': did, 'Name': name, 'App': ('%s %s' % (client, ver or '')).strip(), 'User': uname or '', 'Last': last,
             'Active': now - (last or 0) < 600, 'Kind': kind or 'web', 'Model': model or '', 'Os': os_ or '', 'Place': place or '',
             'Ip': ip or '', 'Rights': rights_of(did), 'Older': []}
        groups[key] = e; out.append(e)
    for e in out:
        e['Sessions'] = 1 + len(e['Older'])
    return {'Items': out}


def device_log(did, limit=200):
    ids = [x for x in str(did).split(',') if x][:50]
    with S.sqlite_session(S.DATA / 'library.sqlite') as c:
        rows = c.execute('SELECT at,icon,text,place FROM device_log WHERE device_id IN (%s) ORDER BY at DESC LIMIT ?' % ','.join('?' * len(ids)),
                         ids + [limit]).fetchall() if ids else []
    return {'Items': [{'At': a, 'Icon': i or '', 'Text': t or '', 'Place': p or ''} for a, i, t, p in rows]}
