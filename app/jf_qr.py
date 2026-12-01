"""Anmelden per QR-Code (3.47.0).

Fernseher: POST /bmc/qr/start  -> {secret, code, qr, expires}      (ohne Anmeldung)
Fernseher: POST /bmc/qr/poll {secret} -> wartet | Anmeldung          (einmalig)
Handy:     GET  /koppeln?code=123456  -> Bestätigungsseite
Handy:     GET  /bmc/qr/info?code=…   -> Gerätename                   (angemeldet)
Handy:     POST /bmc/qr/approve {code}                                (angemeldet)

Das Geheimnis kennt nur der Fernseher; die 6-stellige Zahl dient zum Vergleichen und zum Bestätigen. Codes gelten
3 Minuten und nur einmal, liegen nur im Arbeitsspeicher und werden pro Adresse begrenzt.
"""
import hashlib
import secrets
import threading
import time

from qr_local import svg_for_text

S = None
A = None
LIFE = 180
MAX_OPEN = 40                     # offene Codes insgesamt
_lock = threading.Lock()
_open = {}                        # sha256(secret) -> Eintrag
_hits = {}                        # Adresse -> Zeitpunkte


def setup(server_module, api_module):
    global S, A
    S, A = server_module, api_module


def _limited(key, count, window):
    now = time.time()
    with _lock:
        for k in [k for k, v in _hits.items() if not v or now - v[-1] > 900]:
            del _hits[k]
        hits = [t for t in _hits.get(key, []) if now - t < window]
        if len(hits) >= count:
            _hits[key] = hits
            return True
        hits.append(now)
        _hits[key] = hits
    return False


def _clean():
    now = time.time()
    for k in [k for k, v in _open.items() if v['expires'] <= now]:
        del _open[k]


def _by_code(code):
    for v in _open.values():
        if v['code'] == code and v['expires'] > time.time():
            return v
    return None


def _base(h):
    if S.via_proxy(h) and h.headers.get('X-Forwarded-Host'):
        return 'https://' + h.headers.get('X-Forwarded-Host').split(',')[0].strip()
    return ('https' if S.TLS_CERT and S.TLS_KEY else 'http') + '://' + (h.headers.get('Host') or '').strip()


def start(h):
    client = S.client_ip(h)
    if _limited('start:' + client, 12, 300):
        return A.J(h, {'error': 'Zu viele Anfragen. Bitte kurz warten.'}, 429)
    name = str(A.body_json(h, 2000).get('Device') or 'Fernseher')
    name = ' '.join(name.split())[:40] or 'Fernseher'
    secret = secrets.token_urlsafe(32)
    with _lock:
        _clean()
        if len(_open) >= MAX_OPEN:
            return A.J(h, {'error': 'Gerade sind zu viele Codes offen. Bitte kurz warten.'}, 429)
        code = '%06d' % secrets.randbelow(1000000)
        while _by_code(code):
            code = '%06d' % secrets.randbelow(1000000)
        _open[hashlib.sha256(secret.encode()).hexdigest()] = {'code': code, 'device': name, 'expires': time.time() + LIFE, 'user': None}
    svg = svg_for_text(_base(h) + '/koppeln?code=' + code)
    if isinstance(svg, bytes):
        svg = svg.decode('utf-8')
    return A.J(h, {'secret': secret, 'code': code, 'expires': LIFE, 'qr': svg[svg.find('<svg'):]})


def poll(h, sid):
    secret = str(A.body_json(h, 2000).get('secret') or '')[:128]
    key = hashlib.sha256(secret.encode()).hexdigest()
    with _lock:
        _clean()
        entry = _open.get(key)
        if entry and entry['user'] is not None:
            del _open[key]        # nur einmal
    if not entry:
        return A.J(h, {'state': 'expired'})
    if entry['user'] is None:
        return A.J(h, {'state': 'waiting'})
    token = S.accounts.create_session(entry['user'], (entry['device'] + ' · QR-Anmeldung')[:80])
    user = S.accounts.user(token)
    if not user:
        return A.J(h, {'state': 'expired'})
    return A.J(h, {'state': 'ok', 'AccessToken': token, 'ServerId': sid, 'User': A.user_dto(user, sid)})


def info(h, code):
    with _lock:
        entry = _by_code(code)
        if entry and entry['user'] is None:
            return A.J(h, {'Device': entry['device']})
    return A.J(h, {'error': 'Dieser Code ist abgelaufen. Bitte den neuen Code am Fernseher scannen.'}, 404)


def approve(h, user):
    if _limited('approve:%d' % user[0], 10, 300):
        return A.J(h, {'error': 'Zu viele Versuche. Bitte kurz warten.'}, 429)
    code = str(A.body_json(h, 2000).get('code') or '')[:12]
    with _lock:
        entry = _by_code(code)
        if entry and entry['user'] is None:
            entry['user'] = user[0]
            return A.J(h, {'ok': True, 'Device': entry['device']})
    return A.J(h, {'error': 'Dieser Code ist abgelaufen. Bitte den neuen Code am Fernseher scannen.'}, 404)


def page(h):
    data = (S.ROOT / 'bmcweb' / 'koppeln.html').read_bytes()
    h.send(200, data, 'text/html; charset=utf-8', {'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY'})
    return True
