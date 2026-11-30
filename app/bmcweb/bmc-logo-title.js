/* Butchies Media Center: Im Player steht oben statt der Titel-Schrift das Logo des Films/der Serie
   (wie bei Emby). Gibt es kein Logo oder lädt es nicht, bleibt die Schrift. Eigener Code. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.pageTitle.bmcHasLogo{font-size:0!important;line-height:0!important;min-height:0}' +
    '.pageTitle.bmcHasLogo>*:not(.bmcOsdLogo){display:none!important}' +
    '.bmcOsdLogo{display:block;max-height:2.6em;max-width:min(60vw,20em);object-fit:contain;object-position:left center}';
  document.head.appendChild(css);

  var last = '', busy = false, urls = {};

  function playingId() {
    var v = document.querySelector('video');
    var m = v && /\/Videos\/([0-9a-f]{32})\//i.exec(v.currentSrc || v.src || '');
    return m ? m[1].toLowerCase() : '';
  }

  function reset(t) {
    t.classList.remove('bmcHasLogo');
    var o = t.querySelector('.bmcOsdLogo'); if (o) o.remove();
  }

  function show(id) {
    var t = document.querySelector('.skinHeader .pageTitle');
    if (!t || !urls[id] || t.querySelector('.bmcOsdLogo')) return;
    var alt = t.textContent || '';
    var img = new Image();
    img.className = 'bmcOsdLogo'; img.alt = alt;
    img.onload = function () {
      if (t.querySelector('.bmcOsdLogo') || playingId() !== id) return;
      t.appendChild(img); t.classList.add('bmcHasLogo');
    };
    img.src = urls[id];
  }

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
      return [lid, tag];
    }).then(function (r) {
      busy = false;
      if (!r[0]) return;
      urls[id] = api.getImageUrl(r[0], { type: 'Logo', tag: r[1], maxHeight: 160 });
      show(id);
    }, function () { busy = false; });
  }

  function check() {
    var t = document.querySelector('.skinHeader .pageTitle');
    if (!t) { last = ''; return; }
    if ((location.hash || '').indexOf('#/video') !== 0) {  // nicht im Player: normale Schrift
      if (t.classList.contains('bmcHasLogo')) reset(t);
      last = ''; return;
    }
    var id = playingId();
    if (!id) return;
    if (id !== last) { last = id; reset(t); }
    if (urls[id]) { if (!t.querySelector('.bmcOsdLogo')) { t.classList.remove('bmcHasLogo'); show(id); } return; }
    if (!(id in urls)) { urls[id] = ''; apply(t, id); }
  }

  setInterval(check, 800);
})();
