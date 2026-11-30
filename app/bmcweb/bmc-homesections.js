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

  // ---------- Startseite: Bereiche zeichnen (gleicher Aufbau wie „Weiterschauen“ → Pfeile statt Rollbalken)
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function card(it) {
    var api = window.ApiClient, href = '#/details?id=' + encodeURIComponent(it.Id);
    var tag = it.ImageTags && it.ImageTags.Primary, img = '';
    if (tag) img = ' style="background-image:url(&quot;' + esc(api.getImageUrl(it.Id, { type: 'Primary', tag: tag, maxHeight: 420 })) + '&quot;)"';
    var title, sub;
    if (it.Type === 'Episode') {
      title = it.SeriesName || it.Name;
      sub = (it.ParentIndexNumber != null ? 'S' + it.ParentIndexNumber : '') + (it.IndexNumber != null ? 'E' + it.IndexNumber : '') + (it.Name ? ' ' + it.Name : '');
    } else { title = it.Name; sub = it.ProductionYear || ''; }
    return '<div class="card overflowPortraitCard card-hoverable"><div class="cardBox cardBox-bottompadded"><div class="cardScalable">' +
      '<div class="cardPadder cardPadder-overflowPortrait"></div>' +
      '<a class="cardImageContainer coveredImage cardContent" href="' + href + '"' + img + ' aria-label="' + esc(title) + '"></a></div>' +
      '<div class="cardText cardText-first"><bdi><a class="textActionButton" href="' + href + '">' + esc(title) + '</a></bdi></div>' +
      '<div class="cardText cardText-secondary"><bdi>' + esc(sub) + '</bdi></div></div></div>';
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
      host.innerHTML =
        '<div class="sectionTitleContainer sectionTitleContainer-cards"><h2 class="sectionTitle sectionTitle-cards padded-left">' + esc(def.label) + '</h2></div>' +
        '<div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale" data-centerfocus="true">' +
        '<div is="emby-itemscontainer" class="itemsContainer scrollSlider focuscontainer-x">' + items.map(card).join('') + '</div></div>';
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
