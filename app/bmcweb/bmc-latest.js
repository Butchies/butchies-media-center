/* Butchies: „Kürzlich hinzugefügt in Filme ›“ öffnet die Filme-Bibliothek, sortiert nach „Hinzugefügt am“ (neueste zuerst). */
(function () {
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a.sectionTitleTextButton[href*="#/movies?topParentId="]');
    if (!a) return;
    var m = /topParentId=([0-9a-f]+)/i.exec(a.getAttribute('href') || '');
    if (!m) return;
    var key = 'movies - ' + m[1], s = {};
    try { s = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { s = {}; }
    s.SortBy = ['DateCreated', 'SortName']; s.SortOrder = 'Descending'; s.StartIndex = 0;
    try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) {}
  }, true);
})();

/* Sammlungen: fehlende Filme der Reihe grau mit „Fehlt“, nicht anklickbar (IDs beginnen mit 94) */
(function () {
  var st = document.createElement('style');
  st.textContent = '.card[data-id^="94"] .cardImageContainer{filter:grayscale(1)!important;opacity:.4}' +
    '.card[data-id^="94"] .cardScalable::after{content:"Fehlt";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);' +
    'background:rgba(0,0,0,.75);color:#fff;font-weight:700;padding:.25em .8em;border-radius:1em;font-size:.9em;opacity:1;z-index:3}' +
    '.card[data-id^="94"] .cardOverlayContainer,.card[data-id^="94"] .cardOverlayButton,.card[data-id^="94"] .cardIndicators{display:none!important}' +
    '.card[data-id^="94"] .cardText{opacity:.55}';
  (document.head || document.documentElement).appendChild(st);
  document.addEventListener('click', function (e) {
    var c = e.target && e.target.closest && e.target.closest('.card[data-id^="94"]');
    if (c) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
})();
