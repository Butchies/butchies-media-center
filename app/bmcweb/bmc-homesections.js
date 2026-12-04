/* Butchies Media Center: zusätzliche Startseiten-Bereiche wie bei Emby –
   „Kürzlich veröffentlichte Filme“, „Kürzlich veröffentlichte Episoden“, „Sammlungen“, „Wiedergabelisten“, „Läuft gerade“.
   Sie erscheinen in Einstellungen → Startseite in den Auswahllisten der Startseitenbereiche und werden auf der Startseite
   in der gewählten Reihenfolge angezeigt. Leere Bereiche bleiben unsichtbar. Eigener Code. */
(function () {
  var TYPES = {
    bmcRecentMovies:   { label: 'Kürzlich veröffentlichte Filme',    q: { IncludeItemTypes: 'Movie', SortBy: 'PremiereDate,ProductionYear,SortName', SortOrder: 'Descending' } },
    bmcRecentEpisodes: { label: 'Kürzlich veröffentlichte Episoden', q: { IncludeItemTypes: 'Episode', SortBy: 'PremiereDate,ProductionYear,SortName', SortOrder: 'Descending' } },
    bmcCollections:    { label: 'Sammlungen',                        q: { IncludeItemTypes: 'BoxSet', SortBy: 'SortName' }, limit: 10, more: 'boxsets' },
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

  // Karte im selben Aufbau wie die Originalkarten der Jellyfin-Startseite („Zuletzt hinzugefügt“ usw.), damit beim
  // Darüberfahren dieselben Knöpfe erscheinen (Abspielen, Als gesehen markieren, Favorit, Mehr) und alles funktioniert.
  function card(it, idx) {
    var api = window.ApiClient, sid = api.serverId ? api.serverId() : (it.ServerId || '');
    var id = esc(it.Id), type = esc(it.Type), href = '#/details?id=' + encodeURIComponent(it.Id) + '&amp;serverId=' + esc(sid);
    var ud = it.UserData || {};
    var tag = it.ImageTags && it.ImageTags.Primary, img = '';
    if (tag) img = ' style="background-image:url(&quot;' + esc(api.getImageUrl(it.Id, { type: 'Primary', tag: tag, maxHeight: 420, quality: 96 })) + '&quot;)"';
    var title, sub;
    if (it.Type === 'Episode') {
      title = it.SeriesName || it.Name;
      sub = (it.ParentIndexNumber != null ? 'S' + it.ParentIndexNumber : '') + (it.IndexNumber != null ? 'E' + it.IndexNumber : '') + (it.Name ? ' ' + it.Name : '');
    } else { title = it.Name; sub = it.ProductionYear || ''; }
    var ind = '';   // Gesehen-Haken bzw. Zähler ungesehener Folgen oben rechts
    if (ud.Played) ind = '<div class="cardIndicators"><div class="playedIndicator indicator"><span class="material-icons indicatorIcon check" aria-hidden="true"></span></div></div>';
    else if (ud.UnplayedItemCount > 0) ind = '<div class="cardIndicators"><div class="countIndicator indicator">' + esc(ud.UnplayedItemCount) + '</div></div>';
    var prog = '';  // Fortschrittsbalken bei angefangenen Filmen
    if (ud.PlaybackPositionTicks > 0 && it.RunTimeTicks > 0)
      prog = '<div class="innerCardFooter fullInnerCardFooter innerCardFooterClear"><div class="itemProgressBar"><div class="itemProgressBarForeground" style="width:' +
        Math.min(100, Math.round(ud.PlaybackPositionTicks / it.RunTimeTicks * 100)) + '%"></div></div></div>';
    var common = ' data-id="' + id + '" data-serverid="' + esc(sid) + '" data-itemtype="' + type + '"';
    return '<div data-index="' + idx + '" data-isfolder="false" data-serverid="' + esc(sid) + '" data-id="' + id + '" data-type="' + type + '"' +
      ' data-mediatype="' + esc(it.MediaType || 'Video') + '" data-context="home" class="card overflowPortraitCard card-hoverable card-withuserdata">' +
      '<div class="cardBox cardBox-bottompadded"><div class="cardScalable"><div class="cardPadder cardPadder-overflowPortrait"></div>' +
      '<a href="' + href + '" data-action="link" class="cardImageContainer coveredImage cardContent itemAction" aria-label="' + esc(title) + '" role="img"' + img + '>' + ind + '</a>' +
      '<div class="cardOverlayContainer itemAction" data-action="link">' +
      '<button is="paper-icon-button-light" class="cardOverlayButton cardOverlayButton-hover itemAction paper-icon-button-light cardOverlayFab-primary" data-action="resume" title="Abspielen"><span class="material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover play_arrow" aria-hidden="true"></span></button>' +
      '<div class="cardOverlayButton-br flex">' +
      '<button is="emby-playstatebutton" type="button" data-action="none" class="cardOverlayButton cardOverlayButton-hover itemAction paper-icon-button-light emby-button"' + common + ' data-played="' + (ud.Played ? 'true' : 'false') + '" title="Als gesehen markieren"><span class="material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover check playstatebutton-icon-' + (ud.Played ? 'played' : 'unplayed') + '" aria-hidden="true"></span></button>' +
      '<button is="emby-ratingbutton" type="button" data-action="none" class="cardOverlayButton cardOverlayButton-hover itemAction paper-icon-button-light emby-button"' + common + ' data-likes="" data-isfavorite="' + (ud.IsFavorite ? 'true' : 'false') + '" title="Zu Favoriten hinzufügen"><span class="material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover favorite" aria-hidden="true"></span></button>' +
      '<button is="paper-icon-button-light" class="cardOverlayButton cardOverlayButton-hover itemAction paper-icon-button-light" data-action="menu" title="Mehr"><span class="material-icons cardOverlayButtonIcon cardOverlayButtonIcon-hover more_vert" aria-hidden="true"></span></button>' +
      '</div></div>' + prog + '</div>' +
      '<div class="cardText cardTextCentered cardText-first"><bdi><a href="' + href + '" data-id="' + id + '" data-serverid="' + esc(sid) + '" data-type="' + type + '" data-isfolder="false" class="itemAction textActionButton" title="' + esc(title) + '" data-action="link">' + esc(title) + '</a></bdi></div>' +
      '<div class="cardText cardTextCentered cardText-secondary"><bdi>' + esc(sub) + '</bdi></div></div></div>';
  }

  function fill(host, key) {
    var api = window.ApiClient, def = TYPES[key];
    host.setAttribute('data-bmc', key);
    host.classList.add('emby-scroller-container');   // vor dem Einsetzen der Karten (sonst überspringt Jellyfins Element-Aktivierung die Änderung)
    var req;
    if (def.sessions) {
      req = api.getJSON(api.getUrl('Sessions')).then(function (list) {
        var seen = {};
        return (list || []).map(function (s) { return s.NowPlayingItem; }).filter(function (i) {
          if (!i || seen[i.Id]) return false; seen[i.Id] = 1; return true; });
      });
    } else {
      var q = { Recursive: true, Limit: def.limit || 24, Fields: 'ProductionYear,PremiereDate', ImageTypeLimit: 1, EnableImageTypes: 'Primary', EnableUserData: true };
      Object.keys(def.q).forEach(function (k) { q[k] = def.q[k]; });
      if (/PremiereDate/.test(def.q.SortBy || '')) q.MaxPremiereDate = new Date().toISOString().slice(0, 10);   // „kürzlich veröffentlicht“: nichts aus der Zukunft
      req = api.getItems(api.getCurrentUserId(), q).then(function (r) { return r.Items || []; });
    }
    if (def.more != null) {
      var rq = req;
      req = api.getJSON(api.getUrl('Users/' + api.getCurrentUserId() + '/Views')).then(function (v) {
        var lib = ((v && v.Items) || []).filter(function (x) { return x.CollectionType === def.more; })[0];
        def.moreHref = lib ? '#/boxsets?topParentId=' + lib.Id + '&collectionType=boxsets' : '';   // = Menüpunkt „Sammlungen“
      }, function () { def.moreHref = ''; }).then(function () { return rq; });
    }
    req.then(function (items) {
      if (!items.length) { host.innerHTML = ''; return; }   // leer: nichts anzeigen
      var head = '<h2 class="sectionTitle sectionTitle-cards">' + esc(def.label) + '</h2>';
      if (def.more != null && def.moreHref) {   // Überschrift mit Pfeil wie bei „Kürzlich hinzugefügt in …“ → öffnet die ganze Liste
        head = '<a is="emby-linkbutton" href="' + esc(def.moreHref) + '" class="more button-flat button-flat-mini sectionTitleTextButton">' + head +
          '<span class="material-icons chevron_right" aria-hidden="true"></span></a>';
      }
      host.innerHTML =
        '<div class="sectionTitleContainer sectionTitleContainer-cards padded-left">' + head + '</div>' +
        '<div is="emby-scrollbuttons" class="emby-scrollbuttons padded-right"><button type="button" is="paper-icon-button-light" data-ripple="false" data-direction="left" title="Zurück" class="emby-scrollbuttons-button paper-icon-button-light"><span class="material-icons chevron_left" aria-hidden="true"></span></button><button type="button" is="paper-icon-button-light" data-ripple="false" data-direction="right" title="Weiter" class="emby-scrollbuttons-button paper-icon-button-light"><span class="material-icons chevron_right" aria-hidden="true"></span></button></div>' +
        '<div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale" data-centerfocus="true">' +
        '<div is="emby-itemscontainer" class="itemsContainer scrollSlider focuscontainer-x">' + items.map(card).join('') + '</div></div>';
      // Jellyfins eigene Elemente (Knöpfe, Pfeile, Reihe) aktivieren – sonst reagieren Favorit/Gesehen/Abspielen nicht
      try { if (window.CustomElements && window.CustomElements.upgradeSubtree) window.CustomElements.upgradeSubtree(host); } catch (e) { /* ältere Oberfläche */ }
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
