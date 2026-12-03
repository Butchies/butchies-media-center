/* Butchies Media Center: Links unter den ID-Feldern (IMDb, TheMovieDb, TheTVDB) in „Identifizieren“
   und „Metadaten bearbeiten“. Leeres Feld → Suche auf der Seite mit dem Namen (dort die Nummer
   ablesen), ausgefülltes Feld → direkt zur Seite des Films/der Serie. Eigener Code. */
(function () {
  var SITES = {
    imdb: { home: 'https://www.imdb.com', search: 'https://www.imdb.com/find/?q=',
            page: function (id) { return /^tt\d+$/.test(id) ? 'https://www.imdb.com/title/' + id + '/' : null; } },
    tmdb: { home: 'https://www.themoviedb.org', search: 'https://www.themoviedb.org/search?query=',
            page: function (id, type) { return /^\d+$/.test(id) ? 'https://www.themoviedb.org/' + (type === 'tv' ? 'tv/' : 'movie/') + id : null; } },
    tvdb: { home: 'https://www.thetvdb.com', search: 'https://www.thetvdb.com/search?query=',
            page: function (id, type) { return /^\d+$/.test(id) ? 'https://www.thetvdb.com/dereferrer/' + (type === 'tv' ? 'series/' : 'movie/') + id : null; } }
  };
  var typeCache = {};

  function itemType() {
    var m = /[?&]id=([0-9a-f]{32})/i.exec(location.hash || '');
    if (!m || !window.ApiClient) return 'movie';
    var id = m[1];
    if (!typeCache[id]) {
      typeCache[id] = 'movie';
      try {
        window.ApiClient.getItem(window.ApiClient.getCurrentUserId(), id).then(function (it) {
          typeCache[id] = /Series|Season|Episode/.test(it.Type) ? 'tv' : 'movie'; refreshAll();
        });
      } catch (e) { /* ohne Typ: Film */ }
    }
    return typeCache[id];
  }

  function siteOf(input) {
    var k = (input.getAttribute('data-providerkey') || input.id || '').toLowerCase();
    if (k.indexOf('imdb') >= 0) return 'imdb';
    if (k.indexOf('tmdb') >= 0 || k.indexOf('moviedb') >= 0) return 'tmdb';
    if (k.indexOf('tvdb') >= 0) return 'tvdb';
    return null;
  }

  function nameFor(input) {
    var root = input.closest('.dialog, form, .page') || document;
    var n = root.querySelector('#txtLookupName, #txtName');
    return n && n.value ? n.value.trim() : '';
  }

  function refresh(input, a) {
    var s = SITES[siteOf(input)], id = (input.value || '').trim(), name = nameFor(input);
    var url = (id && s.page(id, itemType())) || (name ? s.search + encodeURIComponent(name) : s.home);
    a.href = url;
    a.textContent = url.length > 70 ? url.slice(0, 67) + '…' : url;
  }

  function refreshAll() {
    var inputs = document.querySelectorAll('input[data-bmc-link]');
    for (var i = 0; i < inputs.length; i++) {
      var a = document.getElementById(inputs[i].getAttribute('data-bmc-link'));
      if (a) refresh(inputs[i], a);
    }
  }

  var n = 0;
  function scan() {
    var inputs = document.querySelectorAll('input.txtLookupId, input[data-providerkey], #txtImdb, #txtTmdb, #txtTvdb');
    for (var i = 0; i < inputs.length; i++) {
      var input = inputs[i];
      if (input.hasAttribute('data-bmc-link') || !siteOf(input)) continue;
      var a = document.createElement('a');
      a.id = 'bmcLink' + (++n);
      a.className = 'bmc-idlink';
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      input.setAttribute('data-bmc-link', a.id);
      var box = input.closest('.inputContainer') || input.parentNode;
      box.appendChild(a);
      refresh(input, a);
      input.addEventListener('input', refreshAll);
    }
    var names = document.querySelectorAll('#txtLookupName:not([data-bmc-name]), #txtName:not([data-bmc-name])');
    for (var j = 0; j < names.length; j++) {
      names[j].setAttribute('data-bmc-name', '1');
      names[j].addEventListener('input', refreshAll);
    }
  }

  var st = document.createElement('style');
  st.textContent = '.bmc-idlink{display:inline-block;margin-top:.35em;font-size:.85em;font-weight:600;' +
                   'color:#3b9cff!important;text-decoration:none;word-break:break-all}.bmc-idlink:hover{text-decoration:underline}';
  (document.head || document.documentElement).appendChild(st);
  new MutationObserver(function () { scan(); }).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();

/* „Kürzlich hinzugefügt in …“ (Startseite): der Pfeil öffnet die Liste der Filme/Serien (Reiter 1) statt „Vorschläge“. Eigener Code. */
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('.homePage a[href*="collectionType="][href*="tab=1"]') : null;
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (!/#\/(movies|tv)\?/.test(h)) return;
    e.preventDefault(); e.stopPropagation();
    location.hash = h.replace(/([?&])tab=1\b/, '$1tab=0');
  }, true);
})();
