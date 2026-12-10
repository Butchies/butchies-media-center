/* Butchies Media Center: Abschnitt „Über“ unten auf der Film-/Folgenseite (wie bei Emby):
   letzte Wiedergabe, Genres, Studios, Links, Datei-Infos und je eine Karte für Video-, Ton- und Untertitelspuren.
   Eigener Code, alle Texte werden als reiner Text eingesetzt. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.bmcAbout{padding:1.2em 3.3% 3em;max-width:100%}' +
    '.bmcAbout h2{margin:0 0 .8em;font-size:1.6em}' +
    '.bmcAbout .bmcRow{margin:0 0 1em}.bmcAbout .bmcRow b{display:block;margin-bottom:.15em}' +
    '.bmcAbout .bmcRow span,.bmcAbout .bmcRow a{opacity:.85;word-break:break-all}.bmcAbout .bmcRow a,.bmcAbout .bmcRow a:visited{margin-right:.8em;opacity:1;color:#fff!important;text-decoration:underline}.bmcAbout .bmcRow a:hover{opacity:.75}' +
    '.bmcAbout .bmcVer{margin:0 0 2em}.bmcAbout .bmcVerHead{display:flex;align-items:center;gap:1em;margin:0 0 .8em}.bmcAbout .bmcVerHead img{height:7em;border-radius:.4em}.bmcAbout .bmcVerHead h2{margin:0;font-size:1.25em}' +
    '.bmcAbout .bmcCards{display:grid;grid-template-columns:repeat(auto-fill,minmax(19em,1fr));gap:1em;margin-top:1.2em}' +
    '.bmcAbout .bmcCard{background:rgba(255,255,255,.06);border-radius:.6em;padding:.9em 1.1em}' +
    '.bmcAbout .bmcCard h3{margin:0 0 .6em;font-size:1.1em}' +
    '.bmcAbout .bmcCard div{display:flex;gap:.6em;margin:.2em 0;font-size:.92em}' +
    '.bmcAbout .bmcCard div b{flex:0 0 9.5em;font-weight:600}.bmcAbout .bmcCard div span{opacity:.85;word-break:break-word}';
  document.head.appendChild(css);

  var lastId = '', busy = false;
  var JA = 'Ja', NEIN = 'Nein';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function row(parent, label, value) {
    if (value == null || value === '') return;
    var r = el('div', 'bmcRow'); r.appendChild(el('b', '', label));
    if (typeof value === 'string') r.appendChild(el('span', '', value)); else r.appendChild(value);
    parent.appendChild(r);
  }
  function kv(card, k, v) { if (v == null || v === '') return; var d = el('div'); d.appendChild(el('b', '', k)); d.appendChild(el('span', '', String(v))); card.appendChild(d); }
  function yn(b) { return b ? JA : NEIN; }
  function bits(n) { if (!n) return ''; return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + ' mbps' : Math.round(n / 1e3) + ' kbps'; }
  function size(n) { if (!n) return ''; return n >= 1073741824 ? Math.round(n / 1073741824 * 10) / 10 + ' GB' : Math.round(n / 1048576) + ' MB'; }
  function when(s) {
    if (!s) return ''; var d = new Date(s); if (isNaN(d)) return '';
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ', ' +
           d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  }
  function lang(c) {
    if (!c || c === 'und') return '';
    try { return new Intl.DisplayNames(['de'], { type: 'language' }).of(c) || c; } catch (e) { return c; }
  }

  function build(it) {
    if (!(it.MediaSources || []).length) return null;
    var box = el('div', 'bmcAbout'); box.appendChild(el('h2', '', 'Über'));
    row(box, 'Datum der letzten Wiedergabe', when(it.UserData && it.UserData.LastPlayedDate));
    row(box, 'Genres', (it.Genres || []).join(', '));
    row(box, 'Studios', (it.Studios || []).map(function (s) { return s.Name; }).join(', '));
    var p = it.ProviderIds || {}, tv = /Series|Season|Episode/.test(it.Type || ''), links = el('span');
    function lnk(name, url) { var a = el('a', '', name); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.appendChild(a); }
    if (p.Imdb) lnk('IMDb', 'https://www.imdb.com/title/' + encodeURIComponent(p.Imdb) + '/');
    if (p.Tmdb) lnk('TheMovieDb', 'https://www.themoviedb.org/' + (tv ? 'tv/' : 'movie/') + encodeURIComponent(p.Tmdb));
    if (links.firstChild) row(box, 'Links', links);
    var srcs = it.MediaSources || [], multi = srcs.length > 1, api0 = window.ApiClient;
    srcs.forEach(function (ms, n) {
    var wrap = el('div', 'bmcVer');
    if (multi) {
      var hd = el('div', 'bmcVerHead');
      try {
        var tag = it.ImageTags && it.ImageTags.Primary;
        if (tag && api0 && api0.getScaledImageUrl) { var im = el('img'); im.src = api0.getScaledImageUrl(it.Id, { type: 'Primary', maxHeight: 150, tag: tag }); im.alt = ''; hd.appendChild(im); }
      } catch (e) {}
      hd.appendChild(el('h2', '', 'Version ' + (n + 1) + ' von ' + srcs.length + ': ' + (ms.Name || '')));
      wrap.appendChild(hd);
    }
    var info = el('span');
    var full = ms.BmcPath || (n === 0 ? it.Path : '') || ms.Path || '', parts = full.split(/[\\/]+/).filter(Boolean);
    if (parts.length > 1) { row(wrap, 'Ordner', parts.slice(0, -1).join('  ›  ')); }
    info.appendChild(document.createTextNode(parts.length ? parts[parts.length - 1] : '')); info.appendChild(el('br'));
    info.appendChild(document.createTextNode([(ms.Container || '').toUpperCase(), size(ms.Size),
      it.DateCreated ? 'Hinzugefügt ' + when(it.DateCreated) : ''].filter(Boolean).join('   ')));
    row(wrap, 'Medieninformationen', info);

    var cards = el('div', 'bmcCards'), subDone = false;
    (ms.MediaStreams || []).forEach(function (s) {
      var c = el('div', 'bmcCard'), t = s.Type;
      if (t !== 'Video' && t !== 'Audio' && t !== 'Subtitle') return;
      if (t === 'Subtitle') { if (subDone) return; subDone = true; }   // nur 1 Untertitel je Version
      c.appendChild(el('h3', '', t === 'Video' ? 'Video' : t === 'Audio' ? 'Audio' : 'Untertitel'));
      kv(c, 'Titel', s.DisplayTitle);
      kv(c, 'Eingebetteter Titel', s.Title);
      kv(c, 'Sprache', lang(s.Language));
      kv(c, 'Codec', (s.Codec || '').toUpperCase());
      kv(c, 'Profil', s.Profile);
      if (t === 'Video') {
        kv(c, 'Level', s.Level);
        kv(c, 'Auflösung', s.Width && s.Height ? s.Width + '×' + s.Height : '');
        kv(c, 'Seitenverhältnis', s.AspectRatio);
        kv(c, 'Interlaced', yn(s.IsInterlaced));
        kv(c, 'Bildwiederholrate', s.RealFrameRate || s.AverageFrameRate ? Math.round(s.RealFrameRate || s.AverageFrameRate) : '');
        kv(c, 'Bitrate', bits(s.BitRate));
        kv(c, 'Bittiefe', s.BitDepth ? s.BitDepth + ' bit' : '');
        kv(c, 'Videobereich', s.VideoRangeType);
        kv(c, 'Pixelformat', s.PixelFormat);
      } else if (t === 'Audio') {
        kv(c, 'Darstellung', s.ChannelLayout);
        kv(c, 'Kanäle', s.Channels ? s.Channels + ' ch' : '');
        kv(c, 'Bitrate', bits(s.BitRate));
        kv(c, 'Abtastrate', s.SampleRate ? s.SampleRate.toLocaleString('de-DE') + ' Hz' : '');
        kv(c, 'Standard', yn(s.IsDefault));
      } else {
        kv(c, 'Standard', yn(s.IsDefault));
        kv(c, 'Erzwungen', yn(s.IsForced));
        kv(c, 'Hörgeschädigt', yn(s.IsHearingImpaired));
        kv(c, 'Extern', yn(s.IsExternal));
      }
      cards.appendChild(c);
    });
    wrap.appendChild(cards); box.appendChild(wrap);
    });
    return box;
  }

  function currentId() {
    var m = /#\/details\?[^#]*?\bid=([0-9a-f]{32})/i.exec(location.hash || '');
    return m ? m[1].toLowerCase() : '';
  }

  function check() {
    var id = currentId();
    var page = document.querySelector('#itemDetailPage:not(.hide)');
    var old = document.querySelector('.bmcAbout');
    if (!id || !page) { if (old) old.remove(); lastId = ''; return; }
    if (old && old.getAttribute('data-id') === id && page.contains(old)) return;
    if (old) old.remove();
    var host = page.querySelector('.detailPageWrapperContainer');
    if (!host || !window.ApiClient || busy) return;
    busy = true;
    var api = window.ApiClient;
    api.getItem(api.getCurrentUserId(), id).then(function (it) {
      busy = false;
      if (currentId() !== id || document.querySelector('.bmcAbout')) return;
      var box = build(it);
      if (!box) return;
      box.setAttribute('data-id', id);
      var h = document.querySelector('#itemDetailPage:not(.hide) .detailPageWrapperContainer');
      // 4.0.1: in Abyss / Butchies Standard dort einsetzen, wo die übrigen Angaben stehen (vor Besetzung), statt ganz unten
      var de = document.documentElement, cast = document.querySelector('#itemDetailPage:not(.hide) #castCollapsible');
      if ((de.classList.contains('bmc-abyss') || de.classList.contains('bmc-abyssorig')) && cast && cast.parentNode) cast.parentNode.insertBefore(box, cast);
      else if (h) h.appendChild(box);
    }, function () { busy = false; });
  }

  setInterval(check, 1000);
})();
