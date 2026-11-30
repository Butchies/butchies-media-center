/* Butchies Media Center: zusätzliche Startseiten-Bereiche wie bei Emby –
   „Kürzlich veröffentlichte Filme“, „Kürzlich veröffentlichte Episoden“, „Kollektionen“, „Wiedergabelisten“, „Läuft gerade“.
   Sie erscheinen in Einstellungen → Startseite in den Auswahllisten der Startseitenbereiche und werden auf der Startseite
   in der gewählten Reihenfolge angezeigt. Leere Bereiche bleiben unsichtbar. Eigener Code. */
(function () {
  var TYPES = {
    bmcRecentMovies:   { label: 'Kürzlich veröffentlichte Filme',    q: { IncludeItemTypes: 'Movie', SortBy: 'PremiereDate,ProductionYear,SortName', SortOrder: 'Descending' } },
    bmcRecentEpisodes: { label: 'Kürzlich veröffentlichte Episoden', q: { IncludeItemTypes: 'Episode', SortBy: 'PremiereDate,ProductionYear,SortName', SortOrder: 'Descending' } },
    bmcCollections:    { label: 'Kollektionen',                      q: { IncludeItemTypes: 'BoxSet', SortBy: 'SortName' } },
    bmcPlaylists:      { label: 'Wiedergabelisten',                  q: { IncludeItemTypes: 'Playlist', SortBy: 'SortName' } },
    bmcNowPlaying:     { label: 'Läuft gerade',                      sessions: true }
  };

  var css = document.createElement('style');
  css.textContent =
    '.bmcSec h2{margin:1.2em 0 .6em}' +
    '.bmcSec .bmcScroll{display:flex;gap:.8em;overflow-x:auto;padding:.2em 3.3% 1em;scrollbar-width:thin}' +
    '.bmcSec .bmcCard{flex:0 0 11.5em;width:11.5em;color:inherit;text-decoration:none}' +
    '.bmcSec .bmcPoster{aspect-ratio:2/3;border-radius:.5em;background:rgba(255,255,255,.08) center/cover no-repeat}' +
    '.bmcSec .bmcT{margin-top:.4em;font-size:.95em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.bmcSec .bmcS{font-size:.8em;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
  document.head.appendChild(css);

  var prefs = null, prefsAt = 0;
  function getPrefs() {
    var api = window.ApiClient;
    if (!api) return Promise.resolve({});
    if (prefs && Date.now() - prefsAt < 4000) return Promise.resolve(prefs);
    return api.getDisplayPreferences('usersettings', api.getCurrentUserId(), 'emby').then(function (d) {
      prefs = (d && d.CustomPrefs) || {}; prefsAt = Date.now(); return prefs;
    }, function () { return {}; });
  }

  // ---------- Einstellungen → Startseite: Auswahllisten ergänzen
  function patchSelects() {
    for (var n = 1; n <= 10; n++) {
      var sel = document.getElementById('selectHomeSection' + n);
      if (!sel || sel.getAttribute('data-bmc') === '1') continue;
      sel.setAttribute('data-bmc', '1');
      var none = sel.querySelector('option[value="none"]');
      Object.keys(TYPES).forEach(function (k) {
        var o = document.createElement('option'); o.value = k; o.textContent = TYPES[k].label;
        sel.insertBefore(o, none);
      });
      (function (s, idx) {
        invalidate();
        getPrefs().then(function (p) {
          var v = p['homesection' + (idx - 1)];
          if (v && TYPES[v]) s.value = v;
        });
      })(sel, n);
    }
  }
  function invalidate() { prefs = null; }

  // ---------- Startseite: Bereiche zeichnen
  function card(it) {
    var api = window.ApiClient, a = document.createElement('a');
    a.className = 'bmcCard'; a.href = '#/details?id=' + it.Id;
    var p = document.createElement('div'); p.className = 'bmcPoster';
    var tag = it.ImageTags && it.ImageTags.Primary;
    if (tag) p.style.backgroundImage = 'url("' + api.getImageUrl(it.Id, { type: 'Primary', tag: tag, maxHeight: 420 }) + '")';
    var t = document.createElement('div'); t.className = 'bmcT';
    var s = document.createElement('div'); s.className = 'bmcS';
    if (it.Type === 'Episode') {
      t.textContent = it.SeriesName || it.Name;
      s.textContent = (it.ParentIndexNumber != null ? 'S' + it.ParentIndexNumber : '') + (it.IndexNumber != null ? 'E' + it.IndexNumber : '') + (it.Name ? ' ' + it.Name : '');
    } else {
      t.textContent = it.Name; s.textContent = it.ProductionYear || '';
    }
    a.title = t.textContent; a.appendChild(p); a.appendChild(t); a.appendChild(s);
    return a;
  }

  function fill(host, key) {
    var api = window.ApiClient, def = TYPES[key];
    host.setAttribute('data-bmc', key);
    var req;
    if (def.sessions) {
      req = api.getJSON(api.getUrl('Sessions')).then(function (list) {
        var seen = {};
        return (list || []).map(function (s) { return s.NowPlayingItem; }).filter(function (i) {
          if (!i || seen[i.Id]) return false; seen[i.Id] = 1; return true; });
      });
    } else {
      var q = { Recursive: true, Limit: 24, Fields: 'ProductionYear,PremiereDate', ImageTypeLimit: 1, EnableImageTypes: 'Primary' };
      Object.keys(def.q).forEach(function (k) { q[k] = def.q[k]; });
      req = api.getItems(api.getCurrentUserId(), q).then(function (r) { return r.Items || []; });
    }
    req.then(function (items) {
      if (!items.length) { host.innerHTML = ''; return; }   // leer: nichts anzeigen
      var box = document.createElement('div'); box.className = 'bmcSec';
      var h = document.createElement('h2'); h.className = 'sectionTitle sectionTitle-cards padded-left'; h.textContent = def.label;
      var sc = document.createElement('div'); sc.className = 'bmcScroll';
      items.forEach(function (it) { sc.appendChild(card(it)); });
      box.appendChild(h); box.appendChild(sc);
      host.innerHTML = ''; host.appendChild(box);
    }, function () { host.innerHTML = ''; });
  }

  function patchHome() {
    var cont = document.querySelector('.homeSectionsContainer');
    if (!cont) return;
    var need = [];
    for (var i = 0; i < 10; i++) {
      var host = cont.querySelector('.section' + i);
      if (host && !host.getAttribute('data-bmc')) need.push([host, i]);
    }
    if (!need.length) return;
    getPrefs().then(function (p) {
      need.forEach(function (x) {
        var v = p['homesection' + x[1]];
        if (x[0].getAttribute('data-bmc')) return;
        if (v && TYPES[v]) fill(x[0], v); else x[0].setAttribute('data-bmc', '0');
      });
    });
  }

  setInterval(function () {
    var h = location.hash || '';
    if (/#\/(mypreferenceshome|settings\/homescreen)/i.test(h)) patchSelects();
    else if (/^#\/(home|$)|^#\/home/i.test(h) || h === '' || h === '#/') patchHome();
  }, 1000);
})();
