/* Butchies Media Center – neue Anmeldeseite: links Anmeldung, rechts pulsierendes Logo, Registrieren-Fenster.
   Die eigentliche Anmeldung macht weiterhin Jellyfin (wir füllen das versteckte Original-Formular aus). */
(function () {
  'use strict';
  var root = null, busy = false;
  var base = location.pathname.replace(/\/web\/.*$/, '').replace(/\/$/, '');
  var remember = true, pendingErr = null, okAt = 0;

  // ---- Anmelde-Anfrage abfangen: „Angemeldet bleiben“ mitschicken, Fehler/Erfolg melden
  var of = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (/\/users\/authenticatebyname/i.test(url) && root) {
      init = init || {}; var hd = new Headers(init.headers || (typeof input !== 'string' && input.headers) || {});
      hd.set('X-Bmc-Remember', remember ? '1' : '0'); init.headers = hd;
      return of.call(this, input, init).then(function (r) {
        if (r.ok) onSuccess();
        else r.clone().json().then(function (j) { fail(j && j.error ? j.error : 'Anmeldung nicht möglich.'); }, function () { fail('Benutzername oder Passwort falsch.'); });
        return r;
      }, function (e) { fail('Keine Verbindung zum Server.'); throw e; });
    }
    return of.apply(this, arguments);
  };

  var HTML = '<i class="lg-orb lg-o1"></i><i class="lg-orb lg-o2"></i>' +
    '<div class="lg-left"><form class="lg-card" id="lgForm" novalidate><h2>Anmelden</h2><p>Willkommen zurück im Media Center.</p>' +
    '<label for="lgU">Benutzername</label><input id="lgU" autocomplete="username" autocapitalize="none" spellcheck="false">' +
    '<label for="lgP">Passwort</label><input id="lgP" type="password" autocomplete="current-password">' +
    '<label class="lg-chk"><input type="checkbox" id="lgR" checked><span>Angemeldet bleiben</span></label>' +
    '<div class="lg-err" id="lgErr" role="alert"></div><div class="lg-note" id="lgNote"></div>' +
    '<button type="submit" id="lgGo">Anmelden</button><div class="lg-reg">Noch kein Konto? <a href="#" id="lgOpen">Registrieren</a></div></form></div>' +
    '<div class="lg-right"><div class="bmc-splash bmc-embed"><div><div class="sp-logo" style="display:grid;position:relative"><span class="sp-ring r1"></span><span class="sp-ring r2"></span><span class="sp-ring r3"></span>' +
    '<span class="sp-mix"><span class="sp-play"></span><span class="sp-eq"><i></i><i></i><i></i></span></span></div>' +
    '<div class="lg-txt"><h1 class="sp-title" style="color:#fff;margin:0">Butchies <b>Media Center</b></h1></div></div></div></div>' +
    '<div class="lg-ov" id="lgOv"><form class="lg-mod" id="lgReg" novalidate><h2>Registrieren</h2><p>Nur Benutzername und Passwort – keine E-Mail nötig. Ein Administrator muss dein Konto freigeben.</p>' +
    '<label for="lgRu">Benutzername</label><input id="lgRu" autocomplete="off" autocapitalize="none" spellcheck="false"><small>3–32 Zeichen: Buchstaben, Ziffern, _ oder -</small>' +
    '<label for="lgRp">Passwort</label><input id="lgRp" type="password" autocomplete="new-password"><small>mindestens 6 Zeichen</small>' +
    '<label for="lgRp2">Passwort wiederholen</label><input id="lgRp2" type="password" autocomplete="new-password">' +
    '<div class="lg-err" id="lgRerr" role="alert"></div><div class="lg-ok" id="lgRok">Danke! Dein Konto wartet auf die Freigabe durch den Administrator. Sobald es freigegeben ist, kannst du dich anmelden.</div>' +
    '<div class="lg-row"><button type="button" class="lg-sec" id="lgRc">Abbrechen</button><button type="submit" id="lgRgo">Konto erstellen</button></div></form></div>';

  function $(id) { return document.getElementById(id); }
  function show(el, txt) { if (!el) return; if (txt != null) el.textContent = txt; el.style.display = 'block'; }
  function hide(el) { if (el) el.style.display = 'none'; }
  function fail(msg) { busy = false; var b = $('lgGo'); if (b) b.disabled = false; show($('lgErr'), msg); }

  function rect(el) { return el.getBoundingClientRect(); }
  function flip(el, target, z) {   // Element so verschieben/skalieren, dass es genau auf dem Ziel liegt
    var r = rect(el), dx = (target.left + target.width / 2 - (r.left + r.width / 2)) / z, dy = (target.top + target.height / 2 - (r.top + r.height / 2)) / z;
    var sc = target.width / r.width;
    el.style.transition = 'transform 1.7s cubic-bezier(.65,0,.35,1)'; el.style.transformOrigin = 'center center';
    el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')';
  }
  function hasToken() {
    try { var c = JSON.parse(localStorage.getItem('jellyfin_credentials')); return !!(c && c.Servers && c.Servers.some(function (x) { return x.AccessToken; })); } catch (e) { return false; }
  }
  function onSuccess() {
    if (!root || root.classList.contains('lg-go')) return;
    okAt = Date.now();                                    // gerade angemeldet: Anmeldefenster nicht wieder aufbauen, auch wenn der Seitenwechsel dauert
    window.__bmcLoginSplash = true;                       // normale Start-Animation-Auslösung pausieren
    var r0 = root, on = !(window.BMC_SPLASH && window.BMC_SPLASH.on === false) && !(window.BmcSplash && window.BmcSplash.enabled && !window.BmcSplash.enabled());
    function finish() { if (root === r0) { r0.remove(); root = null; } window.__bmcLoginSplash = false; }
    r0.classList.add('lg-go');                            // Anmeldefenster blendet langsam nach links aus
    if (window.BMC_TV || !on || !window.BmcSplash || !window.BmcSplash.prepare) { setTimeout(function () { r0.classList.add('out'); setTimeout(finish, 800); }, 1600); return; }
    try { sessionStorage.setItem('bmc-splash', '1'); } catch (e) {}
    var pr = window.BmcSplash.prepare({ sound: true, adopt: true }), sp = pr.el;
    sp.style.visibility = 'hidden';
    requestAnimationFrame(function () {
      var emb = r0.querySelector('.bmc-embed'), z = parseFloat(getComputedStyle(emb).zoom) || 1;
      var logo = r0.querySelector('.sp-logo'), title = r0.querySelector('.lg-txt .sp-title');
      var tl = sp.querySelector('.sp-logo'), tt = sp.querySelector('.sp-title');
      logo.style.animation = 'none';
      flip(logo, rect(tl), z);
      var fs = parseFloat(getComputedStyle(tt).fontSize) / (parseFloat(getComputedStyle(title).fontSize) * z);
      var tr = rect(tt), sr = rect(title), cx = tr.left + tr.width / 2, cy = tr.top + tr.height / 2;
      title.style.transition = 'transform 1.7s cubic-bezier(.65,0,.35,1)'; title.style.transformOrigin = 'center center';
      title.style.transform = 'translate(' + ((cx - (sr.left + sr.width / 2)) / z) + 'px,' + ((cy - (sr.top + sr.height / 2)) / z) + 'px) scale(' + fs + ')';
      setTimeout(function () {                              // alles liegt genau übereinander: tauschen, dann Start-Animation starten
        sp.style.visibility = 'visible'; r0.style.visibility = 'hidden'; pr.start();
        setTimeout(finish, 150);
      }, 1800);
    });
  }

  // ---- TV-App: Anmelden mit dem Handy (QR-Code)
  var QR_HTML = '<h2>📱 Mit dem Handy anmelden</h2><div class="lg-qrrow"><div class="lg-qrimg" id="lgQr"></div><div>' +
    '<p><b>1.</b> Handy-Kamera auf den QR-Code halten</p><p><b>2.</b> Am Handy auf „Fernseher anmelden“ tippen</p><p><b>3.</b> Fertig – kein Passwort tippen</p>' +
    '<small>Zahl zum Vergleichen</small><div class="lg-code" id="lgCode">··· ···</div></div></div><div class="lg-bar"><i id="lgBar"></i></div><small id="lgQrInfo">Code wird geholt …</small>';
  function post(path, body) {
    return of.call(window, base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  }
  function takeLogin(j) {                                  // Anmeldung so ablegen, wie es die Oberfläche selbst tut
    var c = {};
    try { c = JSON.parse(localStorage.getItem('jellyfin_credentials')) || {}; } catch (e) { c = {}; }
    c.Servers = c.Servers || [];
    var s = c.Servers.filter(function (x) { return x.Id === j.ServerId; })[0];
    if (!s) { s = { Id: j.ServerId }; c.Servers.push(s); }
    s.AccessToken = j.AccessToken; s.UserId = j.User.Id; s.ManualAddress = s.LocalAddress = location.origin + base;
    s.manualAddressOnly = true; s.LastConnectionMode = 2; s.DateLastAccessed = Date.now();
    localStorage.setItem('jellyfin_credentials', JSON.stringify(c)); localStorage.setItem('enableAutoLogin', 'true');
    location.replace(location.pathname + '?qr=' + Date.now());   // ganz neu laden (ohne Adresswechsel in der alten Seite, sonst überschreibt sie die Anmeldung)
  }
  var QR = { secret: null, until: 0, life: 180, code: '', svg: '' };   // bleibt, wenn Jellyfin die Anmeldeseite neu aufbaut
  function qrShow() {
    if (!QR.svg || !$('lgQr')) return;
    $('lgQr').innerHTML = QR.svg; $('lgCode').textContent = QR.code.slice(0, 3) + ' ' + QR.code.slice(3);
  }
  function qrLogin(mine) {
    var busyPoll = false, nextTry = 0;
    qrShow();
    var t = setInterval(function () {
      if (root !== mine || mine.classList.contains('lg-go')) { clearInterval(t); return; }
      var now = Date.now(), left = Math.max(0, Math.round((QR.until - now) / 1000));
      if (QR.secret && left > 0) {
        $('lgBar').style.width = (left / QR.life * 100) + '%';
        $('lgQrInfo').textContent = '⏳ Gültig noch ' + Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2) + ' Minuten – danach kommt automatisch ein neuer Code';
      }
      if (busyPoll || now < nextTry) return;
      busyPoll = true; nextTry = now + 2500;
      var done = function () { busyPoll = false; };
      if (!QR.secret || left <= 0) {
        post('/bmc/qr/start', { Device: 'Fernseher' }).then(function (j) {
          done();
          if (!j.secret) { $('lgQrInfo').textContent = j.error || 'Gerade kein Code möglich.'; nextTry = Date.now() + 20000; return; }
          QR.secret = j.secret; QR.life = j.expires; QR.until = Date.now() + j.expires * 1000; QR.code = j.code; QR.svg = j.qr; qrShow();
        }).catch(function () { done(); $('lgQrInfo').textContent = 'Keine Verbindung zum Server.'; nextTry = Date.now() + 8000; });
      } else {
        post('/bmc/qr/poll', { secret: QR.secret }).then(function (j) {
          done();
          if (j.state === 'ok') { clearInterval(t); QR.secret = null; $('lgQrInfo').textContent = '✅ Angemeldet!'; takeLogin(j); }
          else if (j.state === 'expired') QR.secret = null;
        }).catch(done);
      }
    }, 500);
  }

  function nativeLogin(u, p) {
    var nu = document.getElementById('txtManualName'), np = document.getElementById('txtManualPassword');
    var form = nu && nu.form; if (!form) return false;
    var set = function (el, v) { var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    set(nu, u); set(np, p);
    // Jellyfins eigenes (verstecktes) Häkchen „Anmeldung merken“ mitsetzen – steht es auf „aus“, löscht Jellyfin
    // die Anmeldung bei jedem Start (Ursache für „immer wieder neu anmelden“, z. B. auf dem Echo Show / Silk).
    var rc = form.querySelector('.chkRememberLogin');
    if (rc && rc.checked !== remember) { rc.checked = remember; rc.dispatchEvent(new Event('change', { bubbles: true })); }
    try { localStorage.setItem('enableAutoLogin', remember ? 'true' : 'false'); } catch (e) {}
    if (form.requestSubmit) form.requestSubmit(); else { var b = form.querySelector('[type=submit]'); if (b) b.click(); }
    return true;
  }

  function build() {
    root = document.createElement('div'); root.className = 'bmc-lg'; root.innerHTML = HTML; document.body.appendChild(root);
    var ov = $('lgOv');
    if (window.BMC_TV) {
      root.classList.add('bmc-tvlg');
      var panel = document.createElement('div'); panel.className = 'lg-qr'; panel.innerHTML = QR_HTML;
      root.insertBefore(panel, root.querySelector('.lg-left'));
      qrLogin(root);
    }
    $('lgR').onchange = function () { remember = this.checked; };
    $('lgForm').onsubmit = function (e) {
      e.preventDefault(); hide($('lgErr')); hide($('lgNote'));
      var u = $('lgU').value.trim(), p = $('lgP').value;
      if (!u || !p) { show($('lgErr'), 'Bitte Benutzername und Passwort eingeben.'); return; }
      busy = true; $('lgGo').disabled = true;
      if (!nativeLogin(u, p)) { fail('Die Anmeldung ist noch nicht bereit. Bitte kurz warten und noch einmal versuchen.'); }
      setTimeout(function () { if (busy && root && !root.classList.contains('lg-go')) fail('Keine Antwort vom Server.'); }, 20000);
    };
    $('lgOpen').onclick = function (e) { e.preventDefault(); hide($('lgRerr')); hide($('lgRok')); ov.classList.add('lg-on'); setTimeout(function () { $('lgRu').focus(); }, 350); };
    $('lgRc').onclick = function () { ov.classList.remove('lg-on'); };
    ov.onclick = function (e) { if (e.target === ov) ov.classList.remove('lg-on'); };
    $('lgReg').onsubmit = function (e) {
      e.preventDefault(); hide($('lgRerr'));
      var u = $('lgRu').value.trim(), p = $('lgRp').value;
      if (p !== $('lgRp2').value) { show($('lgRerr'), 'Die beiden Passwörter sind nicht gleich.'); return; }
      $('lgRgo').disabled = true;
      of.call(window, base + '/bmc/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ Username: u, Password: p }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (x) {
          $('lgRgo').disabled = false;
          if (!x.ok) { show($('lgRerr'), x.j.error || 'Registrierung nicht möglich.'); return; }
          show($('lgRok')); $('lgRp').value = ''; $('lgRp2').value = '';
          setTimeout(function () { ov.classList.remove('lg-on'); show($('lgNote'), 'Konto angefragt – du kannst dich anmelden, sobald es freigegeben ist.'); }, 3200);
        }, function () { $('lgRgo').disabled = false; show($('lgRerr'), 'Keine Verbindung zum Server.'); });
    };
    setTimeout(function () { var u = $('lgU'); if (u && !window.BMC_TV && !('ontouchstart' in window)) u.focus(); }, 300);
  }

  function onLoginRoute() { return /^#\/login/i.test(location.hash || ''); }
  function tick() {
    var on = onLoginRoute() && document.getElementById('txtManualName');
    var justIn = okAt && Date.now() - okAt < 20000 && hasToken();   // Anmeldung läuft noch durch (langsames NAS/Gerät)
    if (on && !root && !window.__bmcLoginSplash && !justIn) build();
    else if (!onLoginRoute() && root && !root.classList.contains('lg-go')) { root.remove(); root = null; }
  }
  setInterval(tick, 250);
})();
