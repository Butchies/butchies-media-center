/* Butchies Media Center – neue Anmeldeseite: links Anmeldung, rechts pulsierendes Logo, Registrieren-Fenster.
   Die eigentliche Anmeldung macht weiterhin Jellyfin (wir füllen das versteckte Original-Formular aus). */
(function () {
  'use strict';
  var root = null, busy = false;
  var base = location.pathname.replace(/\/web\/.*$/, '').replace(/\/$/, '');
  var remember = true, pendingErr = null;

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

  function onSuccess() {
    if (!root || root.classList.contains('lg-go')) return;
    window.__bmcLoginSplash = true;                       // normale Start-Animation-Auslösung pausieren
    root.classList.add('lg-go');                          // Anmeldefenster blendet langsam nach links aus
    setTimeout(function () {
      var s = window.BmcSplash && window.BmcSplash.show({ sound: true });
      if (s) { s.style.opacity = 0; s.style.transition = 'opacity .8s'; requestAnimationFrame(function () { s.style.opacity = 1; }); }
      try { sessionStorage.setItem('bmc-splash', '1'); } catch (e) {}
      setTimeout(function () { if (root) { root.remove(); root = null; } window.__bmcLoginSplash = false; }, 1000);
    }, 2600);
  }

  function nativeLogin(u, p) {
    var nu = document.getElementById('txtManualName'), np = document.getElementById('txtManualPassword');
    var form = nu && nu.form; if (!form) return false;
    var set = function (el, v) { var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    set(nu, u); set(np, p);
    if (form.requestSubmit) form.requestSubmit(); else { var b = form.querySelector('[type=submit]'); if (b) b.click(); }
    return true;
  }

  function build() {
    root = document.createElement('div'); root.className = 'bmc-lg'; root.innerHTML = HTML; document.body.appendChild(root);
    var ov = $('lgOv');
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
    setTimeout(function () { var u = $('lgU'); if (u && !('ontouchstart' in window)) u.focus(); }, 300);
  }

  function onLoginRoute() { return /^#\/login/i.test(location.hash || ''); }
  function tick() {
    var on = onLoginRoute() && document.getElementById('txtManualName');
    if (on && !root && !window.__bmcLoginSplash) build();
    else if (!onLoginRoute() && root && !root.classList.contains('lg-go')) { root.remove(); root = null; }
  }
  setInterval(tick, 250);
})();
