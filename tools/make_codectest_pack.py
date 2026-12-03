#!/usr/bin/env python3
"""Erzeugt das Prüfpaket für den Codec-Test: app/codectest/ (fertige, winzige Testdateien + manifest.json).

Alle Dateien sind künstlich erzeugt (Testbild + Sinuston, Text, gezeichnete Bilder) – keine fremden Inhalte.
Aufruf: python3 tools/make_codectest_pack.py        (braucht ffmpeg mit libx264/libx265/libvpx-vp9/libsvtav1 + Pillow)
Danach app/codectest/ einchecken. Das Paket wird mit dem Media Center ausgeliefert, damit der Test OHNE ffmpeg auf dem NAS läuft."""
import json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'app' / 'codectest'
SEC = 1.0
FF = shutil.which('ffmpeg') or 'ffmpeg'

VID = {'h264': ('libx264', {8: 'yuv420p', 10: 'yuv420p10le'}, ['-preset', 'ultrafast']),
       'hevc': ('libx265', {8: 'yuv420p', 10: 'yuv420p10le'}, ['-tag:v', 'hvc1', '-x265-params', 'log-level=error']),
       'vp9': ('libvpx-vp9', {8: 'yuv420p', 10: 'yuv420p10le'}, ['-deadline', 'realtime', '-cpu-used', '8']),
       'av1': ('libsvtav1', {8: 'yuv420p', 10: 'yuv420p10le'}, ['-preset', '12'])}
VNAME = {'h264': 'H.264', 'hevc': 'H.265', 'vp9': 'VP9', 'av1': 'AV1'}
AUD = {'aac': ('aac', []), 'mp3': ('libmp3lame', []), 'opus': ('libopus', []), 'vorbis': ('libvorbis', []), 'flac': ('flac', []),
       'ac3': ('ac3', []), 'eac3': ('eac3', []), 'dts': ('dca', ['-strict', '-2', '-ar', '48000']), 'truehd': ('truehd', ['-strict', '-2']),
       'pcm': ('pcm_s16le', []), 'alac': ('alac', []), 'mp2': ('mp2', [])}
ANAME = {'aac': 'AAC', 'mp3': 'MP3', 'opus': 'Opus', 'vorbis': 'Vorbis', 'flac': 'FLAC', 'ac3': 'AC3', 'eac3': 'E-AC3', 'dts': 'DTS',
         'truehd': 'TrueHD', 'pcm': 'PCM', 'alac': 'ALAC', 'mp2': 'MP2'}
MKV_ONLY = {'dts', 'truehd', 'vorbis', 'pcm', 'mp2'}
NOBR = {'flac', 'pcm', 'alac', 'truehd'}
FREQ = [330, 440, 550, 660]

items = []   # manifest
jobs = []    # (name, cmd)


def add(group, id_, label, file, kind, **extra):
    items.append(dict(group=group, id=id_, label=label, file=file, kind=kind, **extra))


def atrack(i, a, ch=2, small=True):
    """Ausgabe-Optionen für Tonspur i (Codec a)"""
    code, extra = AUD[a]
    o = ['-c:a:%d' % i, code] + extra
    if a not in NOBR:
        o += ['-b:a:%d' % i, ('768k' if code == 'dca' else ('384k' if ch > 2 else '96k'))]
    o += ['-ac:a:%d' % i, str(ch)]
    if a == 'pcm' and ch == 2 and small:
        o += ['-ar:a:%d' % i, '16000']
    if code == 'libopus' and ch > 2:
        o += ['-mapping_family:a:%d' % i, '1']
    return o


QUAL = {'libx264': ['-crf', '40'], 'libx265': ['-crf', '40'], 'libvpx-vp9': ['-b:v', '60k', '-crf', '50'], 'libsvtav1': ['-crf', '55']}
QUAL4K = {'libx264': ['-crf', '48'], 'libx265': ['-crf', '48'], 'libvpx-vp9': ['-b:v', '150k', '-crf', '55'], 'libsvtav1': ['-crf', '60']}


