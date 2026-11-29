/* Butchies Media Center: Voreinstellungen der Jellyfin-Oberfläche, die nur im Browser gespeichert werden.
   Wird nur gesetzt, wenn der Benutzer die Einstellung auf diesem Gerät noch nie selbst geändert hat.
   – „Hintergründe“ (Einstellungen → Anzeige) an: von Abyss für den besten Look empfohlen. */
(function () {
  var DEFAULTS = { enableBackdrops: 'true' };
  function run() {
    var api = window.ApiClient, uid = api && api.getCurrentUserId && api.getCurrentUserId();
    if (!uid) return false;
    try {
      for (var k in DEFAULTS) {
        var key = uid + '-' + k;  // so speichert die Jellyfin-Oberfläche Benutzer-Einstellungen im Browser
        if (localStorage.getItem(key) === null) localStorage.setItem(key, DEFAULTS[k]);
      }
    } catch (e) { /* kein Speicher im Browser – dann eben ohne Voreinstellung */ }
    return true;
  }
  var t = setInterval(function () { if (run()) clearInterval(t); }, 1500);
  addEventListener('hashchange', run);
})();
