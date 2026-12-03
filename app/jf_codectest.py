"""Codec-Test (Einstellungen → Butchies → Codec-Test) für das Butchies Media Center.

Der Server liefert dem Browser/Gerät:
  * den Testplan (alle Video-/Tonformate + ein Mix aus den echten Filmen der Bibliothek),
  * auf Wunsch kleine Prüfclips (nur wenn ffmpeg auf dem Gerät des Servers vorhanden ist),
  * und speichert den Bericht samt den „gelernten“ Regeln pro Gerät.
Die eigentliche Prüfung (abspielen, Farbe grün/rot, Tonspur wechseln) macht bmcweb/bmc-codectest.js im Gerät,
weil nur das Gerät weiß, was es wirklich abspielen kann."""
import hashlib, json, os, re, subprocess, time
from pathlib import Path
import jf_api as A

# Prüfclip-Formate: (Name, ffmpeg-Encoder, Container, Zusatz) – nur Formate, die ffmpeg selbst erzeugen kann
VIDEO = {'h264': ('libx264', {8: 'yuv420p', 10: 'yuv420p10le'}),
         'hevc': ('libx265', {8: 'yuv420p', 10: 'yuv420p10le'}),
         'vp9': ('libvpx-vp9', {8: 'yuv420p', 10: 'yuv420p10le'}),
         'av1': ('libsvtav1', {8: 'yuv420p', 10: 'yuv420p10le'})}
AUDIO = {'aac': ('aac', []), 'mp3': ('libmp3lame', []), 'opus': ('libopus', []), 'vorbis': ('libvorbis', []),
         'flac': ('flac', []), 'ac3': ('ac3', []), 'eac3': ('eac3', []), 'dts': ('dca', ['-strict', '-2', '-ar:a', '48000']),
         'truehd': ('truehd', ['-strict', '-2']), 'pcm': ('pcm_s16le', []), 'alac': ('alac', []), 'mp2': ('mp2', [])}
MKV_ONLY = {'dts', 'truehd', 'vorbis', 'pcm', 'mp2'}  # in MP4 nicht üblich → Matroska (so liegen sie auch in echten Filmen)
MAX_REPORT = 200_000
CLIP_SECONDS = 2


def _dir():
    d = A.S.DATA / 'codectest'
    d.mkdir(parents=True, exist_ok=True)
    return d


def _ffmpeg():
    return A.ffmpeg_bin()


def _enc_ok(ff, name):
    try:
        out = subprocess.run([ff, '-hide_banner', '-encoders'], capture_output=True, timeout=15).stdout.decode('utf-8', 'replace')
        return (' ' + name + ' ') in out
    except Exception:
        return False


def _encoders(ff):
    if not ff:
        return {'video': {}, 'audio': {}}
    try:
        out = subprocess.run([ff, '-hide_banner', '-encoders'], capture_output=True, timeout=15).stdout.decode('utf-8', 'replace')
    except Exception:
        return {'video': {}, 'audio': {}}
    have = lambda n: (' ' + n + ' ') in out
    return {'video': {k: have(v[0]) for k, v in VIDEO.items()}, 'audio': {k: have(v[0]) for k, v in AUDIO.items()}}


def _first(streams, typ):
    return next(((i, s) for i, s in enumerate(streams) if s.get('type') == typ), (None, None))