def venc(v, bits, extra_pix=None, big=False):
    enc, pix, ex = VID[v]
    return ['-c:v', enc, '-pix_fmt', extra_pix or pix[bits]] + ex + (QUAL4K if big else QUAL)[enc] + ['-g', '24']


def src(size='320x180', rate=24, dur=SEC):
    return ['-f', 'lavfi', '-i', 'testsrc2=size=%s:rate=%s:duration=%s' % (size, rate, dur)]


def sine(i, dur=SEC):
    return ['-f', 'lavfi', '-i', 'sine=frequency=%d:duration=%s' % (FREQ[i % 4], dur)]


def job(file, cmd):
    jobs.append((file, [FF, '-hide_banner', '-loglevel', 'error', '-y'] + cmd + [str(OUT / file)]))


# 1) Matrix Video × Ton (Standard-Auflösung, Stereo)
for v in VID:
    for b in (8, 10):
        for a in AUD:
            ext = 'mkv' if a in MKV_ONLY else 'mp4'
            f = 'av-%s%d-%s.%s' % (v, b, a, ext)
            job(f, src() + sine(0) + ['-map', '0:v', '-map', '1:a'] + venc(v, b) + atrack(0, a) + ['-shortest'])
            add('av', '%s%d/%s' % (v, b, a), '%s %d Bit + %s' % (VNAME[v], b, ANAME[a]), f, 'video', v=v, bits=b, a=a)

# 2) Mix: mehrere Tonspuren in einer Datei (Datei von Anfang an mit allen Spuren; Spur k einzeln als AAC-Variante)
MIXES = [['dts', 'ac3', 'aac'], ['truehd', 'eac3', 'aac'], ['dts', 'eac3', 'flac', 'aac'], ['ac3', 'opus', 'mp3']]
for v, b in (('h264', 8), ('hevc', 8), ('h264', 10), ('hevc', 10)):
    for m in MIXES:
        key = '+'.join(m)
        fkey = '_'.join(m)   # kein '+' im Dateinamen (URL-sicher)
        f = 'mix-%s%d-%s.mkv' % (v, b, fkey)
        cmd = src()
        for i in range(len(m)):
            cmd += sine(i)
        cmd += ['-map', '0:v'] + sum((['-map', '%d:a' % (i + 1)] for i in range(len(m))), []) + venc(v, b)
        for i, a in enumerate(m):
            cmd += atrack(i, a)
        job(f, cmd + ['-shortest'])
        add('mix', '%s%d/%s' % (v, b, key), '%s %d Bit + %s' % (VNAME[v], b, ' / '.join(ANAME[x] for x in m)), f, 'video', v=v, bits=b, tracks=m)
        for k, a in enumerate(m):   # „KI-Rettung“: nur Spur k, als AAC
            f2 = 'mix-%s%d-%s.track%d.mp4' % (v, b, fkey, k)
            cmd2 = src() + sine(k) + ['-map', '0:v', '-map', '1:a'] + venc(v, b) + atrack(0, 'aac') + ['-shortest']
            job(f2, cmd2)
            add('mixfix', '%s%d/%s/%d' % (v, b, key, k), 'Spur %d als AAC' % (k + 1), f2, 'video', v=v, bits=b, parent='%s%d/%s' % (v, b, key), track=k)

# 3) Nur Ton: Formate, Surround (5.1/7.1), hohe Abtastraten
AO = [('aac', 2, 'm4a'), ('mp3', 2, 'mp3'), ('opus', 2, 'mka'), ('vorbis', 2, 'mka'), ('flac', 2, 'flac'), ('ac3', 2, 'mka'), ('eac3', 2, 'mka'),
      ('dts', 2, 'mka'), ('truehd', 2, 'mka'), ('pcm', 2, 'wav'), ('alac', 2, 'm4a'), ('mp2', 2, 'mka'),
      ('aac', 6, 'm4a'), ('ac3', 6, 'mka'), ('eac3', 6, 'mka'), ('dts', 6, 'mka'), ('truehd', 6, 'mka'), ('flac', 6, 'flac'), ('opus', 6, 'mka'), ('pcm', 6, 'wav'),
      ('flac', 8, 'flac'), ('pcm', 8, 'wav')]
