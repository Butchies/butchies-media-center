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