def library_plan(cat):
    """Aus den echten Filmen: je Kombination (Videoformat, Bit, erster Ton) einen kleinen Film + Filme mit mehreren Tonformaten (Mix)."""
    groups, mix = {}, {}
    for o in cat['items'].values():
        if o.get('folder') or o.get('kind') != 'video' or A.blocked(o):
            continue
        st = o.get('streams') or []
        vi, v = _first(st, 'Video')
        aud = [(i, s) for i, s in enumerate(st) if s.get('type') == 'Audio']
        if v is None or not aud:
            continue
        bits = int(v.get('bit_depth') or 8)
        entry = {'id': o['jid'], 'name': o['name'], 'bytes': o.get('bytes') or 0, 'w': o.get('width'), 'h': o.get('height'),
                 'v': {'codec': v.get('codec'), 'bits': bits, 'range': v.get('range') or 'SDR'},
                 'audio': [{'index': i, 'codec': s.get('codec'), 'profile': s.get('profile') or '', 'ch': s.get('channels') or 2,
                            'lang': s.get('language') or 'und', 'default': bool(s.get('default', True))} for i, s in aud]}
        key = '%s-%d-%s' % (v.get('codec'), bits, aud[0][1].get('codec'))
        if key not in groups or entry['bytes'] < groups[key]['entry']['bytes']:
            n = groups.get(key, {}).get('count', 0)
            groups[key] = {'key': key, 'entry': entry, 'count': n + 1}
        else:
            groups[key]['count'] += 1
        codecs = tuple(sorted({s.get('codec') for _, s in aud}))
        if len(codecs) > 1:
            mk = '%s-%d-%s' % (v.get('codec'), bits, '+'.join(codecs))
            if mk not in mix or entry['bytes'] < mix[mk]['bytes']:
                mix[mk] = dict(entry, key=mk)
    singles = sorted(groups.values(), key=lambda g: g['key'])[:80]
    return {'groups': [dict(g['entry'], key=g['key'], count=g['count']) for g in singles],
            'mix': sorted(mix.values(), key=lambda m: m['key'])[:40]}


def plan(cat):
    ff = _ffmpeg()
    enc = _encoders(ff)
    return {'ffmpeg': bool(ff), 'encoders': enc, 'video': [{'codec': c, 'bits': b} for c in VIDEO for b in (8, 10)],
            'audio': list(AUDIO), 'clipSeconds': CLIP_SECONDS, 'library': library_plan(cat)}


def _clean(q, key, allowed, default):
    v = (q.get(key) or default)
    return v if v in allowed else default


def clip(h, q):
    """GET /bmc/codectest/clip?v=hevc&b=10&a=eac3[&mix=aac,ac3,dts&track=1] – kleiner Prüfclip (wird einmal erzeugt und gemerkt)."""
    ff = _ffmpeg()
    if not ff:
        return A.J(h, {'error': 'FFMPEG_MISSING'}, 501)
    v = _clean(q, 'v', VIDEO, 'h264')
    b = 10 if q.get('b') == '10' else 8
    mix = [x for x in (q.get('mix') or '').split(',') if x in AUDIO][:6]
    tracks = mix or [_clean(q, 'a', AUDIO, 'aac')]
    track = int(q['track']) if (q.get('track') or '').isdigit() and int(q['track']) < len(tracks) else None  # nur diese Spur → AAC
    mkv = any(t in MKV_ONLY for t in tracks) or len(tracks) > 1 or v in ('vp9', 'av1') and False
    ext = 'mkv' if mkv else 'mp4'
    name = hashlib.sha1(('|'.join([v, str(b), ','.join(tracks), str(track), ext, 'v1'])).encode()).hexdigest()[:20] + '.' + ext
    f = _dir() / name
    if not f.is_file() or f.stat().st_size < 1000:
        enc, pix = VIDEO[v][0], VIDEO[v][1][b]
        if not _enc_ok(ff, enc):
            return A.J(h, {'error': 'ENCODER_MISSING', 'encoder': enc}, 501)
        cmd = [ff, '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=24:duration=%d' % CLIP_SECONDS]
        use = [track] if track is not None else range(len(tracks))
        for t in tracks:
            cmd += ['-f', 'lavfi', '-i', 'sine=frequency=%d:duration=%d' % (330 + 110 * tracks.index(t), CLIP_SECONDS)]
        cmd += ['-map', '0:v']
        for k in use:
            cmd += ['-map', '%d:a' % (k + 1)]
        cmd += ['-c:v', enc, '-pix_fmt', pix]
        if enc == 'libx265':
            cmd += ['-tag:v', 'hvc1', '-x265-params', 'log-level=error']
        if enc == 'libx264':
            cmd += ['-preset', 'ultrafast']
        if enc == 'libsvtav1':
            cmd += ['-preset', '12']
        if enc == 'libvpx-vp9':
            cmd += ['-deadline', 'realtime', '-cpu-used', '8']
        for n, k in enumerate(use):
            code, extra = AUDIO[tracks[k]]
            if track is not None:
                code, extra = 'aac', []
            if not _enc_ok(ff, code):
                return A.J(h, {'error': 'ENCODER_MISSING', 'encoder': code}, 501)
            cmd += ['-c:a:%d' % n, code] + extra
            if code not in ('flac', 'pcm_s16le', 'alac', 'truehd'):
                cmd += ['-b:a:%d' % n, '768k' if code == 'dca' else '96k']
            if code in ('aac', 'libopus', 'libvorbis', 'libmp3lame', 'ac3', 'eac3', 'dca', 'mp2'):
                cmd += ['-ac:a:%d' % n, '2']
        tmp = f.with_suffix('.tmp.' + ext)
        cmd += ['-shortest', str(tmp)]
        try:
            r = subprocess.run(cmd, capture_output=True, timeout=90)
        except Exception as e:
            return A.J(h, {'error': 'FFMPEG_FAILED', 'detail': str(e)[:120]}, 500)
        if r.returncode != 0 or not tmp.is_file():
            return A.J(h, {'error': 'FFMPEG_FAILED', 'detail': r.stderr.decode('utf-8', 'replace')[-200:]}, 500)
        os.replace(str(tmp), str(f))
    data = f.read_bytes()
    return h.send(200, data, 'video/x-matroska' if ext == 'mkv' else 'video/mp4', {'Cache-Control': 'no-store', 'Accept-Ranges': 'none'})