for a, ch, ext in AO:
    f = 'ao-%s-%dch.%s' % (a, ch, ext)
    job(f, sine(0, 0.6) + ['-map', '0:a'] + atrack(0, a, ch, small=False))
    add('audio', '%s/%d' % (a, ch), '%s %s' % (ANAME[a], {2: 'Stereo', 6: '5.1', 8: '7.1'}[ch]), f, 'audio', a=a, ch=ch)
for name, label, extra in (('flac96', 'FLAC 24 Bit / 96 kHz', ['-c:a', 'flac', '-sample_fmt', 's32', '-ar', '96000']),
                           ('pcm96', 'PCM 24 Bit / 96 kHz', ['-c:a', 'pcm_s24le', '-ar', '96000']),
                           ('mp3_32', 'MP3 32 kHz', ['-c:a', 'libmp3lame', '-ar', '32000', '-b:a', '96k'])):
    ext = {'flac96': 'flac', 'pcm96': 'wav', 'mp3_32': 'mp3'}[name]
    f = 'ao-%s.%s' % (name, ext)
    job(f, sine(0, 0.6) + ['-map', '0:a'] + extra)
    add('audio', name, label, f, 'audio', a=name.rstrip('0123456789_'), ch=2)

# 4) Bild: Auflösung, Bildrate, HDR, Farbformate
RES = [('480p', '854x480'), ('720p', '1280x720'), ('1080p', '1920x1080'), ('4k', '3840x2160')]
for v, b in (('h264', 8), ('hevc', 8), ('hevc', 10), ('vp9', 8), ('av1', 8)):
    for rn, size in RES:
        if rn == '4k' and (v, b) not in (('h264', 8), ('hevc', 10), ('vp9', 8), ('av1', 8)):
            continue
        if rn in ('480p', '720p') and (v, b) not in (('h264', 8), ('hevc', 10)):
            continue
        f = 'pic-%s%d-%s.mp4' % (v, b, rn)
        job(f, src(size, 24, 1.0) + sine(0, 1.0) + ['-map', '0:v', '-map', '1:a'] + venc(v, b, big=(rn == '4k')) + atrack(0, 'aac') + ['-shortest'])
        add('res', '%s%d/%s' % (v, b, rn), '%s %d Bit · %s (%s)' % (VNAME[v], b, rn.upper() if rn != '4k' else '4K', size), f, 'video', v=v, bits=b, res=rn, w=int(size.split('x')[0]))
for fps in (24, 25, 30, 50, 60):
    f = 'pic-h264-%dfps.mp4' % fps
    job(f, src("640x360", fps, 1.0) + sine(0) + ['-map', '0:v', '-map', '1:a'] + venc('h264', 8) + atrack(0, 'aac') + ['-shortest'])
    add('fps', str(fps), 'H.264 · %d Bilder/s' % fps, f, 'video', v='h264', bits=8, fps=fps)
HDR = [('hdr10', 'HDR10 (PQ, BT.2020)', 'smpte2084', 'colorprim=bt2020:transfer=smpte2084:colormatrix=bt2020nc:master-display=G(13250,34500)B(7500,3000)R(34000,16000)WP(15635,16450)L(10000000,1):max-cll=1000,400'),
       ('hlg', 'HLG (BT.2020)', 'arib-std-b67', 'colorprim=bt2020:transfer=arib-std-b67:colormatrix=bt2020nc')]
