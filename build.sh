#!/bin/sh
# Baut das WD-App-Paket (MyCloudEX2Ultra) mit mksapkg-OS5 aus github.com/WDCommunity/wdpksrc.
# Aufruf: sh build.sh   ->  dist/butchiesmediacenter_<Version>_EX2Ultra.bin
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
T=${TMPDIR:-/tmp}/wdpksrc
[ -x "$T/mksapkg-OS5" ] || { rm -rf "$T"; git clone -q --depth 1 https://github.com/WDCommunity/wdpksrc.git "$T"; chmod +x "$T/mksapkg-OS5"; }
# mksapkg signiert per openssl BF-CBC -> unter OpenSSL 3 den "legacy"-Provider einschalten
C=$(mktemp); printf 'openssl_conf=i\n[i]\nproviders=p\n[p]\ndefault=d\nlegacy=l\n[d]\nactivate=1\n[l]\nactivate=1\n' > "$C"; export OPENSSL_CONF="$C"
APPDIR=$(cd "${1:-$HERE/app}" && pwd)
W=$(mktemp -d); cp -r "$APPDIR" "$W/butchiesmediacenter"; rm -f "$W/butchiesmediacenter/apkg.sign"; find "$W" -name __pycache__ -prune -exec rm -rf {} +
# Das Checkout enthält nur einen lokalen jfweb-Symlink; das Web-Release wird unten paketiert.
[ -L "$W/butchiesmediacenter/jfweb" ] && rm "$W/butchiesmediacenter/jfweb"
# Jellyfin-Weboberfläche (GPL, unverändert) für das Python-Media-Center: Version aus webui/VERSION,
# gebaut vom Workflow „Jellyfin-Weboberfläche bauen“ (Release webui-<Version>), ohne .map-Dateien.
# Nicht im Git, nur im Paket.
if [ -f "$APPDIR/jf_api.py" ] && [ ! -f "$W/butchiesmediacenter/jfweb/index.html" ]; then
  WV=$(tr -d ' \n' < "$HERE/webui/VERSION")
  WEB=${JFWEB_DIR:-${TMPDIR:-/tmp}/jfweb-cache/$WV}
  if [ ! -f "$WEB/index.html" ]; then
    mkdir -p "$WEB"
    curl -fsSL -o "$WEB.tar.xz" "https://github.com/Butchies/butchies-media-center/releases/download/webui-$WV/jellyfin-web-$WV.tar.xz"
    tar -xJf "$WEB.tar.xz" -C "$WEB" && rm -f "$WEB.tar.xz"
  fi
  test -f "$WEB/index.html"
  mkdir -p "$W/butchiesmediacenter/jfweb"
  (cd "$WEB" && tar -cf - --exclude='*.map' .) | (cd "$W/butchiesmediacenter/jfweb" && tar -xf -)
fi
# Eigenes FFmpeg/FFprobe (statisch, 64K-ausgerichtet für den 32-KB-Seiten-Kernel der WD EX2 Ultra) nach bin/
if [ -f "$APPDIR/jf_api.py" ]; then
  FFT=${FF_TARBALL:-${TMPDIR:-/tmp}/ffmpeg-armhf-static-64k.tar.xz}
  if [ ! -s "$FFT" ]; then
    URL=$(curl -fsSL --retry 5 --retry-delay 5 --retry-all-errors ${GH_TOKEN:+-H "Authorization: Bearer $GH_TOKEN"} "https://api.github.com/repos/Butchies/jellyfin/releases?per_page=30" | grep -o '"browser_download_url": *"[^"]*ffmpeg-[^"]*armhf-static-64k\.tar\.xz"' | head -n1 | sed 's/.*"\(https[^"]*\)"/\1/')
    curl -fsSL --retry 5 --retry-delay 5 -o "$FFT" "$URL"
  fi
  mkdir -p "$W/butchiesmediacenter/bin" && tar -xJf "$FFT" -C "$W/butchiesmediacenter/bin" ./ffmpeg ./ffprobe ./COPYING.LGPLv2.1 2>/dev/null || tar -xJf "$FFT" -C "$W/butchiesmediacenter/bin"
  chmod +x "$W/butchiesmediacenter/bin/ffmpeg" "$W/butchiesmediacenter/bin/ffprobe"
fi
# Decoder-Kern des Butchies-Web-Players (FFmpeg als WebAssembly) nach bmcweb/player/core/
if [ -f "$APPDIR/bmcweb/player/player.js" ]; then
  WPT=${WP_TARBALL:-${TMPDIR:-/tmp}/bmc-webplayer-core.tar.xz}
  if [ ! -s "$WPT" ]; then
    # feste, geprüfte Version (kein API-Aufruf → kein 403 durch Anfrage-Limit); bei neuer Kern-Version hier den Tag ändern
    URL=${WP_URL:-https://github.com/Butchies/jellyfin/releases/download/webplayer-core-20261118-2040/bmc-webplayer-core.tar.xz}
    curl -fsSL --retry 4 --retry-delay 3 -o "$WPT" "$URL"
  fi
  mkdir -p "$W/butchiesmediacenter/bmcweb/player/core" && tar -xJf "$WPT" -C "$W/butchiesmediacenter/bmcweb/player/core"
fi
chmod +x "$W"/butchiesmediacenter/*.sh
VER=$(sed -n 's/^Version:[[:space:]]*//p' "$APPDIR/apkg.rc")
(cd "$W/butchiesmediacenter" && "$T/mksapkg-OS5" -E -s -m MyCloudEX2Ultra >/dev/null)
mkdir -p "$HERE/dist"; mv "$W"/MyCloudEX2Ultra_butchiesmediacenter_* "$HERE/dist/butchiesmediacenter_${VER}_EX2Ultra.bin"
rm -rf "$W" "$C"; echo "$HERE/dist/butchiesmediacenter_${VER}_EX2Ultra.bin"
