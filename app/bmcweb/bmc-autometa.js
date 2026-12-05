/* Play/Fortsetzen ohne Daten (kein Cover, keine Beschreibung): erst Daten abrufen lassen (TMDb/NFO), dann starten.
   Wartet höchstens ca. 20 Sekunden – danach startet die Wiedergabe trotzdem. Eigener Code. */
(function () {
  var busy = false, pass = false;
  function itemId() { var m = /[?&]id=([0-9a-f-]{32,36})/i.exec(location.hash); return m && m[1]; }
  function lacking(it) { return !(it.ImageTags && it.ImageTags.Primary) || !it.Overview; }
  function toast(t) {
    var e = document.getElementById('bmcAmToast');
    if (!e) {
      e = document.createElement('div'); e.id = 'bmcAmToast';
      e.style.cssText = 'position:fixed;left:50%;bottom:12%;transform:translateX(-50%);background:rgba(20,20,20,.92);color:#fff;padding:.8em 1.4em;border-radius:2em;z-index:99999;font-size:1.05em;box-shadow:0 2px 12px #000';
      document.body.appendChild(e);
    }
    e.textContent = t; e.style.display = t ? 'block' : 'none';
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  document.addEventListener('click', function (ev) {
    if (pass || busy) return;
    var b = ev.target.closest && ev.target.closest('#itemDetailPage .btnPlay, #itemDetailPage .btnResume');
    var api = window.ApiClient, id = itemId();
    if (!b || !api || !id) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); busy = true;
    var uid = api.getCurrentUserId();
    function go() { toast(''); busy = false; pass = true; try { b.click(); } finally { pass = false; } }
    api.getItem(uid, id).then(function (it) {
      if (!lacking(it) || it.Type === 'Series' || it.Type === 'Season' || it.Type === 'BoxSet') return go();
      toast('Daten werden abgerufen …');
      return api.ajax({ type: 'POST', url: api.getUrl('bmc/meta/ensure/' + id), dataType: 'json' }).then(function () {
        var n = 0;
        (function poll() {
          wait(2000).then(function () { if (window.__bmcFastClear) window.__bmcFastClear(); return api.getItem(uid, id); }).then(function (x) {
            if (!lacking(x) || ++n >= 10) { if (!lacking(x)) toast('Daten gefunden'); setTimeout(go, !lacking(x) ? 600 : 0); } else poll();
          }, go);
        })();
      }, go);
    }, go);
  }, true);
})();
