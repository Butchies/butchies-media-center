#!/usr/bin/env python3
"""Legt die unveränderlichen Dateien der Weboberfläche in die App (app/src/main/assets/web).

Aufruf: webassets.py <entpackte jellyfin-web> <Zielordner>
Nicht dabei: Dateien, die der Server beim Ausliefern ändert (Startseite, Logos, Designs), Quellkarten und die
sehr großen asiatischen Schriften – die kommen bei Bedarf weiter vom Server.
"""
import re
import shutil
import sys
from pathlib import Path

HASHED = re.compile(r'\.[0-9a-f]{16,}\.')
SERVER = re.compile(r'(icon-transparent|banner-light|banner-dark|favicon|touchicon|32px|40px|notificationicon)')
SKIP_FONT = re.compile(r'^noto-sans-(sc|tc|hk|jp|kr)-')
TYPES = ('.js', '.css', '.json', '.woff2', '.png', '.jpg', '.svg', '.wasm')


def main(src, dst):
    src, dst = Path(src), Path(dst)
    index = (src / 'index.html').read_text('utf-8')
    builds = set(re.findall(r'\.bundle\.js\?([0-9a-f]{16,})', index))
    if len(builds) != 1:
        raise SystemExit('Stand der Weboberfläche nicht eindeutig: %s' % builds)
    shutil.rmtree(dst, ignore_errors=True)
    dst.mkdir(parents=True)
    count = size = 0
    for f in sorted(src.rglob('*')):
        rel = f.relative_to(src)
        name = f.name
        if not f.is_file() or f.is_symlink() or rel.parts[0] == 'themes' or not name.endswith(TYPES):
            continue
        if SERVER.search(name) or SKIP_FONT.match(name) or not (HASHED.search(name) or name.endswith('.bundle.js')):
            continue
        (dst / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(f, dst / rel)
        count += 1
        size += f.stat().st_size
    (dst / 'BUILD').write_text(builds.pop() + '\n', 'utf-8')
    print('%d Dateien, %.1f MB in der App' % (count, size / 1e6))
    if count < 100:
        raise SystemExit('Zu wenige Dateien – Abbruch')


if __name__ == '__main__':
    main(*sys.argv[1:3])
