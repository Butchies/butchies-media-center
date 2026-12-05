/* Butchies Media Center: Menü (⋮) und Detailseite sofort. Jellyfin fragt beim Klick auf die drei Punkte erst Film
   und Benutzer vom Server ab – auf dem NAS dauerte das lange. Die Antworten, die die Seite eben schon geholt hat,
   werden kurz zwischengespeichert, dann geht das Menü sofort auf. Eigener Code. */
(function () {
  var IT = {}, TTL = 600000, USER = null;
  function patch(api) {
    if (api.__bmcFast) return; api.__bmcFast = true;
    var gi = api.getItem, gu = api.getCurrentUser;
    api.getItem = function (uid, id) {
      var k = uid + '/' + id, c = IT[k], now = Date.now();
      if (c && now - c.t < TTL) return Promise.resolve(c.v);
      var p = gi.apply(this, arguments);
      return p.then(function (v) { IT[k] = { t: Date.now(), v: v }; return v; });
    };
    api.getCurrentUser = function (force) {
      var uid = api.getCurrentUserId && api.getCurrentUserId();
      if (!force && USER && USER.id === uid && Date.now() - USER.t < 300000) return Promise.resolve(USER.v);
      return gu.apply(this, arguments).then(function (v) { USER = { id: uid, t: Date.now(), v: v }; return v; });
    };
    window.__bmcFastClear = function () { IT = {}; USER = null; };
    var aj = api.ajax;   // Änderungen (Speichern, Identifizieren, Löschen …) räumen den Zwischenspeicher leer
    api.ajax = function (o) { try { if (o && o.type && o.type !== 'GET') { IT = {}; USER = null; } } catch (e) {} return aj.apply(this, arguments); };
  }
  window.addEventListener('hashchange', function () { IT = {}; });
  var n = 0, t = setInterval(function () { if (window.ApiClient) { patch(window.ApiClient); clearInterval(t); } else if (++n > 200) clearInterval(t); }, 100);
})();
