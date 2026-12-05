/* Butchies Media Center: Abschnitt „Über“ (Genres, Studios) am Ende der Film-/Serienseite wie bei Emby. Eigener Code. */
(function () {
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function itemId() { var m = /[?&]id=([0-9a-f-]{32,36})/i.exec(location.hash); return m && m[1]; }
  var last = '';
  function about(page, it) {
    if (!document.documentElement.classList.contains('bmc-abyss')) return; /* nur im Design Abyss */
    if (page.querySelector('.bmcAbout')) return;
    var rows = [];
    if (it.Genres && it.Genres.length) rows.push(['Genres', it.Genres.join(', ')]);
    if (it.Studios && it.Studios.length) rows.push(['Studios', it.Studios.map(function (s) { return s.Name; }).join(', ')]);
    if (!rows.length) return;
    var d = document.createElement('div'); d.className = 'bmcAbout padded-left padded-right';
    d.innerHTML = '<h2>Über</h2><dl>' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>';
    var tgt = page.querySelector('.detailPageSecondaryContainer'); if (tgt) tgt.appendChild(d);
  }
  setInterval(function () {
    try {
      var page = document.querySelector('#itemDetailPage:not(.hide)'), api = window.ApiClient, id = itemId();
      if (!page || !api || !id || !/#\/details/i.test(location.hash)) { last = ''; return; }
      if (last === id) return; last = id;
      var ab = page.querySelector('.bmcAbout'); if (ab) ab.remove();
      api.getItem(api.getCurrentUserId(), id).then(function (it) {
        if (itemId() !== id) return;
        about(page, it);
      });
    } catch (e) {}
  }, 700);
})();
