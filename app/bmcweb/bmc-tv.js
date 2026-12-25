/* Butchies Media Center – TV-App (ab 5.0.0): große normale Oberfläche, Fernbedienung, Geräte-Player, TV-Einstellungen.
   Wirkt NUR in der Butchies-TV-App (Kennung „ButchiesTV“ im Browsernamen) oder zum Ausprobieren mit ?tv=1 (aus: ?tv=0). */
(function () {
  'use strict';
  var q = /[?&]tv=([01])/.exec(location.search);
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ohne Speicher gilt die Voreinstellung */ } }
  if (q) set('bmcTvTest', q[1]);
  var on = /ButchiesTV\//.test(navigator.userAgent) || get('bmcTvTest') === '1';
  if (!on) return;
  var app = window.BmcTv || null;                       // Brücke zur App (nur dort vorhanden)
  window.BMC_TV = true;
  var root = document.documentElement;
  root.classList.add('bmc-tv');
  var lay = get('layout');                              // normale Oberfläche wie am PC – nur als Vorgabe, Anzeigemodus bleibt wählbar
  if (!lay || lay === 'desktop') set('layout', 'desktop-legacy');   // 'desktop' gibt es in Jellyfin 12 nicht (Auswahl war leer)
  var SIZES = { gross: 1280, mittel: 1600, klein: 1920, uhd: 3840 };
  function native() {                                  // echte Auflösung des Fernsehers (Full HD 1920, 4K 3840)
    var w = Math.round(Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1));
    return Math.max(1280, Math.min(w || 1920, 3840));
  }
  function width() { return SIZES[get('bmcTvSize')] || SIZES.klein; }   // fest Full HD, außer beim Einrichten anders gewählt
  function viewport() {
    var m = document.querySelector('meta[name=viewport]');
    if (!m) { m = document.createElement('meta'); m.name = 'viewport'; (document.head || root).appendChild(m); }
    var c = 'width=' + width() + ', user-scalable=no';
    if (m.getAttribute('content') !== c) m.setAttribute('content', c);
  }
  viewport();
  document.addEventListener('DOMContentLoaded', viewport);

  var css = document.createElement('style');
  css.textContent =
    // Android-WebView vergrößert Text sonst eigenmächtig („Font Boosting“) – Überschriften/Karten wurden riesig, Kopfzeile klein
    'html.bmc-tv,html.bmc-tv body{-webkit-text-size-adjust:100%!important;text-size-adjust:100%!important}' +
    // Jellyfin vergrößert die Grundschrift bei hohen Bildschirmen (min-height 1000px -> 27px) – auf dem TV wurde dadurch alles doppelt so groß wie am PC
    'html.bmc-tv{font-size:93%!important}' +
    'html.bmc-tv :focus{outline:4px solid #38bdf8!important;outline-offset:3px;box-shadow:0 0 22px #38bdf8aa!important}' +
    'html.bmc-tv .card :focus,html.bmc-tv .cardImageContainer:focus{border-radius:10px}' +
    'html.bmc-tv .bmcTvBtn{position:fixed;left:14px;bottom:14px;z-index:900;width:44px;height:44px;border-radius:50%;border:2px solid #38bdf8;background:#0b3d5ccc;color:#fff;font-size:20px}' +
    '#bmcTvMenu{position:fixed;inset:0;z-index:100000;background:#000c;display:grid;place-items:center}' +
    '#bmcTvMenu>div{width:560px;max-width:92vw;background:#0b1620;border:2px solid #38bdf8;border-radius:18px;padding:28px;color:#fff;display:grid;gap:14px}' +
    '#bmcTvMenu h2{margin:0}#bmcTvMenu button{font:700 19px system-ui;padding:16px;border-radius:12px;border:1px solid #5cc8f5;background:#0b3d5c;color:#fff;text-align:left;cursor:pointer}';
  (document.head || root).appendChild(css);

  /* ---------- Leistung: kurzer Check beim Start, danach richtet sich die App ein ----------
     bmcTvPerf: 'auto' (Standard, misst), 'fast' (immer schlank), 'nice' (alle Effekte). Ergebnis der Messung: bmcTvLite '1'/'0'. */
  var perfMode = get('bmcTvPerf') || 'auto';
  var liteCss = document.createElement('style');
  liteCss.textContent =
    // teure Effekte aus: Weichzeichner hinter Glas-Flächen, Schatten, Übergänge/Animationen, weiches Scrollen
    'html.bmc-tv-lite *,html.bmc-tv-lite *::before,html.bmc-tv-lite *::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;' +
    'transition:none!important;animation-duration:0s!important;animation-delay:0s!important;scroll-behavior:auto!important}' +
    'html.bmc-tv-lite .card,html.bmc-tv-lite .cardBox,html.bmc-tv-lite .cardImageContainer{box-shadow:none!important;filter:none!important}' +
    'html.bmc-tv-lite .skinHeader,html.bmc-tv-lite .headerTabs,html.bmc-tv-lite .MuiPaper-root,html.bmc-tv-lite .dialog{background-color:rgba(12,14,18,.94)!important}' +
    'html.bmc-tv-lite .backdropImage,html.bmc-tv-lite .backgroundContainer{filter:none!important}';
  (document.head || root).appendChild(liteCss);
  function lite(on) { root.classList.toggle('bmc-tv-lite', !!on); }
  if (perfMode === 'fast') lite(true);
  else if (perfMode === 'nice') lite(false);
  else {
    lite(get('bmcTvLite') === '1');                     // letztes Messergebnis sofort anwenden
    setTimeout(function () {                            // nach dem Laden ~2 s Bildrate messen
      var n = 0, t0 = 0;
      function tick(t) {
        if (!t0) t0 = t;
        n++;
        if (t - t0 < 2000) return requestAnimationFrame(tick);
        var fps = n * 1000 / (t - t0), slow = fps < 50;
        if (slow || get('bmcTvLite') !== '1') { set('bmcTvLite', slow ? '1' : '0'); lite(slow); }
        window.bmcTvFps = Math.round(fps);
      }
      requestAnimationFrame(tick);
    }, 4000);
  }
  function smooth() { return root.classList.contains('bmc-tv-lite') ? 'auto' : 'smooth'; }

  /* ---------- Fernbedienung: Pfeiltasten springen zum nächsten Element in dieser Richtung ---------- */
  var SEL = 'a[href],button,input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"]),.itemAction[data-action="link"]';
  function docs() {
    var list = [{ d: document, x: 0, y: 0 }];
    [].forEach.call(document.querySelectorAll('iframe.featurediframe'), function (f) {
      var r = f.getBoundingClientRect();
      try { if (r.height && f.contentDocument) { hook(f.contentDocument); list.push({ d: f.contentDocument, x: r.left, y: r.top, f: f }); } } catch (e) { /* fremder Rahmen */ }
    });
    return list;
  }
  function scope() {                                    // offene (sichtbare) Fenster/Menüs haben Vorrang
    var s = document.querySelectorAll('#bmcTvMenu, .bmc-lg, .dialogContainer .dialog.opened, .MuiPopover-root, .MuiDialog-root, .mainDrawer.drawer-open');
    for (var i = s.length - 1; i >= 0; i--) {
      if (s[i].classList.contains('MuiModal-hidden') || s[i].classList.contains('hide')) continue;
      var cs = getComputedStyle(s[i]);
      if (cs.display !== 'none' && cs.visibility !== 'hidden') return s[i];
    }
    return null;
  }
  function usable(el) {
    if (el.disabled || el.closest('[aria-hidden="true"],.hide,[hidden],[inert]')) return null;
    if (el.closest('.cardOverlayContainer') && !el.matches('a.cardImageContainer')) return null;   // in Filmkacheln nur das Bild
    // Detailseite: nur Knöpfe (Abspielen …), Karten (Besetzung, Staffeln, Ähnliches) und Reiter ansteuern –
    // nicht durch Genres, Studios, Schlagwörter, Links im Text und die Datei-Infos klicken
    if (el.closest('#itemDetailPage') && !el.closest('.mainDetailButtons, .card, .itemAction.cardImageContainer, .emby-scrollbuttons, .detailsTabs, .emby-tabs, .bmcVlc, .btnSeasonsMore, .selectSourceContainer, .selectAudioContainer, .selectSubtitlesContainer, .selectVideoContainer'))
      return null;
    if (el.matches('.textActionButton') && el.closest('.card') && el.closest('.card').querySelector('a.cardImageContainer')) return null;
    var r = el.getBoundingClientRect();
    if (r.width < 6 || r.height < 6) return null;
    var cs = el.ownerDocument.defaultView.getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none' || +cs.opacity === 0 && el.type !== 'checkbox' && el.type !== 'radio') return null;
    return r;
  }
  function candidates() {
    var sc = scope(), out = [];
    (sc ? [{ d: sc, x: 0, y: 0 }] : docs()).forEach(function (src) {
      [].forEach.call(src.d.querySelectorAll(sc ? SEL + ',[role^=menuitem],[role=option]' : SEL), function (el) {
        if (el.matches('iframe')) return;
        var r = usable(el);
        if (!r) return;
        var b = { el: el, f: src.f, l: r.left + src.x, t: r.top + src.y, w: r.width, h: r.height };
        if (b.l + b.w < -4000 || b.l > innerWidth + 4000) return;
        out.push(b);
      });
    });
    return out;
  }
  function active() {
    var a = document.activeElement;
    if (a && a.tagName === 'IFRAME') { try { a = a.contentDocument.activeElement; } catch (e) { /* bleibt beim Rahmen */ } }
    return a && a.tagName !== 'BODY' && a.tagName !== 'HTML' ? a : null;
  }
  function focus(b) {
    if (b.f) b.f.contentWindow.focus(); else window.focus();
    try { b.el.focus({ preventScroll: true }); } catch (e) { b.el.focus(); }
    var target = b.f || b.el, r = target.getBoundingClientRect();
    var top = 90, bottom = innerHeight - 40;
    if (r.top < top || r.bottom > bottom) target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: smooth() });
    else if (r.left < 20 || r.right > innerWidth - 20) target.scrollIntoView({ block: 'nearest', inline: 'center', behavior: smooth() });
  }
  function first(list) {
    if (!scope()) {                                     // Filmseite: Abspielen-Knopf
      var play = list.filter(function (b) { return b.el.matches('#itemDetailPage .btnPlay, #itemDetailPage .btnResume'); });
      if (play.length) return play[0];
    }
    if (!scope()) {                                     // auf einer Seite zuerst ein Filmbild markieren
      var cards = list.filter(function (b) { return b.t > 50 && b.t < innerHeight - 80 && b.l >= 0 && b.l < innerWidth && b.el.closest('.card') && b.w > 60; });
      if (cards.length) return cards.sort(function (a, b) { return a.t - b.t || a.l - b.l; })[0];
    }
    var page = document.querySelector('.page:not(.hide)');
    var vis = list.filter(function (b) { return b.t >= 0 && b.t < innerHeight && b.l >= 0 && b.l < innerWidth; });
    var pref = vis.filter(function (b) { return !scope() && page && page.contains(b.el); });
    var l = pref.length ? pref : vis.length ? vis : list;
    l.sort(function (a, b) { return a.t - b.t || a.l - b.l; });
    return l[0];
  }
  function move(dir) {
    var list = candidates();
    if (!list.length) return false;
    var a = active(), cur = null;
    for (var i = 0; i < list.length; i++) if (list[i].el === a) { cur = list[i]; break; }
    if (!cur) { focus(first(list)); return true; }
    var horiz = dir === 'left' || dir === 'right', sign = dir === 'left' || dir === 'up' ? -1 : 1;
    var cx = cur.l + cur.w / 2, cy = cur.t + cur.h / 2, best = null, bs = Infinity;
    list.forEach(function (b) {
      if (b === cur || b.el.contains(cur.el) || cur.el.contains(b.el)) return;
      if (dir !== 'left' && b.el.classList.contains('bmcTvBtn')) return;                     // ⚙ nur mit „links“ erreichbar
      if (!horiz && b.el.closest('.alphaPicker') && !cur.el.closest('.alphaPicker')) return;   // Buchstabenleiste nur mit links/rechts
      var bx = b.l + b.w / 2, by = b.t + b.h / 2;
      var main = (horiz ? bx - cx : by - cy) * sign;
      if (main < 4) return;
      var gap = horiz ? Math.max(0, b.t - (cur.t + cur.h), cur.t - (b.t + b.h)) : Math.max(0, b.l - (cur.l + cur.w), cur.l - (b.l + b.w));
      var edge = Math.max(0, horiz ? (sign > 0 ? b.l - (cur.l + cur.w) : cur.l - (b.l + b.w)) : (sign > 0 ? b.t - (cur.t + cur.h) : cur.t - (b.t + b.h)));
      if (horiz && gap > 0) return;                     // links/rechts bleibt in der Zeile
      var side = Math.abs(horiz ? by - cy : bx - cx);
      var score = edge + gap * 4 + side * 0.25 + main * 0.05;
      if (score < bs) { bs = score; best = b; }
    });
    if (best) { focus(best); return true; }
    if (!horiz) { window.scrollBy({ top: sign * innerHeight * 0.5, behavior: smooth() }); }
    return true;
  }
  var DIRS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  function onKey(e) {
    var dir = DIRS[e.key], a = active();
    if (e.key === 'ContextMenu') { e.preventDefault(); e.stopImmediatePropagation(); menu(); return; }
    if (e.key === 'Escape' && document.getElementById('bmcTvMenu')) { e.preventDefault(); e.stopImmediatePropagation(); closeMenu(); return; }
    var video = document.querySelector('.videoPlayerContainer');
    if (video && !document.querySelector('.dialog.opened')) return;   // Web-Player: seine eigenen Tasten
    if (!dir) {
      if (e.key === 'Enter' && a && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); a.click(); }
      return;
    }
    if (a) {
      var horiz = dir === 'left' || dir === 'right';
      if (a.tagName === 'INPUT' && a.type === 'range' && horiz) return;
      if (horiz && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /^(text|password|search|email|url|number|tel)$/.test(a.type)))) {
        var p = a.selectionStart, len = (a.value || '').length;
        if (p != null && !(dir === 'left' && p === 0) && !(dir === 'right' && p === len)) return;
      }
    }
    if (move(dir)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }
  function hook(d) {
    if (d.__bmcKeys) return;
    d.__bmcKeys = true;
    d.defaultView.addEventListener('keydown', onKey, true);
    if (d !== document) d.addEventListener('click', function (e) { if (window.bmcBandPlay) window.bmcBandPlay(e); }, true);   // Laufband
  }
  hook(document);
  var seek = null, page = '', old = null;
  setInterval(function () {                             // neue Seite (die Oberfläche meldet das nicht immer): erstes Element markieren
    if (location.hash === page) { old = active(); return; }
    page = location.hash;
    var tries = 0;
    clearInterval(seek);
    seek = setInterval(function () {
      var a = active();
      if (++tries > 14 || (a && a !== old && usable(a))) { clearInterval(seek); return; }
      var detail = /#\/details/i.test(location.hash);
      var l = candidates().filter(function (b) { return b.el.closest(detail ? '#itemDetailPage .mainDetailButtons' : '.card') && b.el !== old; });
      var f = l.length && tries > 1 && first(l);
      if (f) { clearInterval(seek); focus(f); }
    }, 700);
  }, 300);

  /* ---------- TV-Einstellungen (Menütaste der Fernbedienung oder ⚙ unten links) ---------- */
  function closeMenu() { var m = document.getElementById('bmcTvMenu'); if (m) m.remove(); }
  /* Ersteinrichtung: nach dem Login einmal Auflösung erkennen und zur Auswahl anzeigen (Standard Full HD) */
  function setup() {
    closeMenu();
    var nat = native(), m = document.createElement('div'); m.id = 'bmcTvMenu'; var box = document.createElement('div'); m.appendChild(box);
    box.innerHTML = '<h2>📺 Auflösung einrichten</h2><div style="opacity:.8">Erkannt: ' + nat + ' Pixel Breite' + (nat >= 3000 ? ' (4K)' : nat >= 1900 ? ' (Full HD)' : '') + '</div>';
    var cur = get('bmcTvSize') || 'klein', first = null;
    [['klein', 'Full HD (1920) – empfohlen'], ['uhd', '4K (3840) – alles halb so groß'], ['mittel', 'Mittel (1600) – etwas größer'], ['gross', 'Groß (1280) – sehr groß']].forEach(function (o) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = (o[0] === cur ? '✔ ' : '') + o[1];
      b.onclick = function () { set('bmcTvSize', o[0]); set('bmcTvSetup', '1'); location.reload(); };
      box.appendChild(b); if (!first || o[0] === cur) first = b;
    });
    document.body.appendChild(m); setTimeout(function () { first && first.focus(); }, 50);
  }
  setInterval(function () {                              // einmalig nach dem Einloggen
    if (get('bmcTvSetup') === '1' || document.getElementById('bmcTvMenu')) return;
    try { if (window.ApiClient && ApiClient.getCurrentUserId() && !/login|selectserver|startup/i.test(location.hash)) setup(); } catch (e) {}
  }, 1500);

  function menu() {
    if (document.getElementById('bmcTvMenu')) return closeMenu();
    var m = document.createElement('div'); m.id = 'bmcTvMenu'; var box = document.createElement('div'); m.appendChild(box);
    box.innerHTML = '<h2>📺 Fernseher-Einstellungen</h2>';
    function row(text, fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = fn; box.appendChild(b); return b; }
    var size = get('bmcTvSize') || 'klein', names = { klein: 'Full HD (1920)', uhd: '4K (3840)', mittel: 'Mittel (1600)', gross: 'Groß (1280)' };
    row('🔍 Anzeigegröße: ' + names[size], function () { closeMenu(); setup(); return; location.reload(); });
    var pn = { auto: 'Automatisch' + (window.bmcTvFps ? ' (' + window.bmcTvFps + ' Bilder/s, ' + (root.classList.contains('bmc-tv-lite') ? 'schlank' : 'alle Effekte') + ')' : ''), fast: 'Schnell (ohne Effekte)', nice: 'Schön (alle Effekte)' };
    row('⚡ Leistung: ' + pn[perfMode], function () { var o = ['auto', 'fast', 'nice']; set('bmcTvPerf', o[(o.indexOf(perfMode) + 1) % 3]); location.reload(); });
    var band = get('bmcTvBand') !== '0';
    row('🎞️ Laufband auf der Startseite: ' + (band ? 'an' : 'aus'), function () { set('bmcTvBand', band ? '0' : '1'); location.reload(); });
    if (app && app.play) {
      var own = get('bmcTvPlayer') !== '0';
      row('▶ Player: ' + (own ? 'Geräte-Player (Videochip)' : 'Web-Player (mit Check, sonst Geräte-Player)'), function () { set('bmcTvPlayer', own ? '0' : '1'); closeMenu(); menu(); });
    }
    row('✖ Schließen', closeMenu);
    document.body.appendChild(m);
    box.querySelector('button').focus();
  }
  /* Menü- und Zurück-Taste der Fernbedienung (die App ruft das auf) */
  window.bmcTvMenu = menu;
  window.bmcTvBack = function () {                      // 'done' = erledigt, 'exit' = App beenden anbieten, 'back' = Seite zurück
    if (document.getElementById('bmcTvMenu')) { closeMenu(); return 'done'; }
    var s = scope();
    if (s && /Mui(Popover|Dialog)-root/.test(s.className)) { var bd = s.querySelector('.MuiBackdrop-root'); if (bd) { bd.click(); return 'done'; } }
    if (s && s.classList.contains('bmc-lg')) { var ov = s.querySelector('#lgOv.lg-on'); if (ov) { ov.classList.remove('lg-on'); return 'done'; } return 'exit'; }
    if (!s && /^(#\/(home(\.html)?)?(\?[^/]*)?)?$/i.test(location.hash)) return 'exit';
    return 'back';
  };
  setInterval(function () {
    docs();                                             // auch das Laufband (eigener Rahmen) anschließen
    viewport();
    if (!document.body) return;
    var b = document.querySelector('.bmcTvBtn'), video = document.querySelector('.videoPlayerContainer');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'bmcTvBtn'; b.title = 'Fernseher-Einstellungen'; b.textContent = '⚙'; b.onclick = menu; document.body.appendChild(b); }
    b.hidden = !!video;
  }, 1000);

  /* ---------- Geräte-Player der App: Film unverändert (Direct Stream) an den Videochip übergeben ---------- */
  if (!app || !app.play) return;
  var passing = false, starting = false, last = null;
  function api() { return window.ApiClient; }
  function server() { return String(api().serverAddress()).replace(/\/+$/, ''); }
  /* System-Check: kann der Web-Player (Browser der App) die Datei direkt abspielen? */
  function webCan(ms) {
    var v = document.createElement('video'), st = (ms && ms.MediaStreams) || [];
    var vid = st.filter(function (s) { return s.Type === 'Video'; })[0], aud = st.filter(function (s) { return s.Type === 'Audio'; })[0];
    var vc = vid && String(vid.Codec || '').toLowerCase(), ac = aud && String(aud.Codec || '').toLowerCase();
    var VT = { h264: 'avc1.640028', avc: 'avc1.640028', hevc: 'hvc1.1.6.L120.90', h265: 'hvc1.1.6.L120.90', vp9: 'vp09.00.40.08', av1: 'av01.0.08M.08' };
    var AT = { aac: 'mp4a.40.2', mp3: 'mp4a.69', ac3: 'ac-3', eac3: 'ec-3', opus: 'opus', flac: 'flac' };
    if (!vc || !ac) {                                   // Technikdaten noch nicht gelesen -> am Dateinamen erkennen
      var n = String((ms && (ms.Path || ms.Name)) || '').toLowerCase();
      if (!vc && /x265|h\.?265|hevc/.test(n)) vc = 'hevc';
      if (!ac && /\bdts|truehd|atmos/.test(n)) ac = 'dts';
      if (!ac && /e-?ac-?3|ddp|dd\+/.test(n)) ac = 'eac3';
      if (!ac && /\bac-?3\b|\bdd5/.test(n)) ac = 'ac3';
    }
    if (vc && !(VT[vc] && v.canPlayType('video/mp4; codecs="' + VT[vc] + '"'))) return false;
    if (ac && !(AT[ac] && v.canPlayType('audio/mp4; codecs="' + AT[ac] + '"'))) return false;   // DTS, TrueHD … kann der Browser nie
    return true;
  }
  function playNative(id, resume, sourceId, fallback, check) {
    starting = true;
    api().getItem(api().getCurrentUserId(), id).then(function (item) {
      var list = (item && item.MediaSources) || [];
      if (!item || item.MediaType !== 'Video' || !list.length) { starting = false; fallback(); return; }
      var ms = list.filter(function (m) { return m.Id === sourceId; })[0] || list[0];
      if (check && webCan(ms)) { starting = false; fallback(); return; }   // Web-Player gewählt und Datei passt -> Web-Player
      var key = '&api_key=' + encodeURIComponent(api().accessToken());
      var url = server() + '/Videos/' + item.Id + '/stream?static=true&MediaSourceId=' + encodeURIComponent(ms.Id) + key;
      var subs = (ms.MediaStreams || []).filter(function (s) { return s.Type === 'Subtitle' && s.IsExternal; }).map(function (s) {
        var ext = /ass|ssa/i.test(s.Codec || '') ? 'ass' : /pgs|sup/i.test(s.Codec || '') ? 'sup' : 'srt';
        return server() + '/Videos/' + item.Id + '/' + ms.Id + '/Subtitles/' + s.Index + '/Stream.' + ext + '?x=1' + key;
      });
      var pos = resume ? ((item.UserData && item.UserData.PlaybackPositionTicks) || 0) / 1e7 : 0;
      last = { id: item.Id, ms: ms.Id, ticks: item.RunTimeTicks || ms.RunTimeTicks || 0 };
      starting = false;
      app.play(url, item.Id, pos, JSON.stringify(subs));
    }).catch(function () { starting = false; fallback(); });
  }
  document.addEventListener('click', function (e) {
    if (passing || !api() || !api().accessToken || !api().accessToken()) return;
    var web = get('bmcTvPlayer') === '0';               // Web-Player gewählt: nur nehmen, wenn das Gerät die Datei kann
    var t = e.target.closest && e.target.closest('.btnPlay,.btnResume,.btnReplay,[data-action="play"],[data-action="resume"]');
    if (!t) return;
    var id = null, resume = false, source = null, page = t.closest('#itemDetailPage');
    if (page && (t.matches('.btnPlay,.btnResume,.btnReplay') || t.closest('.mainDetailButtons'))) {
      var m = /[?&]id=([0-9a-f-]{32,36})/i.exec(location.hash);
      id = m && m[1];
      resume = !t.matches('.btnReplay');
      var sel = page.querySelector('.selectSource'); source = sel && sel.value;
    } else {
      var card = t.closest('[data-id]');
      if (card && /^(Movie|Episode|Video|MusicVideo)$/.test(card.getAttribute('data-type') || '')) { id = card.getAttribute('data-id'); resume = true; }
    }
    if (!id) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (starting) return;
    playNative(id, resume, source, function () { passing = true; t.click(); passing = false; }, web);
  }, true);
  var bandPass = false;
  window.bmcBandPlay = function (e) {                   // „Abspielen“ im Laufband der Startseite
    if (passing || bandPass) return;
    var t = e.target.closest && e.target.closest('.btn-play');
    var info = t && t.parentNode.querySelector('.btn-info');
    var m = info && /[?&]id=([0-9a-f-]{32,36})/i.exec(info.getAttribute('href') || '');
    if (!m) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (starting) return;
    // Bei Folgen zeigt der Info-Link auf die SERIE – dann nicht selbst starten, sondern das Laufband normal klicken lassen:
    // es klickt die Karte der Folge auf der Startseite an, und die fängt der Klick-Wächter oben ab (Geräte-Player).
    playNative(m[1], true, null, function () { bandPass = true; try { t.click(); } finally { bandPass = false; } }, get('bmcTvPlayer') === '0');
  };
  /* Rückkehr aus dem Geräte-Player: Position speichern („Weiterschauen“) und Seite auffrischen */
  window.bmcNativeDone = function (item, ms) {
    if (!api() || !last || String(item).replace(/-/g, '') !== String(last.id).replace(/-/g, '')) return;
    var body = { ItemId: last.id, MediaSourceId: last.ms, PositionTicks: Math.round(ms * 10000), RunTimeTicks: last.ticks };
    fetch(server() + '/Sessions/Playing/Stopped', {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Authorization: 'MediaBrowser Client="Butchies TV", Device="Fernseher", DeviceId="' + api().deviceId() + '", Version="5", Token="' + api().accessToken() + '"' }
    }).then(function () { if (/#\/details/i.test(location.hash)) setTimeout(function () { location.reload(); }, 300); }).catch(function () {});
  };
})();
