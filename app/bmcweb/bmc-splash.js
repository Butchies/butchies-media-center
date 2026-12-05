/* Butchies Media Center – Start-Animation (Ocean, schwarzer Hintergrund) mit selbst erzeugtem Klang.
   Der Klang wird im Browser berechnet (Web Audio), keine Tondatei. Browser erlauben Ton erst nach
   einem Klick/Tippen auf der Seite – ohne vorherigen Klick läuft die Animation still. */
(function () {
  var HTML = '<div class="bmc-splash" role="presentation">' +
    '<div class="sp-orbs"><i></i><i></i></div><span class="sp-flash"></span><div class="sp-center">' +
    '<div class="sp-logo"><span class="sp-wave"></span><span class="sp-wave"></span><span class="sp-ring r1"></span><span class="sp-ring r2"></span><span class="sp-ring r3"></span>' +
    '<span class="sp-mix"><span class="sp-play"></span><span class="sp-eq"><i></i><i></i><i></i></span></span></div>' +
    '<p class="sp-kicker">Willkommen im</p><h1 class="sp-title">Butchies <b>Media Center</b></h1>' +
    '<p class="sp-tag">Filme. Serien. Musik. – dein Kino zu Hause.</p><p class="sp-skip">Klicken zum Überspringen</p></div></div>';

  // Zeitplan (Sekunden): Herzschlag „ba-dum“ zweimal, dann Anschwellen und großer Kino-Schlag
  var BEATS = [0.30, 0.52, 1.10, 1.32];
  var HIT = 2.30;

  function sound() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    var ac = new AC();
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
    var t0 = ac.currentTime + 0.05, out = ac.createGain();
    out.gain.value = 0.75;
    var comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    out.connect(comp); comp.connect(ac.destination);
    var len = Math.floor(ac.sampleRate * 3.2), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = ir.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    var verb = ac.createConvolver(); verb.buffer = ir;
    var wet = ac.createGain(); wet.gain.value = 0.35; verb.connect(wet); wet.connect(out);
    function bus(node, w) { node.connect(out); if (w !== false) node.connect(verb); }
    function noiseBuf(sec) {
      var b = ac.createBuffer(1, Math.floor(ac.sampleRate * sec), ac.sampleRate), x = b.getChannelData(0);
      for (var k = 0; k < x.length; k++) x[k] = Math.random() * 2 - 1;
      return b;
    }
    // tiefer Herzschlag / Kino-Trommel: Sinus mit fallender Tonhöhe + kurzer Klick
    function thump(t, strong) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(strong ? 95 : 80, t); o.frequency.exponentialRampToValueAtTime(strong ? 34 : 42, t + (strong ? 0.9 : 0.32));
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(strong ? 1.0 : 0.75, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (strong ? 1.8 : 0.45));
      o.connect(g); bus(g, strong); o.start(t); o.stop(t + 2);
      var n = ac.createBufferSource(); n.buffer = noiseBuf(0.05);
      var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = strong ? 1800 : 900;
      var ng = ac.createGain(); ng.gain.setValueAtTime(strong ? 0.35 : 0.18, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      n.connect(lp); lp.connect(ng); bus(ng, false); n.start(t);
    }
    BEATS.forEach(function (b, k) { thump(t0 + b, false); });
    // Anschwellen vor dem großen Schlag: Rauschen mit steigendem Filter + tiefer Ton, der aufsteigt
    var rs = t0 + 1.45, n2 = ac.createBufferSource(); n2.buffer = noiseBuf(1.0);
    var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(250, rs); bp.frequency.exponentialRampToValueAtTime(4500, t0 + HIT);
    var rg = ac.createGain(); rg.gain.setValueAtTime(0.0001, rs); rg.gain.exponentialRampToValueAtTime(0.22, t0 + HIT - 0.04);
    rg.gain.exponentialRampToValueAtTime(0.0001, t0 + HIT + 0.02);
    n2.connect(bp); bp.connect(rg); bus(rg); n2.start(rs); n2.stop(t0 + HIT + 0.05);
    var ro = ac.createOscillator(), rog = ac.createGain(); ro.type = 'sawtooth';
    ro.frequency.setValueAtTime(55, rs); ro.frequency.exponentialRampToValueAtTime(110, t0 + HIT);
    var rlp = ac.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 400;
    rog.gain.setValueAtTime(0.0001, rs); rog.gain.exponentialRampToValueAtTime(0.12, t0 + HIT - 0.05); rog.gain.exponentialRampToValueAtTime(0.0001, t0 + HIT + 0.03);
    ro.connect(rlp); rlp.connect(rog); bus(rog); ro.start(rs); ro.stop(t0 + HIT + 0.1);
    // großer Kino-Schlag + voller Akkord, der ausklingt
    var h = t0 + HIT;
    thump(h, true);
    [55, 110, 164.81, 220, 277.18, 329.63].forEach(function (f, k) {
      var o = ac.createOscillator(), g = ac.createGain(), lp2 = ac.createBiquadFilter();
      o.type = k < 2 ? 'sine' : 'sawtooth'; o.frequency.value = f; o.detune.value = (k % 2 ? 6 : -6);
      lp2.type = 'lowpass'; lp2.frequency.setValueAtTime(2200, h); lp2.frequency.exponentialRampToValueAtTime(500, h + 2.2);
      g.gain.setValueAtTime(0.0001, h); g.gain.exponentialRampToValueAtTime(k < 2 ? 0.22 : 0.05, h + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, h + 2.4);
      o.connect(lp2); lp2.connect(g); bus(g); o.start(h); o.stop(h + 2.5);
    });
    [1318.51, 1760, 2217.46, 2637.02].forEach(function (f, k) {
      var st = h + 0.05 + k * 0.07, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.05, st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + 1.5);
      o.connect(g); bus(g); o.start(st); o.stop(st + 1.6);
    });
    setTimeout(function () { try { ac.close(); } catch (e) {} }, 5500);
    return ac;
  }

  function pulses(el) {
    var logo = el.querySelector('.sp-logo'), waves = el.querySelectorAll('.sp-wave'), flash = el.querySelector('.sp-flash');
    function restart(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
    BEATS.forEach(function (b) { setTimeout(function () { restart(logo, 'beat'); }, b * 1000 + 20); });
    setTimeout(function () {
      logo.classList.remove('beat'); restart(logo, 'hit'); restart(flash, 'bmc-go'); el.classList.add('lit');
      restart(waves[0], 'bmc-go'); setTimeout(function () { restart(waves[1], 'bmc-go'); }, 160);
    }, HIT * 1000 - 60);
  }

  // Wann zeigen? Einmal pro Sitzung beim Öffnen (ohne vorherigen Klick erlaubt der Browser keinen Ton)
  // und direkt nach dem Anmelden (dann mit Ton). Abschaltbar im Dashboard → Plugins → Start-Animation.
  var CFG = window.BMC_SPLASH || { on: true };
  function uo() { try { return window.BmcOpts ? window.BmcOpts.load() : {}; } catch (e) { return {}; } }
  function userOn() { return uo().splash !== false; }
  function shownThisSession() { try { return sessionStorage.getItem('bmc-splash') === '1'; } catch (e) { return false; } }
  function markShown() { try { sessionStorage.setItem('bmc-splash', '1'); } catch (e) {} }
  function userId() { try { return window.ApiClient && window.ApiClient.getCurrentUserId && window.ApiClient.getCurrentUserId(); } catch (e) { return null; } }
  function gesture() { return !!(navigator.userActivation && navigator.userActivation.hasBeenActive); }
  function hasToken() {
    try { var c = JSON.parse(localStorage.getItem('jellyfin_credentials')); return !!(c && c.Servers && c.Servers[0] && c.Servers[0].AccessToken); } catch (e) { return false; }
  }
  // Seite wurde mit F5 / „Aktualisieren“ neu geladen (oder Zurück/Vor): keine Start-Animation
  function isReload() {
    try {
      var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (n) return n.type === 'reload' || n.type === 'back_forward';
      return !!(performance.navigation && (performance.navigation.type === 1 || performance.navigation.type === 2));
    } catch (e) { return false; }
  }
  function auto() {
    if (!CFG.on || !userOn()) return;
    var dash = /^#\/(dashboard|configurationpage)/i.test(location.hash || '');
    var had = !!userId() || hasToken();
    // Seite wurde (neu) geöffnet oder aktualisiert und man ist angemeldet: Start-Animation sofort zeigen (kein Aufblitzen der Startseite)
    if (had && !dash && !isReload() && uo().splashReload !== false && !/^#\/login/i.test(location.hash || '') && !window.__bmcLoginSplash) { markShown(); window.BmcSplash.show({ sound: gesture() }); }
    setInterval(function () {                    // Wechsel „nicht angemeldet“ → „angemeldet“ = gerade angemeldet (mit Ton)
      var now = !!userId();
      if (now && !had && !window.__bmcLoginSplash && !(window.__bmcSplashAt && Date.now() - window.__bmcSplashAt < 15000)) { markShown(); window.BmcSplash.show({ sound: gesture() }); }
      had = now || (had && hasToken());
    }, 400);
  }

  // prepare: Element anlegen, aber noch nicht starten (für den fließenden Übergang von der Anmeldeseite)
  function prepare(opts) {
    opts = opts || {};
    var old = document.querySelector('.bmc-splash:not(.bmc-embed)'); if (old) old.remove();
    var wrap = document.createElement('div'); wrap.innerHTML = HTML;
    var el = wrap.firstChild; document.body.appendChild(el);
    if (opts.adopt) el.classList.add('bmc-adopt');
    var done = false, started = false;
    function leave() { if (done) return; done = true; el.classList.add('leave'); setTimeout(function () { el.remove(); }, 1000); if (opts.onDone) opts.onDone(); }
    el.addEventListener('click', leave);
    return {
      el: el,
      start: function () {
        if (started) return; started = true; window.__bmcSplashAt = Date.now();   // keine zweite Start-Animation direkt danach
        el.classList.add('bmc-in');
        if (opts.sound !== false && uo().splashSound !== false) { try { sound(); } catch (e) {} }
        pulses(el);
        setTimeout(leave, opts.duration || 4200);
      }
    };
  }

  window.BmcSplash = {
    show: function (opts) { var p = prepare(opts); p.start(); return p.el; },
    prepare: prepare,
    enabled: function () { return !!CFG.on && userOn(); },
    sound: sound
  };
  if (document.body) auto(); else document.addEventListener('DOMContentLoaded', auto);
})();
