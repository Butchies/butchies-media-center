/* Butchies Media Center – angemeldet bleiben.
   Die Jellyfin-Oberfläche prüft beim Öffnen die gespeicherte Anmeldung mit /System/Info und LÖSCHT sie bei
   jedem Fehler – auch wenn nur das WLAN kurz weg ist oder der NAS gerade startet. Hier wird diese eine Anfrage
   bei vorübergehenden Fehlern wiederholt. Nur eine echte Absage des Servers (401/403) meldet ab. Eigener Code. */
(function () {
  'use strict';
  var of = window.fetch;
  if (!of) return;
  var WAIT = [1, 2, 3, 5, 8], LAST = 10, MAX = 36;   // Sekunden zwischen den Versuchen, zusammen ca. 5 Minuten
  window.fetch = function (input, init) {
    var self = this, url = typeof input === 'string' ? input : (input && input.url) || String(input || '');
    if (!/\/system\/info(\?|$)/i.test(url)) return of.apply(self, arguments);
    var args = arguments;
    function go(n) {
      function again() { return new Promise(function (ok) { setTimeout(ok, 1000 * (n < WAIT.length ? WAIT[n] : LAST)); }).then(function () { return go(n + 1); }); }
      var stop = n >= MAX || (init && init.signal && init.signal.aborted);
      var req = typeof input === 'string' || !input.clone ? input : input.clone();
      return of.apply(self, [req].concat([].slice.call(args, 1))).then(
        function (r) { return !stop && (r.status >= 500 || r.status === 408 || r.status === 429) ? again() : r; },
        function (e) { if (stop) throw e; return again(); });
    }
    return go(0);
  };
})();

/* Anmeldung wiederherstellen: Manche Browser (z. B. Silk auf dem Echo Show) leeren beim Schließen den Seitenspeicher.
   Mit „Angemeldet bleiben“ legt der Server ein geschütztes Cookie ab; fehlt hier die gespeicherte Anmeldung, wird sie
   vor dem Start der Oberfläche einmal darüber zurückgeholt. Nach „Abmelden“ löscht der Server das Cookie. */
(function () {
  'use strict';
  try {
    if (/[?&]qr=/.test(location.search || '')) return;
    var c = null;
    try { c = JSON.parse(localStorage.getItem('jellyfin_credentials')); } catch (e) { c = null; }
    if (c && c.Servers && c.Servers.some(function (x) { return x.AccessToken; })) return;
    var base = location.pathname.replace(/\/web\/.*$/, '').replace(/\/web$/, '').replace(/\/$/, '');
    var x = new XMLHttpRequest();
    x.open('GET', base + '/bmc/restore', false);
    x.send(null);
    if (x.status !== 200) return;
    var j = JSON.parse(x.responseText);
    if (!j || !j.AccessToken || !j.ServerId) return;
    c = c && typeof c === 'object' ? c : {};
    c.Servers = c.Servers || [];
    var s = c.Servers.filter(function (v) { return v.Id === j.ServerId; })[0];
    if (!s) { s = { Id: j.ServerId }; c.Servers.push(s); }
    s.AccessToken = j.AccessToken; s.UserId = j.UserId; s.ManualAddress = s.LocalAddress = location.origin + base;
    s.manualAddressOnly = true; s.LastConnectionMode = 2; s.DateLastAccessed = Date.now();
    localStorage.setItem('jellyfin_credentials', JSON.stringify(c));
    localStorage.setItem('enableAutoLogin', 'true');
  } catch (e) {}
})();

// Startseite zeigt „Nichts hier“, obwohl Bibliotheken existieren (z. B. NAS war beim Laden kurz zu langsam):
// bis zu 3-mal automatisch neu laden statt leer stehen zu bleiben.
(function () {
  function tries() { try { return +sessionStorage.getItem('bmc-empty-retry') || 0; } catch (e) { return 0; } }
  setInterval(function () {
    try {
      if (!/^#\/(home|)$/i.test(location.hash || '#/home')) { return; }
      var el = document.querySelector('.noItemsMessage');
      if (!el || !el.offsetParent) { if (document.querySelector('.section0, .homeSectionsContainer .verticalSection')) sessionStorage.removeItem('bmc-empty-retry'); return; }
      var n = tries(); if (n >= 3) return;
      sessionStorage.setItem('bmc-empty-retry', String(n + 1));
      location.reload();
    } catch (e) {}
  }, 5000);
})();
