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

  function fill(host, key, defIn) {
    var api = window.ApiClient, def = defIn || TYPES[key];
    host.setAttribute('data-bmc', key);
    if (defIn && defIn.cardOffset != null) host.style.setProperty('--bmc-adj', String(window.bmcCardAdjust ? window.bmcCardAdjust(defIn.cardOffset) : 0));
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
    if (def.href) def.moreHref = def.href;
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
      if ((def.more != null || def.href) && def.moreHref) {   // Überschrift mit Pfeil wie bei „Kürzlich hinzugefügt in …“ → öffnet die ganze Liste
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
    Promise.all([getPrefs(), getCfg()]).then(function (r) {
      var p = r[0], cfg = r[1];
      need.forEach(function (x) {
        var v = p['homesection' + x[1]];
        if (x[0].getAttribute('data-bmc')) return;
        if (v === 'bmcDyn' && cfg[x[1]]) fill(x[0], 'dyn' + x[1], dynDef(cfg[x[1]]));
        else if (v && TYPES[v]) fill(x[0], v); else x[0].setAttribute('data-bmc', '0');
      });
    });
  }


  // ---------- Eigene Bereiche (Emby-Editor): Einstellung liegt in eigener Anzeige-Einstellung „bmchome“ (Liste, Index = Platz)
  var cfgCache = null, cfgAt = 0;
  function getCfg() {
    var api = window.ApiClient;
    if (!api) return Promise.resolve([]);
    if (cfgCache && Date.now() - cfgAt < 4000) return Promise.resolve(cfgCache);
    return api.getDisplayPreferences('bmchome', api.getCurrentUserId(), 'emby').then(function (d) {
      var l = []; try { l = JSON.parse((d && d.CustomPrefs && d.CustomPrefs.cfg) || '[]'); } catch (e) { l = []; }
      cfgCache = Array.isArray(l) ? l : []; cfgAt = Date.now(); return cfgCache;
    }, function () { return []; });
  }
  function saveCfg(list) {
    var api = window.ApiClient;
    return api.getDisplayPreferences('bmchome', api.getCurrentUserId(), 'emby').then(function (d) {
      d = d || {}; d.CustomPrefs = d.CustomPrefs || {}; d.CustomPrefs.cfg = JSON.stringify(list);
      cfgCache = list; cfgAt = Date.now();
      return api.updateDisplayPreferences('bmchome', d, api.getCurrentUserId(), 'emby');
    });
  }
  var BUILTIN = [
    ['smalllibrarytiles', 'Meine Medien'], ['librarybuttons', 'Meine Medien (klein)'], ['resume', 'Weiterschauen'],
    ['resumeaudio', 'Musik weiterhören'], ['resumebook', 'Bücher weiterlesen'], ['nextup', 'Nächste Folge']
  ];
  var LIBKIND = { movies: ['Movie', 'movies'], tvshows: ['Series', 'tvshows'], music: ['MusicAlbum', 'music'], boxsets: ['BoxSet', 'boxsets'] };
  var KINDS = [['Movie', 'Filme'], ['Series', 'Serien'], ['Episode', 'Folgen'], ['MusicAlbum', 'Musikalben'], ['BoxSet', 'Sammlungen'], ['Playlist', 'Wiedergabelisten']];
  var SORTS = [['DateCreated', 'Hinzugefügt am'], ['PremiereDate', 'Erscheinungsdatum'], ['SortName', 'Name'], ['CommunityRating', 'Bewertung'], ['Random', 'Zufällig']];
  var FILTERS = [['', 'Alle'], ['IsFavorite', 'Favoriten'], ['IsUnplayed', 'Ungesehen'], ['IsPlayed', 'Gesehen']];
  var SIZE_OPTS = [['', 'Wie Gerät'], ['3', 'Extra klein'], ['2', 'Kleiner'], ['1', 'Klein'], ['-1', 'Groß'], ['-2', 'Größer'], ['-3', 'Extragroß']];
  function nameOf(e) {
    if (e.mode === 'latest' && e.title) return e.title.replace(/^(Kürzlich hinzugefügt in )(.+)$/, function (m, a, b) { return a + (LIBDE[b.trim().toLowerCase()] || b); });
    if (e.k !== 'bmcDyn') { for (var i = 0; i < BUILTIN.length; i++) if (BUILTIN[i][0] === e.k) return BUILTIN[i][1]; return e.k; }
    return e.title || 'Dynamische Medien';
  }
  var LIBDE = { movie: 'Filme', movies: 'Filme', series: 'Serien', 'tv shows': 'Serien', tv: 'Serien', music: 'Musik' };
  function latestTitle(name) { return 'Kürzlich hinzugefügt in ' + (LIBDE[String(name).trim().toLowerCase()] || name); }
  function dynDef(e) {
    var q = { Recursive: true };
    if (e.mode === 'latest') {
      var lk = LIBKIND[e.ctype] || ['Movie', 'movies'];
      e.title = (e.title || '').replace(/^(Kürzlich hinzugefügt in )(.+)$/, function (m, a, b) { return a + (LIBDE[b.trim().toLowerCase()] || b); });
      q.IncludeItemTypes = lk[0]; q.ParentId = e.parent; q.SortBy = 'DateCreated,SortName'; q.SortOrder = 'Descending';
      return { label: e.title, q: q, limit: 16, cardOffset: e.size === '' || e.size == null ? null : parseInt(e.size, 10),
               href: '#/' + (lk[1] === 'tvshows' ? 'tv' : lk[1]) + '?topParentId=' + e.parent + '&collectionType=' + lk[1] };
    }
    if (e.mode === 'container') { q.ParentId = e.container; delete q.Recursive; }
    else {
      q.IncludeItemTypes = e.itemType || 'Movie';
      if (e.parent) q.ParentId = e.parent;
      if (e.genre) q.Genres = e.genre;
      if (e.filter) q[e.filter] = true; // Filters wird unten gesetzt
      q.SortBy = (e.sortBy || 'DateCreated') + ((e.sortBy === 'SortName' || e.sortBy === 'Random') ? '' : ',SortName');
      q.SortOrder = e.sortBy === 'SortName' ? 'Ascending' : 'Descending';
      if (e.sortBy === 'Random') q.SortOrder = 'Ascending';
    }
    if (e.filter && e.mode !== 'container') { delete q[e.filter]; q.Filters = e.filter; }
    return { label: e.title || 'Dynamische Medien', q: q, limit: e.limit || 24, cardOffset: e.size === '' || e.size == null ? null : parseInt(e.size, 10) };
  }

  var EDIT = null;   // Arbeitskopie
  function opt(list, val) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val == null ? '' : val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  var CSS = '#bmcHE{margin:0 0 1.5em}#bmcHE .r{display:flex;align-items:center;gap:10px;padding:10px 12px;background:rgba(255,255,255,.07);border-radius:8px;margin:0 0 6px}' +
    '#bmcHE .r.drag{opacity:.4}#bmcHE .g{cursor:grab;opacity:.6}#bmcHE .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#bmcHE button,#bmcHE select,#bmcHE input{font:inherit;color:inherit}#bmcHE .b{background:transparent;border:0;cursor:pointer;padding:4px 6px;font-size:1.3em}' +
    '#bmcHE .f{display:block;margin:10px 0 0;font-size:.8em;opacity:.8}#bmcHE .f select,#bmcHE .f input{display:block;width:100%;margin-top:3px;padding:8px;background:#262626;border:1px solid rgba(255,255,255,.3);border-radius:6px;box-sizing:border-box;color:#fff}' +
    '#bmcHE .p{background:rgba(255,255,255,.05);border-radius:8px;padding:12px;margin:8px 0}#bmcHE .a{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}' +
    '#bmcHE .a button{padding:9px 16px;border-radius:6px;border:1px solid rgba(255,255,255,.35);background:transparent;cursor:pointer}#bmcHE .a .ok{background:#00a4dc;border-color:#00a4dc}';
  function editor() {
    var s1 = document.getElementById('selectHomeSection1');
    if (!s1 || document.getElementById('bmcHE')) return;
    var api = window.ApiClient; if (!api) return;
    var box = document.createElement('div'); box.id = 'bmcHE';
    var anchor = s1.closest('.selectContainer') || s1.parentNode;
    anchor.parentNode.insertBefore(box, anchor);
    var st = document.createElement('style'); st.textContent = CSS; box.appendChild(st);
    var body = document.createElement('div'); box.appendChild(body);
    Promise.all([getPrefs(), getCfg(), api.getJSON(api.getUrl('Users/' + api.getCurrentUserId() + '/Views')).catch(function () { return { Items: [] }; }),
      api.getItems(api.getCurrentUserId(), { Recursive: true, IncludeItemTypes: 'BoxSet,Playlist', Fields: '', Limit: 200 }).catch(function () { return { Items: [] }; }),
      api.getJSON(api.getUrl('Genres', { userId: api.getCurrentUserId(), Recursive: true })).catch(function () { return { Items: [] }; })
    ]).then(function (r) {
      var p = r[0], cfg = r[1], libs = r[2].Items || [], conts = r[3].Items || [], genres = (r[4].Items || []).map(function (g) { return g.Name; });
      var list = [];
      for (var i = 0; i < 10; i++) {
        var v = p['homesection' + i];
        if (!v || v === 'none') continue;
        if (v === 'bmcDyn') { if (cfg[i]) list.push(cfg[i]); }
        else if (TYPES[v]) list.push({ k: 'bmcDyn', mode: 'items', title: TYPES[v].label, itemType: v === 'bmcRecentEpisodes' ? 'Episode' : v === 'bmcCollections' ? 'BoxSet' : v === 'bmcPlaylists' ? 'Playlist' : 'Movie', sortBy: v === 'bmcCollections' || v === 'bmcPlaylists' ? 'SortName' : 'PremiereDate', limit: v === 'bmcCollections' ? 10 : 24 });
        else if (v === 'latestmedia') {   // wie bei Emby: je Bibliothek ein eigener Bereich „Kürzlich hinzugefügt in …“
          libs.forEach(function (l) { if (LIBKIND[l.CollectionType] && l.CollectionType !== 'boxsets') list.push({ k: 'bmcDyn', mode: 'latest', parent: l.Id, ctype: l.CollectionType, title: latestTitle(l.Name) }); });
        }
        else if (v !== 'activerecordings' && v !== 'livetv') list.push({ k: v });
      }
      list = list.slice(0, 10);
      EDIT = null;
      function sync() {   // Jellyfins verborgene Auswahllisten passend setzen (die speichert Jellyfin beim „Speichern“)
        for (var n = 1; n <= 10; n++) {
          var sel = document.getElementById('selectHomeSection' + n); if (!sel) continue;
          var e = list[n - 1], val = e ? e.k : 'none';
          if (val === 'bmcDyn' && !sel.querySelector('option[value="bmcDyn"]')) { var o = document.createElement('option'); o.value = 'bmcDyn'; o.textContent = 'Dynamische Medien'; sel.appendChild(o); }
          sel.value = val;
          var c = sel.closest('.selectContainer'); if (c) c.style.display = 'none';
        }
        var arr = []; list.forEach(function (e, i) { arr[i] = e.k === 'bmcDyn' ? e : null; });
        saveCfg(arr).then(function () {   // Plätze auch sofort in die Startseiten-Einstellung schreiben (Jellyfins „Speichern“ ist dann harmlos)
          return api.getDisplayPreferences('usersettings', api.getCurrentUserId(), 'emby').then(function (d) {
            d = d || {}; d.CustomPrefs = d.CustomPrefs || {};
            for (var n = 0; n < 10; n++) d.CustomPrefs['homesection' + n] = list[n] ? list[n].k : 'none';
            prefs = null; return api.updateDisplayPreferences('usersettings', d, api.getCurrentUserId(), 'emby');
          });
        });
      }
      function draw() {
        var h = '<p class="f" style="margin:0 0 8px">Bis zu 10 Bereiche. Ziehen am Griff ändert die Reihenfolge.</p>';
        list.forEach(function (e, i) {
          h += '<div class="r" draggable="true" data-i="' + i + '"><span class="g material-icons" aria-hidden="true">drag_indicator</span><span class="n">' + esc(nameOf(e)) +
            '</span>' + (e.k === 'bmcDyn' ? '<button class="b material-icons" data-a="edit" data-i="' + i + '" title="Bearbeiten">edit</button>' : '') +
            '<button class="b material-icons" data-a="del" data-i="' + i + '" title="Löschen">delete</button></div>';
        });
        if (list.length < 10) h += '<div class="a"><button data-a="add">+ Bereich hinzufügen</button></div>';
        if (EDIT) {
          var e = EDIT.e;
          h += '<div class="p"><b>' + (EDIT.i == null ? 'Bereich hinzufügen' : 'Bereich bearbeiten') + '</b>' +
            '<label class="f">Typ<select id="hx-k">' + opt(BUILTIN.concat([['bmcDyn', 'Dynamische Medien']]), e.k) + '</select></label>';
          if (e.k === 'bmcDyn') {
            h += '<label class="f">Titel<input id="hx-t" value="' + esc(e.title || '') + '"></label>' +
              '<label class="f">Quelle<select id="hx-m">' + opt([['items', 'Filme, Serien, Folgen …'], ['latest', 'Neueste Medien einer Bibliothek'], ['container', 'Inhalt einer Sammlung / Wiedergabeliste']], e.mode || 'items') + '</select></label>';
            if (e.mode === 'latest') {
              h += '<label class="f">Bibliothek<select id="hx-p">' + opt(libs.filter(function (l) { return LIBKIND[l.CollectionType] && l.CollectionType !== 'boxsets'; }).map(function (l) { return [l.Id, l.Name]; }), e.parent) + '</select></label>';
            } else if (e.mode === 'container') {
              h += '<label class="f">Sammlung oder Wiedergabeliste<select id="hx-c">' + opt(conts.map(function (c) { return [c.Id, c.Name]; }), e.container) + '</select></label>';
            } else {
              h += '<label class="f">Medienart<select id="hx-i">' + opt(KINDS, e.itemType || 'Movie') + '</select></label>' +
                '<label class="f">Bibliothek<select id="hx-p">' + opt([['', 'Alle']].concat(libs.map(function (l) { return [l.Id, l.Name]; })), e.parent) + '</select></label>' +
                (genres.length ? '<label class="f">Genre<select id="hx-g">' + opt([['', 'Alle']].concat(genres.map(function (g) { return [g, g]; })), e.genre) + '</select></label>' : '') +
                '<label class="f">Filter<select id="hx-f">' + opt(FILTERS, e.filter) + '</select></label>' +
                '<label class="f">Sortierung<select id="hx-s">' + opt(SORTS, e.sortBy || 'DateCreated') + '</select></label>';
            }
            h += '<label class="f">Anzahl<select id="hx-l">' + opt([['10', '10'], ['24', '24'], ['50', '50']], e.limit || 24) + '</select></label>' +
              '<label class="f">Bildgröße dieses Bereichs<select id="hx-z">' + opt(SIZE_OPTS, e.size) + '</select></label>';
          }
          h += '<div class="a"><button class="ok" data-a="apply">Übernehmen</button><button data-a="cancel">Abbrechen</button></div></div>';
        }
        body.innerHTML = h;
      }
      function read() {   // Felder in die Arbeitskopie übernehmen
        var e = EDIT.e, g = function (id) { var x = document.getElementById(id); return x ? x.value : undefined; };
        if (g('hx-k') != null) e.k = g('hx-k');
        if (e.k === 'bmcDyn') {
          ['t:title', 'm:mode', 'c:container', 'i:itemType', 'p:parent', 'g:genre', 'f:filter', 's:sortBy', 'z:size'].forEach(function (pair) {
            var a = pair.split(':'), v = g('hx-' + a[0]); if (v !== undefined) e[a[1]] = v; });
          var l = g('hx-l'); if (l) e.limit = parseInt(l, 10);
          if (e.mode === 'latest') { var lb = libs.filter(function (x) { return x.Id === e.parent; })[0] || libs.filter(function (x) { return LIBKIND[x.CollectionType] && x.CollectionType !== 'boxsets'; })[0]; if (lb) { e.parent = lb.Id; e.ctype = lb.CollectionType; if (!e.title || /^Kürzlich hinzugefügt in /.test(e.title)) e.title = latestTitle(lb.Name); } }
        }
      }
      body.addEventListener('change', function (ev) { if (EDIT && /^hx-/.test(ev.target.id)) { read(); if (/hx-(k|m)/.test(ev.target.id)) draw(); } });
      body.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-a]'); if (!b) return;
        ev.preventDefault(); var a = b.getAttribute('data-a'), i = parseInt(b.getAttribute('data-i'), 10);
        if (a === 'del') { list.splice(i, 1); EDIT = null; sync(); draw(); }
        else if (a === 'add') { EDIT = { i: null, e: { k: 'resume' } }; draw(); }
        else if (a === 'edit') { EDIT = { i: i, e: JSON.parse(JSON.stringify(list[i])) }; draw(); }
        else if (a === 'cancel') { EDIT = null; draw(); }
        else if (a === 'apply') {
          read(); var e = EDIT.e;
          if (e.k === 'bmcDyn' && !e.title) e.title = e.mode === 'container' ? 'Sammlung' : (KINDS.filter(function (k) { return k[0] === (e.itemType || 'Movie'); })[0] || [0, 'Medien'])[1];
          if (EDIT.i == null) list.push(e); else list[EDIT.i] = e;
          EDIT = null; sync(); draw();
        }
      });
      var from = null;
      body.addEventListener('dragstart', function (ev) { var r = ev.target.closest('.r'); if (r) { from = parseInt(r.getAttribute('data-i'), 10); r.classList.add('drag'); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text', '' + from); } catch (e) { /* */ } } });
      body.addEventListener('dragover', function (ev) { if (from != null) ev.preventDefault(); });
      body.addEventListener('drop', function (ev) {
        var r = ev.target.closest('.r'); if (!r || from == null) return; ev.preventDefault();
        var to = parseInt(r.getAttribute('data-i'), 10), it = list.splice(from, 1)[0]; list.splice(to, 0, it); from = null; EDIT = null; sync(); draw();
      });
      body.addEventListener('dragend', function () { from = null; draw(); });
      sync(); draw();
    });
  }

  setInterval(function () {
    var h = location.hash || '';
    if (/#\/(mypreferenceshome|settings\/homescreen)/i.test(h)) { patchSelects(); editor(); }
    else if (/^#\/(home|$)|^#\/home/i.test(h) || h === '' || h === '#/') patchHome();
  }, 1000);
})();
