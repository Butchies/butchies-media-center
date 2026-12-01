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
