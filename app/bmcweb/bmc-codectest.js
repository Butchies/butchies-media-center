/* Butchies Media Center – Codec-Test (Einstellungen → Startseite → „Butchies“ → Codec-Test).
   Prüft auf DIESEM Gerät: H.264/H.265 (+VP9, AV1) mit 8 und 10 Bit, alle Tonformate und den Mix daraus.
   Wird etwas rot, versucht die Regel-KI (feste Regeln, kein Sprachmodell) andere Tonspuren bzw. AAC-Umwandlung durch den Server
   und merkt sich, was geholfen hat. Eigener Code. */
(function () {
  'use strict';
  var BASE = location.pathname.replace(/\/web\/.*$/, '').replace(/\/$/, '');
  function tok() { try { return JSON.parse(localStorage.getItem('jellyfin_credentials')).Servers[0].AccessToken; } catch (e) { return ''; } }
  function dev() { var s = navigator.userAgent, h = 0, i; for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 'd' + (h >>> 0).toString(16); }
  function api(path, body) {
    return fetch(BASE + path + (path.indexOf('?') < 0 ? '?' : '&') + 'device=' + dev(), {
      method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'Authorization': 'MediaBrowser Token="' + tok() + '"' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) { return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) {} if (!r.ok) j._status = r.status; return j; }); });
  }
  function clipUrl(q) { return BASE + '/bmc/codectest/clip?' + q + '&api_key=' + encodeURIComponent(tok()); }

  // ---- Formate: Name, Anzeige, Codec-Zeichenfolge für das Gerät
  var VID = [['h264', 8, 'H.264 · 8 Bit', 'avc1.64001f'], ['h264', 10, 'H.264 · 10 Bit', 'avc1.6e001f'],
    ['hevc', 8, 'H.265 · 8 Bit', 'hvc1.1.6.L93.B0'], ['hevc', 10, 'H.265 · 10 Bit', 'hvc1.2.4.L93.B0'],
    ['vp9', 8, 'VP9 · 8 Bit', 'vp09.00.10.08'], ['vp9', 10, 'VP9 · 10 Bit', 'vp09.02.10.10'],
    ['av1', 8, 'AV1 · 8 Bit', 'av01.0.05M.08'], ['av1', 10, 'AV1 · 10 Bit', 'av01.0.05M.10']];
  var AUD = [['aac', 'AAC', 'audio/mp4; codecs="mp4a.40.2"'], ['mp3', 'MP3', 'audio/mpeg'], ['opus', 'Opus', 'audio/mp4; codecs="opus"'],
    ['vorbis', 'Vorbis', 'audio/ogg; codecs="vorbis"'], ['flac', 'FLAC', 'audio/mp4; codecs="flac"'], ['ac3', 'AC3', 'audio/mp4; codecs="ac-3"'],
    ['eac3', 'E-AC3', 'audio/mp4; codecs="ec-3"'], ['dts', 'DTS', 'audio/mp4; codecs="dtsc"'], ['truehd', 'TrueHD', 'audio/mp4; codecs="mlpa"'],
    ['pcm', 'PCM', 'audio/wav'], ['alac', 'ALAC', 'audio/mp4; codecs="alac"'], ['mp2', 'MP2', 'audio/mpeg']];
  var MIX = ['aac', 'ac3', 'eac3', 'dts'];            // Mix-Clip: mehrere Tonspuren in einer Datei

  function vkey(c, b) { return c + b; }
  function vidBad(c, b) { var x = state.cells[vkey(c, b) + '/aac']; return !!(x && x.s === 'bad'); }   // echter Prüfclip war schon mit AAC rot = das Bild ist schuld
  function capVideo(v) { var t = 'video/mp4; codecs="' + v[3] + '"'; return !!(v[0] === 'vp9' || v[0] === 'av1' ? (document.createElement('video').canPlayType(t) || window.MediaSource && MediaSource.isTypeSupported('video/webm; codecs="' + v[3] + '"')) : document.createElement('video').canPlayType(t)); }
  function capAudio(a) { var el = document.createElement('video'); return !!(el.canPlayType(a[2]) || (window.MediaSource && MediaSource.isTypeSupported(a[2]))); }

  // ---- echtes Abspielen eines Clips (stumm, ohne Bildschirm)
  function play(url, ms) {
    return new Promise(function (res) {
      var v = document.createElement('video'), done = false, t0 = Date.now(), iv, to;
      v.muted = true; v.preload = 'auto'; v.playsInline = true; v.setAttribute('playsinline', ''); v.style.cssText = 'position:fixed;left:-9999px;top:0;width:160px;height:90px';
      document.body.appendChild(v);
      function fin(r) { if (done) return; done = true; clearInterval(iv); clearTimeout(to); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} v.remove(); r.ms = Date.now() - t0; res(r); }
      v.onerror = function () { fin({ ok: false, err: 'Fehler ' + (v.error ? v.error.code : '?') }); };
      to = setTimeout(function () { fin({ ok: false, err: 'Zeit abgelaufen' }); }, ms || 9000);
      iv = setInterval(function () {
        if (v.readyState >= 2 && v.currentTime > 0.5) {
          var bytes = v.webkitAudioDecodedByteCount, has = v.mozHasAudio !== undefined ? v.mozHasAudio : (v.audioTracks ? v.audioTracks.length > 0 : undefined);
          var audioOk = !(bytes === 0 || has === false);
          fin({ ok: !!v.videoWidth && audioOk, videoOk: !!v.videoWidth, audioOk: audioOk, err: !v.videoWidth ? 'kein Bild' : (audioOk ? '' : 'kein Ton') });
        }
      }, 120);
      v.src = url; var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
  }

  // ---- Benutzeroberfläche
  var css = '.bmc-ct table{border-collapse:collapse;width:100%;font-size:.82em;margin:.6em 0}.bmc-ct th,.bmc-ct td{padding:.3em .35em;text-align:center;border:1px solid rgba(255,255,255,.12)}' +
    '.bmc-ct th.l,.bmc-ct td.l{text-align:left;white-space:nowrap}.bmc-ct .ok{background:#0d6b36;color:#fff}.bmc-ct .bad{background:#a3162a;color:#fff}.bmc-ct .fix{background:#a86d00;color:#fff}' +
    '.bmc-ct .skip{background:rgba(255,255,255,.08);color:#aaa}.bmc-ct .run{background:#1f5f99;color:#fff}.bmc-ct .cap{font-size:.75em;opacity:.85}' +
    '.bmc-ct .row{display:flex;flex-wrap:wrap;gap:.6em;margin:.7em 0}.bmc-ct button{padding:.7em 1.1em;border-radius:8px;border:1px solid #4a6a80;background:#12354a;color:#fff;font-weight:600;font-size:1em;cursor:pointer}' +
    '.bmc-ct button:disabled{opacity:.45;cursor:default}.bmc-ct .log{max-height:15em;overflow:auto;font:12px/1.5 monospace;background:#0a141c;border-radius:8px;padding:.6em;white-space:pre-wrap}' +
    '.bmc-ct .box{overflow-x:auto}.bmc-ct .bar{height:8px;border-radius:4px;background:rgba(255,255,255,.12);margin:.5em 0}.bmc-ct .bar i{display:block;height:100%;width:0;background:#38bdf8;border-radius:4px;transition:width .2s}';
  var state = null;

  function build(host) {
    if (document.getElementById('bmcCodec')) return;
    if (!document.getElementById('bmcCodecCss')) { var st = document.createElement('style'); st.id = 'bmcCodecCss'; st.textContent = css; document.head.appendChild(st); }
    var box = document.createElement('div'); box.id = 'bmcCodec'; box.className = 'bmc-card bmc-ct';
    box.innerHTML = '<h3>Codec-Test</h3><p class="bmc-hint">Prüft auf diesem Gerät: H.264 / H.265 (und VP9, AV1) mit 8 und 10 Bit, alle Tonformate und den Mix. ' +
      'Wird ein Feld rot, versucht die Regel-KI eine andere Tonspur bzw. die Umwandlung des Tons in AAC durch den Server und merkt sich, was geholfen hat. ' +
      'Das ist eine feste Regel-Logik, kein Sprachmodell. Der Test läuft stumm.</p>' +
      '<div class="row"><button id="ctHw">0 · Gerät &amp; Hardware auslesen</button><button id="ctFast">1 · Schnelltest (Gerät fragen)</button><button id="ctClips">2 · Prüfclips abspielen</button><button id="ctMix">3 · Mix aus allen Formaten</button>' +
      '<button id="ctLib">4 · Meine Filme</button><button id="ctMore">5 · Bild, Surround, HDR, Untertitel, Bilder</button><button id="ctAll">Alles</button><button id="ctStop" disabled>Stopp</button></div>' +
      '<div class="bar"><i id="ctBar"></i></div><div class="bmc-msg" id="ctMsg" role="status"></div><div id="ctEval"></div><div class="box" id="ctGrid"></div><div class="box" id="ctHwOut"></div>' +
      '<h3>Regeln, die die KI für dieses Gerät gelernt hat</h3><div id="ctRules" class="bmc-hint">Noch keine.</div><h3>Ablauf</h3><div class="log" id="ctLog"></div>';
    host.appendChild(box);
    state = { hwInfo: null, stop: false, busy: false, cap: {}, cells: {}, rules: [], plan: null, lib: [], log: [] };
    box.querySelector('#ctHw').onclick = function () { run(['hw']); };
    box.querySelector('#ctFast').onclick = function () { run(['hw', 'fast']); };
    box.querySelector('#ctClips').onclick = function () { run(['hw', 'fast', 'clips']); };
    box.querySelector('#ctMix').onclick = function () { run(['hw', 'fast', 'clips', 'mix']); };
    box.querySelector('#ctLib').onclick = function () { run(['hw', 'fast', 'clips', 'lib']); };
    box.querySelector('#ctMore').onclick = function () { run(['hw', 'fast', 'more']); };
    box.querySelector('#ctAll').onclick = function () { run(['hw', 'fast', 'clips', 'mix', 'lib', 'more']); };
    box.querySelector('#ctStop').onclick = function () { state.stop = true; };
    api('/bmc/codectest/report').then(function (r) { if (r && r.rules) { state.rules = r.rules; drawRules(); } }).catch(function () {});
    draw();
  }
  function $(id) { return document.getElementById(id); }
  function log(t) { var l = $('ctLog'); if (!l) return; state.log.push(t); l.textContent = state.log.slice(-200).join('\n'); l.scrollTop = l.scrollHeight; }
  function msg(t, k) { var m = $('ctMsg'); if (m) { m.textContent = t; m.className = 'bmc-msg ' + (k || ''); } }
  function bar(f) { var b = $('ctBar'); if (b) b.style.width = Math.round(f * 100) + '%'; }
  function cls(c) { return c ? c.s : 'skip'; }
  function draw() {
    var g = $('ctGrid'); if (!g) return;
    var h = '<table><tr><th class="l">Video ↓ / Ton →</th>' + AUD.map(function (a) {
      var c = state.cap['a' + a[0]]; return '<th>' + a[1] + '<div class="cap">' + (c === undefined ? '' : c ? 'Gerät: ja' : 'Gerät: nein') + '</div></th>';
    }).join('') + '</tr>';
    VID.forEach(function (v) {
      var c = state.cap['v' + vkey(v[0], v[1])];
      h += '<tr><td class="l">' + v[2] + '<div class="cap">' + (c === undefined ? '' : c ? 'Gerät: ja' : 'Gerät: nein') + '</div></td>';
      AUD.forEach(function (a) { var cell = state.cells[vkey(v[0], v[1]) + '/' + a[0]]; h += '<td class="' + cls(cell) + '" title="' + (cell ? (cell.t || '') : '') + '">' + (cell ? cell.m : '·') + '</td>'; });
      h += '</tr>';
    });
    h += '</table><div class="cap">✓ läuft · ✗ rot (geht nicht) · KI = durch die KI gerettet (Ton gewechselt/AAC) · – nicht testbar (Encoder fehlt) · · noch nicht getestet</div>';
    if (state.mixRes && state.mixRes.length) h += '<table><tr><th class="l">Mix (mehrere Tonspuren in einer Datei)</th><th>Ergebnis</th></tr>' + state.mixRes.map(function (r) { return '<tr><td class="l">' + r.n + '</td><td class="' + r.s + '">' + r.m + '</td></tr>'; }).join('') + '</table>';
    if (state.libRes && state.libRes.length) h += '<table><tr><th class="l">Meine Filme (je Kombination ein Film)</th><th>Ergebnis</th></tr>' + state.libRes.map(function (r) { return '<tr><td class="l">' + r.n + '</td><td class="' + r.s + '" title="' + (r.t || '') + '">' + r.m + '</td></tr>'; }).join('') + '</table>';
    GROUPS.forEach(function (gr) {
      var rows = state.extra && state.extra[gr[0]]; if (!rows || !rows.length) return;
      h += '<table><tr><th class="l">' + gr[1] + '</th><th>Ergebnis</th></tr>' + rows.map(function (r) { return '<tr><td class="l">' + r.n + '</td><td class="' + r.s + '" title="' + (r.t || '').replace(/"/g, '') + '">' + r.m + '</td></tr>'; }).join('') + '</table>';
    });
    g.innerHTML = h;
  }
  function drawRules() { var r = $('ctRules'); if (!r) return; r.innerHTML = state.rules.length ? state.rules.map(function (x) { return '• ' + x.text; }).join('<br>') : 'Noch keine.'; }
  function learn(key, text) { for (var i = 0; i < state.rules.length; i++) if (state.rules[i].key === key) { state.rules[i].text = text; drawRules(); return; } state.rules.push({ key: key, text: text }); drawRules(); }
  function setCell(v, a, s, m, t) { state.cells[vkey(v[0], v[1]) + '/' + a[0]] = { s: s, m: m, t: t || '' }; draw(); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // ---- Phasen
  function fast() {
    log('Schnelltest: frage das Gerät, welche Formate es kennt …');
    VID.forEach(function (v) { state.cap['v' + vkey(v[0], v[1])] = capVideo(v); });
    AUD.forEach(function (a) { state.cap['a' + a[0]] = capAudio(a); });
    draw();
    var vo = VID.filter(function (v) { return state.cap['v' + vkey(v[0], v[1])]; }).map(function (v) { return v[2]; }), ao = AUD.filter(function (a) { return state.cap['a' + a[0]]; }).map(function (a) { return a[1]; });
    log('Video laut Gerät: ' + (vo.join(', ') || 'keins') + '\nTon laut Gerät: ' + (ao.join(', ') || 'keiner'));
    return Promise.resolve();
  }
  function encOk(kind, name) { var e = state.plan && state.plan.encoders; return !!(e && e[kind] && e[kind][name]); }

  // ---- Prüfpaket (fertige Dateien aus dem Media Center; läuft ohne ffmpeg auf dem NAS)
  function packUrl(f) { return BASE + '/bmc/codectest/pack/' + encodeURIComponent(f) + '?api_key=' + encodeURIComponent(tok()); }
  function pk(group, id) { var m = state.manifest; return m && m.idx[group + '|' + id] || null; }
  function loadManifest() {
    return fetch(packUrl('manifest.json')).then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
      if (!m || !m.items) { state.manifest = null; return; }
      m.idx = {}; m.items.forEach(function (i) { m.idx[i.group + '|' + i.id] = i; }); state.manifest = m;
      log('Prüfpaket geladen: ' + m.items.length + ' fertige Prüfdateien (kein ffmpeg nötig).');
    }, function () { state.manifest = null; });
  }
  // Datei-/Clip-Adresse: erst aus dem Paket, sonst vom Server erzeugt (braucht ffmpeg)
  function clipSrc(v, a, fix) {
    if (state.manifest) { var it = pk('av', v[0] + v[1] + '/' + (fix ? 'aac' : a[0])); return it ? packUrl(it.file) : null; }
    return clipUrl('v=' + v[0] + '&b=' + v[1] + '&a=' + a[0] + (fix ? '&track=0' : ''));
  }

  // Ein Prüfclip mit der KI-Hilfe: rot → Ton als AAC (Paket: fertige AAC-Variante, sonst vom Server umgewandelt) und neu testen
  function testClip(v, a) {
    return play(clipSrc(v, a, false), 10000).then(function (r) {
      if (r.ok) return { s: 'ok', m: '✓', t: 'läuft (' + r.ms + ' ms)' };
      if (!r.videoOk && r.err === 'kein Bild' || /Fehler 4/.test(r.err) && !state.cap['v' + vkey(v[0], v[1])]) {
        return { s: 'bad', m: '✗', t: 'Video-Format wird vom Gerät nicht dargestellt (' + r.err + ')' };
      }
      log('  KI: ' + v[2] + ' + ' + a[1] + ' rot (' + r.err + ') → versuche AAC-Ton');
      var fx = clipSrc(v, a, true); if (!fx) return { s: 'bad', m: '✗', t: 'keine AAC-Variante zum Testen' };
      return play(fx, 10000).then(function (r2) {
        if (r2.ok) { learn('aud-' + a[0], a[1] + '-Ton läuft hier nicht → Ton in AAC umwandeln lassen (AAC-Variante getestet: ok).'); return { s: 'fix', m: 'KI', t: 'Ton ' + a[1] + ' geht nicht, mit AAC-Ton läuft es' + (state.manifest ? ' (Umwandlung am Server wird bei „Meine Filme“ echt geprüft)' : '') }; }
        return { s: 'bad', m: '✗', t: 'auch mit AAC-Ton rot (' + r2.err + ')' };
      });
    });
  }

  function clips(full) {
    var pl = state.plan; if (!pl) return Promise.resolve();
    if (!state.manifest && !pl.ffmpeg) { log('Prüfdateien fehlen und der Server hat kein ffmpeg – „Meine Filme“ geht trotzdem.'); return Promise.resolve(); }
    var jobs = [], aac = AUD[0], h264 = VID[0];
    VID.forEach(function (v) { jobs.push([v, aac]); });
    AUD.forEach(function (a) { if (a !== aac) jobs.push([h264, a]); });
    if (full) VID.forEach(function (v) { AUD.forEach(function (a) { if (!(v === h264 || a === aac)) jobs.push([v, a]); }); });
    var i = 0;
    function next() {
      if (state.stop || i >= jobs.length) return Promise.resolve();
      var j = jobs[i++], v = j[0], a = j[1]; bar(i / jobs.length);
      if (!state.manifest && (!encOk('video', v[0]) || !encOk('audio', a[0]))) { setCell(v, a, 'skip', '–', 'Der Server kann diesen Clip nicht erzeugen (Encoder fehlt)'); return next(); }
      if (state.manifest && !clipSrc(v, a, false)) { setCell(v, a, 'skip', '–', 'Datei fehlt im Prüfpaket'); return next(); }
      setCell(v, a, 'run', '…');
      return testClip(v, a).then(function (res) { setCell(v, a, res.s, res.m, res.t); log((res.s === 'ok' ? '✓ ' : res.s === 'fix' ? 'KI ' : '✗ ') + v[2] + ' + ' + a[1] + (res.t ? ' – ' + res.t : '')); return next(); });
    }
    log('Prüfclips: ' + jobs.length + ' Stück …');
    return next();
  }

  // Mix: eine Datei mit mehreren Tonspuren → erst die Standard-Spur; rot → KI wechselt auf die nächste brauchbare Spur
  function mix() {
    var pl = state.plan; if (!pl) return Promise.resolve();
    if (!state.manifest && !pl.ffmpeg) { log('Mix-Clips brauchen das Prüfpaket oder ffmpeg auf dem Server – übersprungen.'); return Promise.resolve(); }
    state.mixRes = []; var list = [];
    if (state.manifest) {
      state.manifest.items.filter(function (x) { return x.group === 'mix'; }).forEach(function (x) { list.push({ v: VID.filter(function (q) { return q[0] === x.v && q[1] === x.bits; })[0], c: x.tracks, it: x }); });
    } else {
      var vs = [VID[0], VID[2]].concat(VID.filter(function (q) { return q[1] === 10 && (q[0] === 'h264' || q[0] === 'hevc'); }));
      var combos = [['dts', 'ac3', 'aac'], ['truehd', 'eac3', 'aac'], ['dts', 'eac3', 'flac', 'aac'], ['ac3', 'opus', 'mp3']];
      vs.forEach(function (v) { combos.forEach(function (c) { list.push({ v: v, c: c }); }); });
    }
    var i = 0;
    function next() {
      if (state.stop || i >= list.length) return Promise.resolve();
      var e = list[i++], v = e.v, c = e.c; bar(i / list.length);
      var name = v[2] + ' + ' + c.map(function (x) { return x.toUpperCase(); }).join(' / ');
      var q = 'v=' + v[0] + '&b=' + v[1] + '&mix=' + c.join(','), main = e.it ? packUrl(e.it.file) : clipUrl(q);
      if (!state.manifest && (!encOk('video', v[0]) || c.some(function (x) { return !encOk('audio', x); }))) { state.mixRes.push({ n: name, s: 'skip', m: '– nicht erzeugbar' }); draw(); return next(); }
      return play(main, 12000).then(function (r) {
        if (r.ok) { state.mixRes.push({ n: name, s: 'ok', m: '✓ Standard-Tonspur läuft' }); log('✓ Mix ' + name); draw(); return next(); }
        if (!r.videoOk && (state.cap['v' + vkey(v[0], v[1])] === false || vidBad(v[0], v[1]))) {
          state.mixRes.push({ n: name, s: 'bad', m: '✗ Video ' + v[2] + ' geht nicht (Tonspur-Wechsel hilft nicht)' }); log('✗ Mix ' + name + ' – Video-Format nicht unterstützt'); draw(); return next();
        }
        log('Mix ' + name + ' rot (' + r.err + ') → KI prüft die anderen Tonspuren');
        var order = c.map(function (x, k) { return { k: k, x: x, known: !!state.cap['a' + x] }; }).sort(function (p, q2) { return (q2.known - p.known) || (p.k - q2.k); });
        var t = 0;
        function tryTrack() {
          if (t >= order.length || state.stop) { state.mixRes.push({ n: name, s: 'bad', m: '✗ keine Tonspur rettet es' }); log('  ✗ keine Spur geholfen'); draw(); return next(); }
          var o = order[t++], fx = state.manifest ? pk('mixfix', e.it.id + '/' + o.k) : null, url = state.manifest ? (fx ? packUrl(fx.file) : null) : clipUrl(q + '&track=' + o.k);
          if (!url) return tryTrack();
          return play(url, 12000).then(function (r2) {
            if (r2.ok) {
              state.mixRes.push({ n: name, s: 'fix', m: 'KI: Spur ' + (o.k + 1) + ' (' + o.x.toUpperCase() + '→AAC) gewählt' });
              learn('mix-' + c[0], 'Wenn der erste Ton ' + c[0].toUpperCase() + ' ist und rot wird → andere Spur wählen bzw. in AAC umwandeln (Spur ' + (o.k + 1) + ' getestet: ok).');
              log('  KI: Spur ' + (o.k + 1) + ' (' + o.x + ') → läuft'); draw(); return next();
            }
            return tryTrack();
          });
        }
        return tryTrack();
      });
    }
    log('Mix: ' + list.length + ' Dateien mit mehreren Tonspuren …');
    return next();
  }

  // ---- Weitere Prüfungen aus dem Paket: Ton-Formate pur, Surround, Auflösung bis 4K, Bildrate, HDR, Farbformate, Untertitel, Standbilder
  var GROUPS = [['audio', 'Ton pur: Formate, Surround 5.1 / 7.1, hohe Abtastraten'], ['res', 'Auflösung (bis 4K)'], ['fps', 'Bildrate'], ['hdr', 'HDR'], ['chroma', 'Farbformate (4:2:2 / 4:4:4)'],
    ['subvid', 'Filme mit eingebauten Untertiteln'], ['subs', 'Untertitel-Dateien'], ['image', 'Standbilder (Cover / Hintergründe)']];
  function playAudio(url) {
    return new Promise(function (res) {
      var a = document.createElement('video'), done = false, t0 = Date.now(), iv, to; a.muted = true; a.preload = 'auto'; a.style.cssText = 'position:fixed;left:-9999px;width:2px;height:2px'; document.body.appendChild(a);
      function fin(r) { if (done) return; done = true; clearInterval(iv); clearTimeout(to); try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {} a.remove(); r.ms = Date.now() - t0; res(r); }
      a.onerror = function () { fin({ ok: false, err: 'Fehler ' + (a.error ? a.error.code : '?') }); };
      to = setTimeout(function () { fin({ ok: false, err: 'Zeit abgelaufen' }); }, 8000);
      iv = setInterval(function () { if (a.readyState >= 2 && a.currentTime > 0.25) { var b = a.webkitAudioDecodedByteCount; fin({ ok: !(b === 0), err: b === 0 ? 'kein Ton' : '' }); } }, 100);
      a.src = url; var p = a.play(); if (p && p.catch) p.catch(function () {});
    });
  }
  function loadImage(url) {
    return new Promise(function (res) { var i = new Image(), to = setTimeout(function () { res({ ok: false, err: 'Zeit abgelaufen' }); }, 6000); i.onload = function () { clearTimeout(to); res({ ok: i.naturalWidth > 0, err: i.naturalWidth > 0 ? '' : 'leer' }); }; i.onerror = function () { clearTimeout(to); res({ ok: false, err: 'nicht lesbar' }); }; i.src = url; });
  }
  function loadVtt(url) {
    return new Promise(function (res) {
      var v = document.createElement('video'), tr = document.createElement('track'), n = 0, iv, to; v.style.cssText = 'position:fixed;left:-9999px;width:2px;height:2px'; tr.kind = 'subtitles'; tr.src = url; tr.default = true; v.appendChild(tr); document.body.appendChild(v);
      function fin(r) { clearInterval(iv); clearTimeout(to); v.remove(); res(r); }
      to = setTimeout(function () { fin({ ok: false, err: 'keine Untertitel gelesen' }); }, 5000);
      iv = setInterval(function () { var t = v.textTracks && v.textTracks[0]; if (t) { t.mode = 'hidden'; if (t.cues && t.cues.length >= 2) fin({ ok: true, err: '' }); } }, 120);
    });
  }
  // Rückfall für die KI: was probiert sie, wenn ein Eintrag rot ist (Gruppe, Rückfall-Eintrag, Satz bei Erfolg)
  function fallbackOf(it) {
    var m = state.manifest;
    if (it.group === 'audio' && it.ch > 2) return { id: pk('audio', it.a + '/2'), say: 'Mehrkanal geht nicht, Stereo geht → Server mischt auf Stereo herunter' };
    if (it.group === 'res' && it.res === '4k') return { id: pk('res', it.v + it.bits + '/1080p') || pk('res', 'h2648/1080p'), say: '4K geht nicht, 1080p geht → Server verkleinert auf 1080p' };
    if (it.group === 'hdr') return { id: pk('res', 'hevc10/720p'), say: 'HDR-Angabe wird nicht dargestellt, 10 Bit ohne HDR geht → Farben vom Server umrechnen (Tone-Mapping)' };
    if (it.group === 'fps' && it.fps > 30) return { id: pk('fps', '30'), say: 'Bildrate über 30 geht nicht, 30 geht → Server senkt die Bildrate' };
    if (it.group === 'chroma') return { id: pk('av', 'h2648/aac'), say: 'Das Farbformat geht nicht, normales 4:2:0 geht → Server wandelt um' };
    return null;
  }
  function testItem(it) {
    var u = packUrl(it.file);
    if (it.kind === 'audio') return playAudio(u);
    if (it.kind === 'image') return loadImage(u);
    if (it.kind === 'text') return it.id === 'vtt' ? loadVtt(u) : fetch(u).then(function (r) { return { ok: r.ok, info: true, err: '' }; }, function () { return { ok: false, err: 'nicht ladbar' }; });
    return play(u, it.group === 'res' && it.res === '4k' ? 14000 : 10000);
  }
  function more() {
    if (!state.manifest) { log('Weitere Prüfungen brauchen das Prüfpaket (nicht gefunden).'); return Promise.resolve(); }
    state.extra = {}; var list = [];
    GROUPS.forEach(function (g) { state.manifest.items.filter(function (x) { return x.group === g[0]; }).forEach(function (x) { list.push(x); }); });
    var i = 0;
    function put(it, s, m, t) { (state.extra[it.group] = state.extra[it.group] || []).push({ n: it.label, s: s, m: m, t: t || '' }); draw(); }
    function next() {
      if (state.stop || i >= list.length) return Promise.resolve();
      var it = list[i++]; bar(i / list.length);
      return testItem(it).then(function (r) {
        if (r.ok && r.info) { put(it, 'skip', 'Datei lesbar (Server wandelt um)', 'Der Browser spielt .srt/.ass nicht selbst; das Media Center wandelt sie in WebVTT um'); return next(); }
        if (r.ok) { put(it, 'ok', '✓'); return next(); }
        var fb = fallbackOf(it);
        if (fb && fb.id) {
          log('  KI: ' + it.label + ' rot (' + r.err + ') → Ausweichen auf ' + fb.id.label);
          return testItem(fb.id).then(function (r2) {
            if (r2.ok) { put(it, 'fix', 'KI: ' + fb.say, 'Erst rot (' + r.err + '), Ausweich-Datei läuft'); learn('x-' + it.group + '-' + it.id, it.label + ' geht hier nicht → ' + fb.say + '.'); }
            else put(it, 'bad', '✗ ' + r.err, 'Auch die Ausweich-Variante ging nicht');
            return next();
          });
        }
        put(it, 'bad', '✗ ' + (r.err || 'rot')); return next();
      });
    }
    log('Weitere Prüfungen: ' + list.length + ' Dateien …');
    return next();
  }

  // Meine Filme: je Kombination ein kleiner Film; echte Spuren, echte Tonspur-Wahl über den Server (static=false&audiostreamindex)
  function lib() {
    var L = state.plan && state.plan.library; if (!L) return Promise.resolve();
    state.libRes = []; var jobs = L.groups.concat(L.mix), i = 0;
    if (!jobs.length) { log('Keine Filme mit Spurinfo gefunden.'); return Promise.resolve(); }
    function src(it, idx) {
      return BASE + '/Videos/' + it.id + '/stream?' + (idx === undefined ? 'static=true' : 'static=false&audiostreamindex=' + idx) + '&api_key=' + encodeURIComponent(tok());
    }
    function next() {
      if (state.stop || i >= jobs.length) return Promise.resolve();
      var it = jobs[i++]; bar(i / jobs.length);
      var desc = it.v.codec.toUpperCase() + ' ' + it.v.bits + ' Bit · ' + it.audio.map(function (a) { return a.codec.toUpperCase() + (a.profile ? ' ' + a.profile : '') + ' ' + a.ch + 'ch ' + a.lang; }).join(' / ');
      var name = it.name + ' – ' + desc;
      return play(src(it), 14000).then(function (r) {
        if (r.ok) { state.libRes.push({ n: name, s: 'ok', m: '✓' }); log('✓ ' + it.name); draw(); return next(); }
        if (!r.videoOk && (!state.cap['v' + vkey(it.v.codec, it.v.bits >= 10 ? 10 : 8)] || vidBad(it.v.codec, it.v.bits >= 10 ? 10 : 8))) { state.libRes.push({ n: name, s: 'bad', m: '✗ Video: ' + it.v.codec.toUpperCase() + ' ' + it.v.bits + ' Bit geht auf diesem Gerät nicht', t: 'Das Bild ist schuld (' + it.v.codec.toUpperCase() + ' ' + it.v.bits + ' Bit): der Server müsste das Bild in H.264 mit 8 Bit umwandeln' }); log('✗ ' + it.name + ' – Video wird nicht unterstützt'); draw(); return next(); }
        log('Film rot: ' + it.name + ' (' + r.err + ') → KI wählt eine andere Tonspur');
        // Regeln: gleiche Sprache wie Standard zuerst, bekannte Formate vor unbekannten, mehr Kanäle zuletzt; am Ende AAC-Umwandlung der Standardspur
        var def = it.audio.filter(function (a) { return a.default; })[0] || it.audio[0];
        var cand = it.audio.slice().sort(function (a, b) {
          var ka = state.cap['a' + a.codec] ? 1 : 0, kb = state.cap['a' + b.codec] ? 1 : 0, la = a.lang === def.lang ? 1 : 0, lb = b.lang === def.lang ? 1 : 0;
          return (lb - la) || (kb - ka) || (a.ch - b.ch);
        }).slice(0, 4), k = 0;
        function tryAudio() {
          if (k >= cand.length || state.stop) { state.libRes.push({ n: name, s: 'bad', m: '✗ keine Tonspur rettet es' }); draw(); return next(); }
          var a = cand[k++];
          return play(src(it, a.index), 15000).then(function (r2) {
            if (r2.ok) {
              state.libRes.push({ n: name, s: 'fix', m: 'KI: Tonspur ' + a.codec.toUpperCase() + ' ' + a.lang + ' (Server-Umwandlung)' });
              learn('lib-' + (def.codec) + '-' + it.v.codec, 'Film mit ' + def.codec.toUpperCase() + '-Ton (' + it.v.codec.toUpperCase() + ' ' + it.v.bits + ' Bit) ist rot → Tonspur ' + a.codec.toUpperCase() + ' (' + a.lang + ') über den Server wählen.');
              log('  KI: Spur ' + a.index + ' (' + a.codec + ' ' + a.lang + ') → läuft'); draw(); return next();
            }
            return tryAudio();
          });
        }
        return tryAudio();
      });
    }
    log('Meine Filme: ' + jobs.length + ' Kombinationen …');
    return next();
  }

  function report() {
    var ok = 0, bad = 0, fix = 0, k;
    for (k in state.cells) { var s = state.cells[k].s; if (s === 'ok') ok++; else if (s === 'bad') bad++; else if (s === 'fix') fix++; }
    (state.mixRes || []).concat(state.libRes || [], [].concat.apply([], Object.keys(state.extra || {}).map(function (k) { return state.extra[k]; }))).forEach(function (r) { if (r.s === 'ok') ok++; else if (r.s === 'bad') bad++; else if (r.s === 'fix') fix++; });
    var rep = { eval: state.evalText || '', hw: state.hwInfo, ua: navigator.userAgent, cap: state.cap, cells: state.cells, mix: state.mixRes || [], lib: state.libRes || [], extra: state.extra || {}, rules: state.rules, counts: { ok: ok, bad: bad, fix: fix } };
    api('/bmc/codectest/report', rep).then(function (r) { if (r && r.copy) msg('Auswertung gespeichert: ' + r.copy, 'ok'); }).catch(function () {});
    try { localStorage.setItem('bmc-codec-rules', JSON.stringify(state.rules)); } catch (e) {}
    return { ok: ok, bad: bad, fix: fix };
  }

  function run(phases) {
    if (state.busy) return;
    state.busy = true; state.stop = false; state.log = []; msg('Test läuft …', ''); bar(0);
    ['ctHw', 'ctFast', 'ctClips', 'ctMix', 'ctLib', 'ctMore', 'ctAll'].forEach(function (id) { $(id).disabled = true; }); $('ctStop').disabled = false;
    api('/bmc/codectest/plan').then(function (p) {
      state.plan = p && p.video ? p : null;
      return loadManifest();
    }).then(function () {
      if (!state.plan) log('Testplan konnte nicht geladen werden (nicht angemeldet?).');
      var chain = Promise.resolve();
      if (phases.indexOf('hw') >= 0) chain = chain.then(hw);
      if (phases.indexOf('fast') >= 0) chain = chain.then(fast);
      if (phases.indexOf('clips') >= 0) chain = chain.then(function () { return clips(phases.indexOf('mix') >= 0); });
      if (phases.indexOf('mix') >= 0) chain = chain.then(mix);
      if (phases.indexOf('lib') >= 0) chain = chain.then(lib);
      if (phases.indexOf('more') >= 0) chain = chain.then(more);
      return chain;
    }).then(function () {
      evaluate(); var r = report(); bar(1);
      msg((state.stop ? 'Gestoppt. ' : 'Fertig. ') + r.ok + ' grün, ' + r.fix + ' durch die KI gerettet, ' + r.bad + ' rot.', r.bad ? 'bad' : 'ok');
    }).catch(function (e) { msg('Fehler im Test: ' + e, 'bad'); log(String(e && e.stack || e)); }).then(function () {
      state.busy = false; ['ctHw', 'ctFast', 'ctClips', 'ctMix', 'ctLib', 'ctMore', 'ctAll'].forEach(function (id) { $(id).disabled = false; }); $('ctStop').disabled = true;
    });
  }


  // ---- Gerät & Hardware (alles, was eine Webseite überhaupt lesen darf)
  var beforeInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) { beforeInstall = e; });
  function safe(fn, dflt) { try { var r = fn(); return r === undefined ? dflt : r; } catch (e) { return dflt; } }
  function mk(ks, robust) {
    if (!navigator.requestMediaKeySystemAccess) return Promise.resolve(null);
    var cfg = [{ initDataTypes: ['cenc'], videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.4d401f"', robustness: robust || '' }], audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"', robustness: robust ? (robust === 'HW_SECURE_ALL' ? 'HW_SECURE_ALL' : robust) : '' }] }];
    return navigator.requestMediaKeySystemAccess(ks, cfg).then(function (a) { return a; }, function () { return null; });
  }
  function drm() {
    var out = {};
    return Promise.all([mk('com.widevine.alpha', 'SW_SECURE_CRYPTO'), mk('com.widevine.alpha', 'HW_SECURE_ALL'), mk('com.microsoft.playready', ''), mk('com.microsoft.playready.recommendation', ''), mk('com.apple.fps.1_0', '')]).then(function (r) {
      out.widevineL3 = !!r[0]; out.widevineL1 = !!r[1]; out.playready = !!(r[2] || r[3]); out.fairplay = !!r[4];
      return out;
    });
  }
  function decInfo(v, w, h) {
    if (!navigator.mediaCapabilities || !navigator.mediaCapabilities.decodingInfo) return Promise.resolve(null);
    return navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: (v[0] === 'vp9' || v[0] === 'av1' ? 'video/webm' : 'video/mp4') + '; codecs="' + v[3] + '"', width: w, height: h, bitrate: 8000000, framerate: 24 } })
      .then(function (r) { return { ok: !!r.supported, smooth: !!r.smooth, hw: !!r.powerEfficient }; }, function () { return null; });
  }
  function storageInfo() {
    var o = { local: [], localBytes: 0, caches: [], dbs: [], sw: 0 }, i, k, v;
    safe(function () { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); v = localStorage.getItem(k) || ''; o.local.push({ k: k, n: k.length + v.length }); o.localBytes += k.length + v.length; } });
    o.local.sort(function (a, b) { return b.n - a.n; });
    var jobs = [];
    if (navigator.storage && navigator.storage.estimate) jobs.push(navigator.storage.estimate().then(function (e) { o.quota = e.quota; o.usage = e.usage; }, function () {}));
    if (navigator.storage && navigator.storage.persisted) jobs.push(navigator.storage.persisted().then(function (p) { o.persisted = p; }, function () {}));
    if (window.caches && caches.keys) jobs.push(caches.keys().then(function (n) { o.caches = n; }, function () {}));
    if (window.indexedDB && indexedDB.databases) jobs.push(indexedDB.databases().then(function (d) { o.dbs = d.map(function (x) { return x.name; }); }, function () {}));
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (r) { o.sw = r.length; }, function () {}));
    return Promise.all(jobs).then(function () { return o; });
  }
  function timed(url, opt, ms) {
    var t0 = Date.now(), ac = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ac) ac.abort(); }, ms || 4000);
    return fetch(url, Object.assign({ cache: 'no-store', signal: ac && ac.signal }, opt || {})).then(function (r) { clearTimeout(to); return { ok: true, ms: Date.now() - t0, status: r.status, type: r.type }; }, function (e) { clearTimeout(to); return { ok: false, ms: Date.now() - t0, err: String(e && e.name || e) }; });
  }
  function netInfo() {
    var o = { page: location.protocol + '//' + location.host.replace(/^[^:]*/, function (h) { return /^[\d.]+$/.test(h) ? (/^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(h) ? 'Heimnetz-IP' : 'öffentliche IP') : h; }), hosts: {} };
    var jobs = [];
    jobs.push(timed('/bmc/codectest/plan' + (window.ApiClient && ApiClient.accessToken ? '?api_key=' + encodeURIComponent(ApiClient.accessToken()) : ''), {}, 6000).then(function (r) { o.server = r; }));
    [['Google', 'https://www.gstatic.com/generate_204'], ['GitHub', 'https://github.com/favicon.ico'], ['TMDb', 'https://api.themoviedb.org/'], ['Cloudflare', 'https://1.1.1.1/']].forEach(function (h) {
      jobs.push(timed(h[1], { mode: 'no-cors' }, 4000).then(function (r) { o.hosts[h[0]] = r.ok ? r.ms + ' ms' : 'nicht erreichbar'; }));
    });
    jobs.push(new Promise(function (res) {
      try {
        var pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }), types = {};
        pc.createDataChannel('x'); pc.onicecandidate = function (e) { if (!e.candidate) { pc.close(); o.ice = Object.keys(types).join(', ') || 'keine'; res(); } else { var m = /typ (\w+)/.exec(e.candidate.candidate); if (m) types[m[1]] = 1; } };
        pc.createOffer().then(function (of) { return pc.setLocalDescription(of); }).catch(res); setTimeout(function () { try { pc.close(); } catch (x) {} o.ice = o.ice || Object.keys(types).join(', ') || 'keine'; res(); }, 4000);
      } catch (e) { o.ice = 'nicht verfügbar'; res(); }
    }));
    return Promise.all(jobs).then(function () { return o; });
  }
  function hw() {
    log('Gerät auslesen …');
    var n = navigator, ua = n.userAgent, d = { ua: ua, android: /Android/i.test(ua), silk: /Silk/i.test(ua), firetv: /AFT/i.test(ua), butchiesTv: /ButchiesTV\//.test(ua),
      cores: n.hardwareConcurrency || null, mem: n.deviceMemory || null, touch: n.maxTouchPoints || 0, lang: n.language, online: n.onLine,
      screen: screen.width + '×' + screen.height + ' @' + (window.devicePixelRatio || 1) + 'x, ' + screen.colorDepth + ' Bit Farbe',
      hdr: safe(function () { return matchMedia('(dynamic-range: high)').matches; }, false), p3: safe(function () { return matchMedia('(color-gamut: p3)').matches; }, false),
      rec2020: safe(function () { return matchMedia('(color-gamut: rec2020)').matches; }, false), standalone: safe(function () { return matchMedia('(display-mode: standalone)').matches; }, false),
      conn: n.connection ? { type: n.connection.effectiveType, down: n.connection.downlink, rtt: n.connection.rtt, save: n.connection.saveData } : null };
    d.gpu = safe(function () { var c = document.createElement('canvas'), g = c.getContext('webgl') || c.getContext('experimental-webgl'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : (g ? g.getParameter(g.RENDERER) : null); }, null);
    d.audioCh = safe(function () { var A = window.AudioContext || window.webkitAudioContext, c = new A(), r = { max: c.destination.maxChannelCount, rate: c.sampleRate }; c.close(); return r; }, null);
    var jobs = [];
    jobs.push(safe(function () { return n.userAgentData && n.userAgentData.getHighEntropyValues(['model', 'platformVersion', 'architecture', 'bitness', 'fullVersionList']).then(function (v) { d.model = v.model; d.osVer = v.platformVersion; d.arch = v.architecture; d.bits = v.bitness; d.brands = (v.fullVersionList || []).map(function (b) { return b.brand + ' ' + b.version; }).join(', '); }, function () {}); }, null));
    jobs.push(safe(function () { return n.getBattery && n.getBattery().then(function (b) { d.battery = { level: Math.round(b.level * 100), charging: b.charging }; }, function () {}); }, null));
    jobs.push(drm().then(function (x) { d.drm = x; }));
    jobs.push(netInfo().then(function (x) { d.net = x; }));
    d.pwa = { serviceWorker: 'serviceWorker' in n, installable: false, webShare: !!n.share, fileHandling: 'launchQueue' in window };
    d.platform = safe(function () { return n.userAgentData ? n.userAgentData.platform : n.platform; }, n.platform);
    d.chromium = (/Chrome\/([\d.]+)/.exec(ua) || [])[1] || null; d.silkVer = (/Silk\/([\d.]+)/.exec(ua) || [])[1] || null; d.androidVer = (/Android ([\d.]+)/.exec(ua) || [])[1] || null;
    jobs.push(storageInfo().then(function (x) { d.storage = x; }));
    jobs.push(safe(function () { return n.getInstalledRelatedApps ? n.getInstalledRelatedApps().then(function (a) { d.related = a.map(function (x) { return x.id || x.url || x.platform; }); }, function () { d.related = null; }) : (d.related = undefined, null); }, null));
    d.decode = {};
    VID.forEach(function (v) {
      jobs.push(decInfo(v, 1920, 1080).then(function (r) { d.decode[vkey(v[0], v[1])] = r; }));
      if (v[0] === 'hevc' || v[0] === 'av1' || v[0] === 'vp9') jobs.push(decInfo(v, 3840, 2160).then(function (r) { d.decode[vkey(v[0], v[1]) + '4k'] = r; }));
    });
    return Promise.all(jobs.filter(Boolean)).then(function () { d.canPrompt = !!beforeInstall; d.pwa.installable = !!beforeInstall;
      if (!d.model && d.silk) d.model = d.firetv ? 'Fire TV (Silk)' : 'Echo Show oder Fire-Tablet (Silk, gibt sein Modell nicht preis)';
      state.hwInfo = d; drawHw(); log('Gerät: ' + (d.model || (d.android ? 'Android' : 'unbekannt')) + ' · ' + (d.cores || '?') + ' Kerne · ' + (d.gpu || 'GPU unbekannt')); });
  }
  function fmt(b) { return b == null ? '?' : b > 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.round(b / 1e3) + ' KB'; }
  function yn(x) { return x === undefined || x === null ? 'unbekannt' : x ? 'ja' : 'nein'; }
  function drawHw() {
    var d = state.hwInfo, o = $('ctHwOut'); if (!d || !o) return;
    var rows = [['Gerät', (d.model ? d.model + ' · ' : '') + (d.android ? 'Android ' + (d.osVer || '') : (d.firetv ? 'Fire TV' : 'kein Android erkannt')) + (d.silk ? ' · Silk-Browser' : '') + (d.butchiesTv ? ' · Butchies-TV-App' : '')],
      ['Browser', d.brands || d.ua.slice(0, 90)], ['Prozessor', (d.cores || '?') + ' Kerne' + (d.arch ? ' · ' + d.arch + (d.bits ? '/' + d.bits : '') : '')], ['Arbeitsspeicher (Näherung)', d.mem ? 'ca. ' + d.mem + ' GB (Browser meldet höchstens 8)' : 'nicht auslesbar'],
      ['Grafik', d.gpu || 'nicht auslesbar'], ['Bildschirm', d.screen + (d.hdr ? ' · HDR-fähig' : ' · kein HDR gemeldet') + (d.p3 ? ' · P3' : '') + (d.rec2020 ? ' · Rec.2020' : '')],
      ['Ton-Ausgang', d.audioCh ? 'bis ' + d.audioCh.max + ' Kanäle · ' + d.audioCh.rate + ' Hz' : 'unbekannt'], ['Netz', d.conn ? d.conn.type + ' · ca. ' + d.conn.down + ' MBit/s · ' + d.conn.rtt + ' ms' : 'nicht gemeldet'],
      ['Akku', d.battery ? d.battery.level + ' %' + (d.battery.charging ? ' (lädt)' : '') : 'nicht gemeldet'],
      ['Kopierschutz (wie Netflix / Amazon ihn prüfen)', 'Widevine L1 (Hardware): ' + yn(d.drm.widevineL1) + ' · Widevine L3 (Software): ' + yn(d.drm.widevineL3) + ' · PlayReady: ' + yn(d.drm.playready) + ' · FairPlay: ' + yn(d.drm.fairplay)]];
    var st = d.storage || {};
    rows.push(['Speicher dieser Seite', (st.usage != null ? fmt(st.usage) + ' belegt von ' + fmt(st.quota) : 'nicht auslesbar') + (st.persisted ? ' · dauerhaft' : '')]);
    rows.push(['Was die Seite gespeichert hat', 'localStorage: ' + st.local.length + ' Einträge (' + fmt(st.localBytes) + ') · Caches: ' + (st.caches.length || 0) + ' · IndexedDB: ' + ((st.dbs || []).length || 0) + ' · Service-Worker: ' + st.sw]);
    rows.push(['Größte Einträge', st.local.slice(0, 5).map(function (x) { return x.k + ' (' + fmt(x.n) + ')'; }).join(', ') || '–']);
    var h = '<h3>Gerät &amp; Hardware</h3><table>' + rows.map(function (r) { return '<tr><td class="l"><b>' + r[0] + '</b></td><td class="l" style="white-space:normal">' + String(r[1]).replace(/</g, '&lt;') + '</td></tr>'; }).join('') + '</table>';
    h += '<table><tr><th class="l">Video-Decoder (1080p)</th><th>geht</th><th>flüssig</th><th>Hardware</th><th>4K</th></tr>' + VID.map(function (v) {
      var r = d.decode[vkey(v[0], v[1])], r4 = d.decode[vkey(v[0], v[1]) + '4k'];
      function c(x, t) { return '<td class="' + (x === undefined || x === null ? 'skip' : x ? 'ok' : 'bad') + '">' + (x === undefined || x === null ? '?' : x ? '✓' : '✗') + '</td>'; }
      return '<tr><td class="l">' + v[2] + '</td>' + (r ? c(r.ok) + c(r.smooth) + c(r.hw) : '<td class="skip">?</td><td class="skip">?</td><td class="skip">?</td>') + (r4 ? c(r4.ok && r4.smooth) : '<td class="skip">–</td>') + '</tr>';
    }).join('') + '</table><div class="cap">„Hardware“ = der Chip des Geräts rechnet (sparsam, auch für große Filme). Ohne Hardware rechnet die CPU – bei 10 Bit/H.265 oft zu langsam.</div>';
    h += '<h3>Apps &amp; Installation – was geht von hier aus?</h3><table>' +
      '<tr><td class="l"><b>Installierte Apps lesen (Player, Netflix, Amazon …)</b></td><td class="l" style="white-space:normal">' + (d.related && d.related.length ? 'Browser meldet verwandte Apps: ' + d.related.join(', ') : 'Nein: Eine Webseite darf nicht lesen, welche Apps installiert sind (Datenschutz von Android). Das könnte nur die TV-App selbst, und nur mit einer neuen APK.') + '</td></tr>' +
      '<tr><td class="l"><b>APK automatisch installieren</b></td><td class="l" style="white-space:normal">Nicht möglich. Android erlaubt keine stille Installation aus dem Browser. Möglich ist nur: APK laden → du tippst auf „Installieren“ (einmal „Unbekannte Apps“ erlauben). Auf Fire TV geht das am einfachsten mit der App „Downloader“.</td></tr>' +
      '<tr><td class="l"><b>Als Web-App installieren (ohne APK)</b></td><td class="l" style="white-space:normal">' + (d.standalone ? 'Läuft schon als installierte Web-App.' : d.canPrompt ? 'Ja – <button id="ctPwa" type="button">Jetzt zum Startbildschirm hinzufügen</button>' : 'Der Browser bietet das gerade nicht an (über das Browser-Menü „Zum Startbildschirm“ prüfen).') + '</td></tr>' +
      '<tr><td class="l"><b>Andere Player/Apps starten</b></td><td class="l" style="white-space:normal">Per Android-„Intent“-Link kann die Seite eine App öffnen (z. B. einen externen Player), wenn sie da ist. Ob sie da ist, erfährt die Seite nicht.</td></tr>' +
      '<tr><td class="l"><b>APK der TV-App laden</b></td><td class="l" style="white-space:normal"><a href="https://github.com/Butchies/butchies-media-center/releases" target="_blank" rel="noopener">GitHub → Releases (Datei ButchiesMediaCenterTV.apk)</a></td></tr></table>';
    o.innerHTML = h;
    var pb = $('ctPwa'); if (pb) pb.onclick = function () { beforeInstall.prompt(); };
  }

  // ---- Auswertung (einfache Sprache)
  function evaluate() {
    var e = $('ctEval'); if (!e) return; var d = state.hwInfo, L = [], k, v, i;
    function add(kind, t) { L.push({ k: kind, t: t }); }
    if (d) {
      var dec = function (x) { return d.decode[vkey(x[0], x[1])]; };
      var vOk = VID.filter(function (x) { return dec(x) && dec(x).ok; }), vHw = vOk.filter(function (x) { return dec(x).hw; });
      add(vOk.length ? 'ok' : 'bad', 'Video, das dieses Gerät abspielen kann: ' + (vOk.map(function (x) { return x[2]; }).join(', ') || 'nichts'));
      var soft = vOk.filter(function (x) { return vHw.indexOf(x) < 0; });
      if (soft.length) add('fix', 'Nur über die CPU (kann ruckeln): ' + soft.map(function (x) { return x[2]; }).join(', '));
      var no = VID.filter(function (x) { return vOk.indexOf(x) < 0; });
      if (no.length) add('bad', 'Nicht möglich: ' + no.map(function (x) { return x[2]; }).join(', ') + ' – solche Filme brauchen ein anderes Gerät oder eine Umwandlung.');
      var h4 = d.decode.hevc104k || d.decode.hevc84k; add(h4 && h4.ok && h4.smooth ? 'ok' : 'fix', '4K mit H.265: ' + (h4 && h4.ok ? (h4.smooth ? 'flüssig' : 'läuft, aber nicht flüssig') : 'nicht möglich oder nicht meldbar'));
      add(d.drm.widevineL1 ? 'ok' : (d.drm.widevineL3 ? 'fix' : 'bad'), 'Kopierschutz: ' + (d.drm.widevineL1 ? 'Widevine L1 – Netflix/Amazon in HD und mehr möglich.' : d.drm.widevineL3 ? 'nur Widevine L3 – Netflix/Amazon meist nur SD/720p.' : 'kein Widevine gemeldet – Netflix/Amazon im Browser eher nicht.'));
      add(d.hdr ? 'ok' : 'fix', 'Bildschirm: ' + (d.hdr ? 'meldet HDR' : 'meldet kein HDR (HDR-Filme erscheinen blass oder werden umgerechnet)'));
      if (d.audioCh) add(d.audioCh.max >= 6 ? 'ok' : 'fix', 'Ton-Ausgang: bis ' + d.audioCh.max + ' Kanäle' + (d.audioCh.max < 6 ? ' – Surround wird auf Stereo gemischt' : ''));
      if (d.storage && d.storage.quota && d.storage.usage / d.storage.quota > 0.8) add('bad', 'Der Browser-Speicher ist fast voll (' + fmt(d.storage.usage) + ' von ' + fmt(d.storage.quota) + ').');
    }
    var bad = [], fixed = [], good = [], skipped = 0;
    AUD.forEach(function (a) { var c = state.cells['h2648/' + a[0]]; if (!c) return; if (c.s === 'ok') good.push(a[1]); else if (c.s === 'fix') fixed.push(a[1]); else if (c.s === 'bad') bad.push(a[1]); else skipped++; });
    if (good.length || fixed.length || bad.length) {
      add(bad.length ? 'bad' : 'ok', 'Ton, den das Gerät selbst kann: ' + (good.join(', ') || 'keiner'));
      if (fixed.length) add('fix', 'Ton, den die KI rettet (Server wandelt in AAC): ' + fixed.join(', ') + ' – dafür muss auf dem Server ffmpeg vorhanden sein.');
      if (bad.length) add('bad', 'Ton, der nicht zu retten war: ' + bad.join(', '));
    }
    var vb = [], vf = [];
    VID.forEach(function (x) { var c = state.cells[vkey(x[0], x[1]) + '/aac']; if (!c) return; if (c.s === 'bad') vb.push(x[2]); else if (c.s === 'ok') vf.push(x[2]); });
    if (vb.length) add('bad', 'Video, das bei den Prüfclips rot war: ' + vb.join(', '));
    var mx = state.mixRes || [], mg = mx.filter(function (r) { return r.s === 'ok'; }).length, mfx = mx.filter(function (r) { return r.s === 'fix'; }).length,
      mv = mx.filter(function (r) { return r.s === 'bad' && /Video/.test(r.m); }).length, mb = mx.filter(function (r) { return r.s === 'bad'; }).length - mv;
    if (mx.length) add(mb ? 'bad' : (mfx || mv ? 'fix' : 'ok'), 'Mix mit mehreren Tonspuren: ' + mg + ' direkt ok, ' + mfx + ' durch Tonspur-Wechsel gerettet, ' + mb + ' rot wegen Ton, ' + mv + ' rot wegen Video-Format.');
    var lb = state.libRes || [], lg = lb.filter(function (r) { return r.s === 'ok'; }).length, lfx = lb.filter(function (r) { return r.s === 'fix'; }).length, lbd = lb.filter(function (r) { return r.s === 'bad'; });
    if (lb.length) add(lbd.length ? 'bad' : (lfx ? 'fix' : 'ok'), 'Deine Filme (' + lb.length + ' Kombinationen): ' + lg + ' ok, ' + lfx + ' mit Tonspur-Wechsel gerettet, ' + lbd.length + ' rot.');
    var ex = state.extra || {};
    function sumRows(title, rows) {
      if (!rows || !rows.length) return;
      var ok = rows.filter(function (r) { return r.s === 'ok' || r.s === 'skip'; }).length, fx = rows.filter(function (r) { return r.s === 'fix'; }), bd = rows.filter(function (r) { return r.s === 'bad'; });
      add(bd.length ? 'bad' : (fx.length ? 'fix' : 'ok'), title + ': ' + ok + ' ok' + (fx.length ? ', ' + fx.length + ' durch die KI gerettet (' + fx.map(function (r) { return r.n; }).join('; ') + ')' : '') + (bd.length ? ', rot: ' + bd.map(function (r) { return r.n; }).join('; ') : '') + '.');
    }
    if (ex.audio) { sumRows('Ton pur und Surround', ex.audio.filter(function (r) { return /5\.1|7\.1|kHz/.test(r.n); })); }
    sumRows('Auflösung', ex.res); sumRows('Bildrate', ex.fps); sumRows('HDR', ex.hdr); sumRows('Farbformate', ex.chroma); sumRows('Eingebaute Untertitel', ex.subvid); sumRows('Untertitel-Dateien', ex.subs); sumRows('Standbilder', ex.image);
    if (d) {
      add('ok', 'System: ' + (d.model || 'unbekanntes Gerät') + ' · Betriebssystem laut Browser: ' + (d.android ? 'Android ' + (d.androidVer || '') : (d.platform || 'unbekannt') + ' (meldet sich nicht als Android; Echo Show/Fire OS tarnt sich oft so)') + ' · Browser: ' + (d.silkVer ? 'Silk ' + d.silkVer + ' auf ' : '') + 'Chromium ' + (d.chromium || '?') + ' · ' + (d.cores || '?') + ' Kerne · GPU ' + (d.gpu || '?'));
      if (d.net) {
        var nt = d.net, hs = Object.keys(nt.hosts || {}).map(function (h) { return h + ' ' + nt.hosts[h]; }).join(', ');
        add(nt.server && nt.server.ok ? 'ok' : 'bad', 'Verbindung zum Media Center: ' + (nt.server && nt.server.ok ? 'Antwort in ' + nt.server.ms + ' ms' : 'keine Antwort') + ' über ' + nt.page + '. Das Gerät funkt ' + (/Heimnetz-IP/.test(nt.page) ? 'über das Heimnetz (WLAN/LAN)' : 'über das Internet (Fernzugriff)') + ' – ' + (d.conn ? 'Netz meldet ' + d.conn.type + ', ca. ' + d.conn.down + ' Mbit/s' : 'Tempo nicht meldbar') + '.');
        add(/nicht erreichbar/.test(hs) ? 'fix' : 'ok', 'Server im Internet (Erreichbarkeit vom Gerät aus): ' + hs + '. Ton-/Bilddaten holt das Gerät nur von deinem NAS; Internet brauchen nur Metadaten (TMDb) und Updates.');
        add('ok', 'Direkte Verbindungsart (WebRTC): ' + (nt.ice || '?') + ' (host = Heimnetz-Adresse, srflx = von außen sichtbar über STUN-Server von Google)');
      }
      add('fix', 'Apps einbinden: Service-Worker ' + yn(d.pwa && d.pwa.serviceWorker) + ', „Zum Startbildschirm“-Angebot ' + yn(d.pwa && d.pwa.installable) + ', installierte verwandte Apps ' + (d.related === undefined ? 'nicht abfragbar' : (d.related || []).join(', ') || 'keine') + '. Eine Webseite kann keine APK installieren und nicht lesen, welche Apps (Netflix, Amazon, Player) vorhanden sind – das ginge nur über die TV-App.');
    }
    var tip = [];
    if (d && !d.android) tip.push('Dieses Gerät meldet sich nicht als Android – Hardware-Angaben können abweichen.');
    if (d && d.silk) tip.push('Silk (Echo Show/Fire): der Browser selbst kann kein DTS/AC3/E-AC3 – Server-Umwandlung in AAC ist der Weg.');
    if (state.rules.length) tip.push('Die KI hat ' + state.rules.length + ' Regel(n) für dieses Gerät gelernt (siehe unten) und gespeichert.');
    var worst = L.some(function (x) { return x.k === 'bad'; }) ? 'bad' : L.some(function (x) { return x.k === 'fix'; }) ? 'fix' : 'ok';
    var head = { ok: 'Alles grün – dieses Gerät kommt mit deinen Formaten klar.', fix: 'Läuft, aber mit Einschränkungen – siehe gelbe Punkte.', bad: 'Es gibt rote Punkte – siehe unten, was dagegen hilft.' }[worst];
    var h = '<div class="bmc-card" style="margin-top:1em"><h3>Auswertung</h3><div class="bmc-msg ' + (worst === 'ok' ? 'ok' : worst === 'bad' ? 'bad' : '') + '" style="' + (worst === 'fix' ? 'background:#a86d00;color:#fff' : '') + '">' + head + '</div><table>' +
      L.map(function (x) { return '<tr><td class="' + x.k + '" style="width:2em">' + (x.k === 'ok' ? '✓' : x.k === 'bad' ? '✗' : '!') + '</td><td class="l" style="white-space:normal">' + x.t.replace(/</g, '&lt;') + '</td></tr>'; }).join('') + '</table>' +
      (tip.length ? '<div class="bmc-hint">' + tip.join('<br>') + '</div>' : '') + '<div class="row"><button id="ctCopy" type="button">Auswertung kopieren</button></div></div>';
    e.innerHTML = h; state.evalText = L.map(function (x) { return (x.k === 'ok' ? '[OK] ' : x.k === 'bad' ? '[ROT] ' : '[!] ') + x.t; }).join('\n') + '\n' + tip.join('\n');
    var cb = $('ctCopy'); if (cb) cb.onclick = function () { var t = state.evalText; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { msg('Auswertung kopiert.', 'ok'); }); else msg(t, ''); };
    state.evalList = L;
  }

  function scan() {
    if (document.getElementById('bmcCodec')) return;
    var o = document.getElementById('bmcOpts'); if (o) build(o);
  }
  setInterval(scan, 1000);
  window.BmcCodecTest = { play: play, clipUrl: clipUrl };
})();
