/* Butchies Media Center: Im Player steht oben statt der Titel-Schrift das Logo des Films/der Serie
   (wie bei Emby). Gibt es kein Logo oder lädt es nicht, bleibt die Schrift. Eigener Code. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.pageTitle.bmcHasLogo{font-size:0!important;line-height:0!important;min-height:0}' +
    '.pageTitle.bmcHasLogo>*:not(.bmcOsdLogo){display:none!important}' +
    '.bmcTitleHidden{display:none!important}' +
    // Beim Filmstart erst Bild, dann Titel: Schrift bleibt unsichtbar, bis klar ist, ob es ein Logo gibt
    'body:not(.bmcTitleReady) .videoOsd-appBar p.MuiTypography-root{visibility:hidden}' +
    // Manchmal bleibt im Player zusätzlich die alte Kopfzeile stehen (Schrift + zweite Symbole) – dann nur die neue zeigen
    'body:has(.videoOsd-appBar) .skinHeader.focuscontainer-x{display:none!important}' +
    '.videoOsd-appBar .bmcOsdLogo+p{display:none!important}' +
    '.videoOsd-appBar .bmcOsdLogo{max-height:3.2em;max-width:min(50vw,22em);margin-left:.4em}' +
    '.bmcOsdLogo{display:block;max-height:2.6em;max-width:min(60vw,20em);object-fit:contain;object-position:left center}' +
    // alte Kopfzeile (Darstellung „Mobil“): ohne eigene Schriftgröße wäre das Logo 0 Pixel groß
    '.pageTitle.bmcHasLogo .bmcOsdLogo{font-size:16px;max-height:3.2em;max-width:min(50vw,22em)}';
  document.head.appendChild(css);

  var last = '', enterAt = 0, busy = false, urls = {}, tries = {}, nextTry = {};

  var byTitle = {};   // Titel -> Film-ID (Zweitweg, falls die Adresse des Films im Player nicht lesbar ist)

  // Jellyfin 12.4: sichtbarer Titel im Player = <p> in der React-Kopfzeile (.videoOsd-appBar); das alte .pageTitle ist unsichtbar
  function titleEl() {
    var p = document.querySelector('.videoOsd-appBar p.MuiTypography-root, .osdHeader .videoOsd-appBar p');
    return p || document.querySelector('.skinHeader .pageTitle');
  }
  function isMui(t) { return !!(t && t.classList.contains('MuiTypography-root')); }
  function logoOf(t) { return isMui(t) ? t.parentNode.querySelector('.bmcOsdLogo') : t.querySelector('.bmcOsdLogo'); }

  function playingId() {
    var vs = document.querySelectorAll('video, audio');
    for (var i = 0; i < vs.length; i++) {
      var src = vs[i].currentSrc || vs[i].src || '';
      var m = /\/(?:Videos|Items)\/([0-9a-f]{32})(?:\/|\?|$)/i.exec(src) || /[?&](?:ItemId|id)=([0-9a-f]{32})/i.exec(src);
      if (m) return m[1].toLowerCase();
    }
    var t = titleEl();
    var txt = t ? (t.getAttribute('data-bmc-title') || t.textContent || '').trim() : '';
    return txt && byTitle[txt] ? byTitle[txt] : '';
  }

  function lookupByTitle(txt) {
    if (!window.ApiClient || !txt || txt in byTitle) return;
    byTitle[txt] = '';
    var api = window.ApiClient, name = txt.replace(/\s*\(\d{4}\)\s*$/, '');
    api.getItems(api.getCurrentUserId(), { SearchTerm: name, IncludeItemTypes: 'Movie,Episode,Video', Recursive: true, Limit: 20 }).then(function (r) {
      var hit = (r.Items || []).filter(function (it) {
        return it.Name === txt || (it.ProductionYear && it.Name + ' (' + it.ProductionYear + ')' === txt) || it.Name === name;
      })[0];
      if (hit) byTitle[txt] = String(hit.Id).toLowerCase();
    }, function () { delete byTitle[txt]; });
  }

  function reset(t) {
    t.classList.remove('bmcHasLogo'); t.classList.remove('bmcTitleHidden');
    var o = logoOf(t); if (o) o.remove();
  }

  function show(id) {
    var t = titleEl();
    if (!t || !urls[id] || logoOf(t)) return;
    var alt = t.textContent || '';
    var img = new Image();
    img.className = 'bmcOsdLogo'; img.alt = alt;
    img.onload = function () {
      if (logoOf(t) || playingId() !== id) return;
      if (isMui(t)) { t.parentNode.insertBefore(img, t); t.classList.add('bmcTitleHidden'); }
      else { t.appendChild(img); t.classList.add('bmcHasLogo'); }
    };
    img.onerror = function () { urls[id] = ''; ready(t, true); };
    img.src = urls[id];
  }

  function ready(t, on) { document.body.classList.toggle('bmcTitleReady', !!on); }  // am body: React überschreibt Klassen am Titel-Element
  function inPlayer() { return (location.hash || '').indexOf('#/video') === 0; }
  function sync() {
    var on = inPlayer();
    if (on && !document.body.classList.contains('bmcInPlayer')) { enterAt = Date.now(); document.body.classList.remove('bmcTitleReady'); }
    document.body.classList.toggle('bmcInPlayer', on);
  }
  window.addEventListener('hashchange', sync);

  function apply(t, id) {
    if (!window.ApiClient || busy) return;
    busy = true;
    var api = window.ApiClient;
    api.getItem(api.getCurrentUserId(), id).then(function (it) {
      var lid = '', tag = '';
      if (it.ImageTags && it.ImageTags.Logo) { lid = it.Id; tag = it.ImageTags.Logo; }
      else if (it.ParentLogoItemId && it.ParentLogoImageTag) { lid = it.ParentLogoItemId; tag = it.ParentLogoImageTag; }
      else if (it.SeriesId) { return api.getItem(api.getCurrentUserId(), it.SeriesId).then(function (s) {
        if (s.ImageTags && s.ImageTags.Logo) { lid = s.Id; tag = s.ImageTags.Logo; } return [lid, tag]; }); }
      return [lid, tag, true];
    }).then(function (r) {
      busy = false;
      if (!r[0]) { if (r[2] !== false) urls[id] = ''; return; }
      urls[id] = api.getImageUrl(r[0], { type: 'Logo', tag: r[1], maxHeight: 160 });
      show(id);
    }, function () { busy = false; });
  }

  function check() {
    var t = titleEl();
    if (!t) { last = ''; return; }
    if ((location.hash || '').indexOf('#/video') !== 0) {  // nicht im Player: normale Schrift
      if (t.classList.contains('bmcHasLogo') || t.classList.contains('bmcTitleHidden')) reset(t);
      document.body.classList.remove('bmcTitleReady'); enterAt = 0;
      last = ''; return;
    }
    var id = playingId();
    if (!enterAt) enterAt = Date.now();
    if (Date.now() - enterAt > 6000) ready(t, true);   // spätestens nach 6 s die Schrift zeigen
    if (!id) { lookupByTitle((t.textContent || '').trim()); return; }
    if (id !== last) { last = id; reset(t); }
    if (urls[id] === '' || (tries[id] >= 5 && !urls[id]) || logoOf(t)) ready(t, true);
    if (urls[id]) { if (!logoOf(t)) { t.classList.remove('bmcHasLogo'); t.classList.remove('bmcTitleHidden'); show(id); } return; }
    if (!(id in urls) && (tries[id] || 0) < 5 && Date.now() >= (nextTry[id] || 0)) {
      tries[id] = (tries[id] || 0) + 1; nextTry[id] = Date.now() + 4000; apply(t, id);
    }
  }

  sync(); setInterval(function () { sync(); check(); }, 250);
})();