def _dev(q):
    d = re.sub(r'[^a-z0-9]', '', (q.get('device') or '').lower())[:24]
    return d or 'unbekannt'


PACK_MIME = {'.mp4': 'video/mp4', '.mkv': 'video/x-matroska', '.mka': 'audio/x-matroska', '.webm': 'video/webm', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg',
             '.flac': 'audio/flac', '.wav': 'audio/wav', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif',
             '.gif': 'image/gif', '.bmp': 'image/bmp', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.vtt': 'text/vtt; charset=utf-8',
             '.srt': 'text/plain; charset=utf-8', '.ass': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8'}


def pack_dir():
    return A.S.ROOT / 'codectest'


def pack_info():
    """Fertiges Prüfpaket (app/codectest/, wird mit dem Media Center ausgeliefert) – läuft ohne ffmpeg auf dem NAS."""
    try:
        m = json.loads((pack_dir() / 'manifest.json').read_text('utf-8'))
        return {'available': True, 'items': len(m.get('items', []))}
    except (OSError, ValueError):
        return {'available': False, 'items': 0}


def pack_file(h, name):
    """GET /bmc/codectest/pack/<datei> – nur Dateinamen aus dem Paketordner (kein Pfad)."""
    if not re.fullmatch(r'[A-Za-z0-9_.+\-]{1,90}', name or '') or name.startswith('.'):
        return A.J(h, {'error': 'NOT_FOUND'}, 404)
    f = pack_dir() / name
    try:
        if not f.is_file() or f.resolve().parent != pack_dir().resolve():
            return A.J(h, {'error': 'NOT_FOUND'}, 404)
        data = f.read_bytes()
    except OSError:
        return A.J(h, {'error': 'NOT_FOUND'}, 404)
    return h.send(200, data, PACK_MIME.get(f.suffix.lower(), 'application/octet-stream'), {'Cache-Control': 'private, max-age=3600', 'Accept-Ranges': 'none'})


SHARE_DIRS = ['/mnt/HD/HD_a2/TimeMachineBackup', '/shares/TimeMachineBackup', '/mnt/HD/HD_a2/Public']


def share_head(body, dev):
    hw = body.get('hw') if isinstance(body.get('hw'), dict) else {}
    model = hw.get('model') or hw.get('Modell') or hw.get('device') or ''
    c = body.get('counts') or {}
    return (
        'BUTCHIES MEDIA CENTER %s – CODEC-TEST\n'
        'Gerät: %s (Kennung %s)\n'
        'Browser/App: %s\n'
        'Zeit: %s\n'
        'Ergebnis: %s grün, %s durch die KI gerettet, %s rot\n'
        'So wird ausgewertet: Jede Datei des Test-Pakets wird auf diesem Gerät stumm abgespielt. '
        'Läuft Bild und Ton = [OK]. Geht etwas nicht, probiert die Regel-KI (feste Regeln, kein Sprachmodell) '
        'andere Tonspuren und dann einen AAC-Ton = [!] gerettet. Hilft nichts = [ROT]. '
        'Dazu kommen Abfragen der Gerätefähigkeiten (Decoder, HDR, Ton-Kanäle, Kopierschutz).\n'
        '%s\n\n' % (VERSION_TXT(), model or 'unbekannt', dev, str(body.get('ua') or '')[:200],
                     time.strftime('%d.%m.%Y %H:%M:%S'), c.get('ok', '?'), c.get('fix', '?'), c.get('bad', '?'), '-' * 40))


def share_rows(body):
    # alle nicht-grünen Einzelzeilen mit Grund (damit man sieht, WAS genau rot war)
    out = ['EINZELNE ROTE UND GERETTETE ZEILEN (Gruppe | Name | Ergebnis | Grund)']
    def line(g, r):
        if isinstance(r, dict) and r.get('s') in ('bad', 'fix'):
            out.append('%s | %s | %s | %s' % (g, r.get('n', ''), 'ROT' if r['s'] == 'bad' else 'GERETTET', (str(r.get('t') or r.get('m') or ''))[:300]))
    cells = body.get('cells') if isinstance(body.get('cells'), dict) else {}
    for k, v in cells.items():
        if isinstance(v, dict) and v.get('s') in ('bad', 'fix'):
            out.append('Prüfclip | %s | %s | %s' % (k, 'ROT' if v['s'] == 'bad' else 'GERETTET', str(v.get('t') or v.get('m') or '')[:300]))
    for r in body.get('mix') or []:
        line('Mix', r)
    for r in body.get('lib') or []:
        line('Meine Filme', r)
    extra = body.get('extra') if isinstance(body.get('extra'), dict) else {}
    for g, rows in extra.items():
        for r in rows if isinstance(rows, list) else []:
            line(g, r)
    rules = body.get('rules')
    if isinstance(rules, list) and rules:
        out.append('')
        out.append('GELERNTE KI-REGELN: ' + json.dumps(rules, ensure_ascii=False)[:3000])
    return '\n'.join(out) + '\n'


def VERSION_TXT():
    return str(getattr(A, 'VERSION', '') or '')


def share_copy(body, dev):
    # Textkopie der Auswertung in eine Freigabe, auf die der Nutzer im Explorer Zugriff hat
    txt = str(body.get('eval') or '').strip()
    if not txt:
        return ''
    name = 'Codec-Test-%s.txt' % re.sub(r'[^A-Za-z0-9_-]', '', str(dev))[:40]
    for d in SHARE_DIRS:
        try:
            if os.path.isdir(d):
                with open(os.path.join(d, name), 'w', encoding='utf-8') as fh:
                    fh.write(share_head(body, dev) + txt + '\n\n' + share_rows(body) + '\n' + json.dumps(body.get('hw') or {}, ensure_ascii=False, indent=1)[:20000] + '\n')
                return d + '/' + name
        except OSError:
            continue
    return ''


def route(h, method, p, q, user):
    """None = nicht zuständig."""
    if not p.startswith('/bmc/codectest'):
        return None
    if not user or not user[0]:
        return h.send(403, b'', 'text/plain', {}) or True
    sub = p[len('/bmc/codectest'):].strip('/')
    if sub == 'plan' and method == 'GET':
        return A.J(h, dict(plan(A.catalog()), pack=pack_info()))
    if sub.startswith('pack/') and method == 'GET':
        return pack_file(h, sub[5:])
    if sub == 'clip' and method == 'GET':
        return clip(h, q)
    if sub == 'report':
        f = _dir() / ('report-%s-%d.json' % (_dev(q), user[0]))
        if method == 'GET':
            try:
                return A.J(h, json.loads(f.read_text('utf-8')))
            except (OSError, ValueError):
                return A.J(h, {})
        if method == 'POST':
            body = A.body_json(h, MAX_REPORT)
            if not isinstance(body, dict):
                return A.J(h, {'error': 'INVALID'}, 400)
            body['savedAt'] = int(time.time())
            f.write_text(json.dumps(body, ensure_ascii=False)[:MAX_REPORT], 'utf-8')
            return A.J(h, {'ok': True, 'copy': share_copy(body, _dev(q))})
    return A.J(h, {'error': 'NOT_FOUND'}, 404)