for id_, label, trc, params in HDR:
    f = 'pic-hevc10-%s.mp4' % id_
    job(f, src("1280x720", 24, 1.0) + sine(0) + ['-map', '0:v', '-map', '1:a', '-c:v', 'libx265', '-pix_fmt', 'yuv420p10le', '-tag:v', 'hvc1', '-crf', '38', '-x265-params', 'log-level=error:' + params,
        '-color_primaries', 'bt2020', '-color_trc', trc, '-colorspace', 'bt2020nc', '-g', '24'] + atrack(0, 'aac') + ['-shortest'])
    add('hdr', id_, 'H.265 10 Bit · ' + label, f, 'video', v='hevc', bits=10, hdr=id_)
f = 'pic-vp9-hdr10.webm'
job(f, src("1280x720", 24, 1.0) + sine(0) + ['-map', '0:v', '-map', '1:a', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p10le', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '120k', '-crf', '48',
    '-color_primaries', 'bt2020', '-color_trc', 'smpte2084', '-colorspace', 'bt2020nc', '-c:a', 'libopus', '-b:a', '96k', '-shortest'])
add('hdr', 'vp9hdr', 'VP9 10 Bit · HDR10 (PQ, BT.2020)', f, 'video', v='vp9', bits=10, hdr='hdr10')
for id_, label, v, pix in (('h264-422-10', 'H.264 · 4:2:2 · 10 Bit', 'h264', 'yuv422p10le'), ('h264-444', 'H.264 · 4:4:4 · 8 Bit', 'h264', 'yuv444p'),
                           ('hevc-422-10', 'H.265 · 4:2:2 · 10 Bit', 'hevc', 'yuv422p10le'), ('hevc-444', 'H.265 · 4:4:4 · 8 Bit', 'hevc', 'yuv444p')):
    f = 'pic-%s.mp4' % id_
    job(f, src("640x360", 24, 1.0) + sine(0) + ['-map', '0:v', '-map', '1:a'] + venc(v, 8, pix) + atrack(0, 'aac') + ['-shortest'])
    add('chroma', id_, label, f, 'video', v=v, bits=10 if '10' in pix else 8)

# 5) Untertitel: Datei neben dem Film (WebVTT, vom Browser lesbar) + Film mit eingebauter Untertitelspur (läuft er noch?)
VTT = 'WEBVTT\n\n00:00:00.000 --> 00:00:00.800\nErster Untertitel\n\n00:00:00.800 --> 00:00:01.500\nZweiter Untertitel – äöüß €\n'
SRT = '1\n00:00:00,000 --> 00:00:00,800\nErster Untertitel\n\n2\n00:00:00,800 --> 00:00:01,500\nZweiter Untertitel – äöüß €\n'
ASS = ('[Script Info]\nScriptType: v4.00+\nPlayResX: 320\nPlayResY: 180\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,'
       'Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Default,Arial,20,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,2,0,2,10,10,10,1\n\n'
       '[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\nDialogue: 0,0:00:00.00,0:00:00.80,Default,,0,0,0,,Erster Untertitel\nDialogue: 0,0:00:00.80,0:00:01.50,Default,,0,0,0,,Zweiter Untertitel\n')

# 6) Standbilder (Cover/Hintergründe/Logos): jeweils 640x360 gezeichnetes Testbild
IMG = ['jpg', 'png', 'webp', 'avif', 'gif', 'bmp', 'ico', 'svg']


