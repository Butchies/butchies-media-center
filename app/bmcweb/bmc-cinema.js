/* Butchies Kino-Design: Startseite als Kinosaal mit Kinofoyer (neueste Filme nach Premierendatum).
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
      Limit: 10, ImageTypeLimit: 1, EnableImageTypes: 'Primary', Fields: 'PremiereDate'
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
    if (!items.length) { root.appendChild(el('div', 'kino-sub', 'Noch keine Filme in der Bibliothek.')); document.body.appendChild(root); shown = true; return; }

    var idx = 0, n = items.length;
    var bühne = el('div', 'kino-carousel');
    var pfeilL = el('button', 'kino-arrow kino-arrow-l', '‹'), pfeilR = el('button', 'kino-arrow kino-arrow-r', '›');
    pfeilL.setAttribute('aria-label', 'Vorheriger Film'); pfeilR.setAttribute('aria-label', 'Nächster Film');
    var slots = [];
    for (var k = 0; k < 5; k++) { var sl = el('div', 'kino-slot kino-slot-' + (k - 2)); slots.push(sl); bühne.appendChild(sl); }
    var info = el('div', 'kino-info');
    var titel = el('div', 'kino-title'), meta = el('div', 'kino-meta'), los = el('button', 'kino-play', 'Film ansehen');
    info.appendChild(titel); info.appendChild(meta); info.appendChild(los);

    function karte(it) {
      var p = el('div', 'kino-poster');
      if (it.ImageTags && it.ImageTags.Primary) {
        var img = document.createElement('img');
        img.alt = it.Name || '';
        img.src = window.ApiClient.getImageUrl(it.Id, { type: 'Primary', maxHeight: 800, tag: it.ImageTags.Primary });
        p.appendChild(img);
      } else { p.appendChild(el('div', 'kino-noimg', it.Name || '')); }
      return p;
    }
    function zeigen() {
      for (var k = 0; k < 5; k++) {
        var off = k - 2, slot = slots[k];
        slot.innerHTML = '';
        if (n === 1 && off !== 0) continue;
        var it = items[((idx + off) % n + n) % n];
        var c = karte(it);
        (function (o, item) {
          c.addEventListener('click', function () { if (o === 0) vorhang(item); else { idx = ((idx + o) % n + n) % n; zeigen(); } });
        })(off, it);
        slot.appendChild(c);
      }
      var cur = items[idx];
      titel.textContent = cur.Name || '';
      var jahr = cur.PremiereDate ? new Date(cur.PremiereDate).getFullYear() : (cur.ProductionYear || '');
      meta.textContent = (jahr ? jahr + '  ·  ' : '') + (idx + 1) + ' / ' + n;
    }
    function weiter(d) { idx = ((idx + d) % n + n) % n; zeigen(); }
    pfeilL.addEventListener('click', function () { weiter(-1); });
    pfeilR.addEventListener('click', function () { weiter(1); });
    los.addEventListener('click', function () { vorhang(items[idx]); });
    root.tabIndex = -1;
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') weiter(-1); else if (e.key === 'ArrowRight') weiter(1); else if (e.key === 'Enter') vorhang(items[idx]);
    });
    bühne.appendChild(pfeilL); bühne.appendChild(pfeilR);
    root.appendChild(bühne); root.appendChild(info);
    document.body.appendChild(root);
    document.documentElement.classList.add('bmc-kino-home');
    zeigen();
    try { root.focus(); } catch (e) { /* egal */ }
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
