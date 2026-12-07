/* Butchies Kino-Design: Startseite als Kinosaal mit Posterwand (neueste Filme nach Premierendatum).
   Klick auf ein Poster: roter Samtvorhang öffnet sich, danach geht es zum Film.
   Wird von bmc-themes.js erst geladen, wenn das Design „Kino“ gewählt ist. Die Gestaltung steht in bmc-kino.css. */
(function () {
  if (window.__bmcKinoDesign) return;
  window.__bmcKinoDesign = true;

  var root = null, busy = false, shown = false;

  function isKino() { return document.documentElement.classList.contains('bmc-kino'); }
  function isHome() { var h = location.hash; return h === '' || h === '#' || h === '#/' || /^#\/home(\.html)?(\?|$)/.test(h); }

  function neueste() {
    var api = window.ApiClient;
    if (!api || !api.getCurrentUserId()) return Promise.resolve([]);
    return api.getItems(api.getCurrentUserId(), {
      IncludeItemTypes: 'Movie', Recursive: true, SortBy: 'PremiereDate,ProductionYear', SortOrder: 'Descending',
      Limit: 18, ImageTypeLimit: 1, EnableImageTypes: 'Primary', Fields: 'PremiereDate'
    }).then(function (r) { return r.Items || []; }, function () { return []; });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function entfernen() {
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = null; shown = false;
    document.documentElement.classList.remove('bmc-kino-home');
  }

  function zumFilm(item) {
    location.hash = '#/details?id=' + item.Id;
  }

  function vorhang(item) {
    if (busy) return;
    busy = true;
    var stage = el('div', 'kino-stage');
    var l = el('div', 'kino-curtain kino-curtain-l'), r = el('div', 'kino-curtain kino-curtain-r');
    var titel = el('div', 'kino-stage-title', item.Name || '');
    stage.appendChild(titel); stage.appendChild(l); stage.appendChild(r);
    document.body.appendChild(stage);
    // zuerst geschlossen sichtbar, dann öffnen
    setTimeout(function () { stage.classList.add('open'); }, 450);
    setTimeout(function () { zumFilm(item); }, 2300);
    setTimeout(function () {
      stage.classList.add('weg');
      setTimeout(function () { if (stage.parentNode) stage.parentNode.removeChild(stage); busy = false; }, 600);
    }, 2700);
  }

  function aufbauen(items) {
    entfernen();
    root = el('div', 'kino-home');
    var kopf = el('div', 'kino-head');
    kopf.appendChild(el('h1', '', 'KINO'));
    kopf.appendChild(el('div', 'kino-sub', 'Neueste Filme'));
    root.appendChild(kopf);
    var wand = el('div', 'kino-wall');
    items.forEach(function (it) {
      var p = el('div', 'kino-poster');
      p.tabIndex = 0;
      if (it.ImageTags && it.ImageTags.Primary) {
        var img = document.createElement('img');
        img.loading = 'lazy';
        img.alt = it.Name || '';
        img.src = window.ApiClient.getImageUrl(it.Id, { type: 'Primary', maxHeight: 600, tag: it.ImageTags.Primary });
        p.appendChild(img);
      }
      p.appendChild(el('div', 'kino-name', it.Name || ''));
      p.addEventListener('click', function () { vorhang(it); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter') vorhang(it); });
      wand.appendChild(p);
    });
    if (!items.length) wand.appendChild(el('div', 'kino-sub', 'Noch keine Filme in der Bibliothek.'));
    root.appendChild(wand);
    document.body.appendChild(root);
    document.documentElement.classList.add('bmc-kino-home');
    shown = true;
  }

  function pruefen() {
    if (!isKino() || !isHome()) { if (shown) entfernen(); return; }
    if (shown || busy) return;
    shown = true;   // Doppelstart verhindern, während die Filme laden
    neueste().then(function (items) {
      if (isKino() && isHome()) aufbauen(items); else shown = false;
    });
  }

  new MutationObserver(pruefen).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('hashchange', pruefen);
  setInterval(pruefen, 1500);
  pruefen();
})();