def make_images():
    from PIL import Image, ImageDraw
    w, h = 320, 180
    im = Image.new('RGB', (w, h), (20, 40, 70)); d = ImageDraw.Draw(im)
    for i in range(0, w, 20):
        d.rectangle([i, 0, i + 10, h], fill=(30 + i // 4, 90, 160))
    d.ellipse([110, 40, 210, 140], fill=(240, 190, 40)); d.text((125, 85), 'Butchies Test', fill=(0, 0, 0))
    for ext in IMG:
        f = 'img-test.' + ext
        p = OUT / f
        if ext == 'svg':
            p.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#143"/><circle cx="160" cy="90" r="60" fill="#fb4"/></svg>', 'utf-8')
        elif ext == 'ico':
            im.resize((64, 64)).save(p, sizes=[(32, 32), (64, 64)])
        elif ext == 'gif':
            frames = [im.copy().rotate(a) for a in (0, 5, 10)]; frames[0].save(p, save_all=True, append_images=frames[1:], duration=100, loop=0)
        elif ext == 'jpg':
            im.save(p, quality=70)
        elif ext in ('webp', 'avif'):
            im.save(p, quality=60)
        else:
            im.save(p)
        add('image', ext, {'jpg': 'JPEG', 'png': 'PNG', 'webp': 'WebP', 'avif': 'AVIF', 'gif': 'GIF (animiert)', 'bmp': 'BMP', 'ico': 'ICO', 'svg': 'SVG'}[ext], f, 'image')


def run(j):
    f, cmd = j
    r = subprocess.run(cmd, capture_output=True)
    return f, r.returncode, r.stderr.decode('utf-8', 'replace')[-300:]


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    (OUT / 'sub-test.vtt').write_text(VTT, 'utf-8'); (OUT / 'sub-test.srt').write_text(SRT, 'utf-8'); (OUT / 'sub-test.ass').write_text(ASS, 'utf-8')
    add('subs', 'vtt', 'Untertitel-Datei WebVTT (.vtt)', 'sub-test.vtt', 'text')
    add('subs', 'srt', 'Untertitel-Datei SubRip (.srt)', 'sub-test.srt', 'text')
    add('subs', 'ass', 'Untertitel-Datei ASS (.ass)', 'sub-test.ass', 'text')
    # Filme mit eingebauter Untertitelspur
    job('sub-mkv-srt.mkv', src() + sine(0) + ['-i', str(OUT / 'sub-test.srt'), '-map', '0:v', '-map', '1:a', '-map', '2:s'] + venc('h264', 8) + atrack(0, 'aac') + ['-c:s', 'srt', '-shortest'])
    job('sub-mkv-ass.mkv', src() + sine(0) + ['-i', str(OUT / 'sub-test.ass'), '-map', '0:v', '-map', '1:a', '-map', '2:s'] + venc('h264', 8) + atrack(0, 'aac') + ['-c:s', 'ass', '-shortest'])
    job('sub-mp4-movtext.mp4', src() + sine(0) + ['-i', str(OUT / 'sub-test.srt'), '-map', '0:v', '-map', '1:a', '-map', '2:s'] + venc('h264', 8) + atrack(0, 'aac') + ['-c:s', 'mov_text', '-shortest'])
    for f, l in (('sub-mkv-srt.mkv', 'Film mit eingebautem SRT (MKV)'), ('sub-mkv-ass.mkv', 'Film mit eingebautem ASS (MKV)'), ('sub-mp4-movtext.mp4', 'Film mit eingebautem mov_text (MP4)')):
        add('subvid', f.split('.')[0], l, f, 'video', v='h264', bits=8)
    make_images()
    bad = 0
    with ThreadPoolExecutor(max_workers=max(2, (os.cpu_count() or 2))) as ex:
        for f, rc, err in ex.map(run, jobs):
            if rc != 0 or not (OUT / f).is_file() or (OUT / f).stat().st_size < 200:
                bad += 1; print('FEHLER', f, err.strip()[:200])
    # Einträge ohne erzeugte Datei weglassen (Manifest ehrlich)
    have = [i for i in items if (OUT / i['file']).is_file()]
    (OUT / 'manifest.json').write_text(json.dumps({'version': 1, 'seconds': SEC, 'items': have}, ensure_ascii=False, indent=0), 'utf-8')
    total = sum(p.stat().st_size for p in OUT.iterdir())
    print('Dateien: %d, im Manifest: %d, nicht erzeugt: %d, Größe: %.1f MB' % (len(list(OUT.iterdir())), len(have), len(items) - len(have), total / 1e6))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
