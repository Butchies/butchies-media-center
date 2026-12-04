/* Butchies Media Center: Serienseite wie bei Emby – Staffel-Auswahl und darunter alle Folgen als Reihe
   (Folgenbild, „S1:E1 - Titel“, Datum · Dauer, Kurzbeschreibung). Eigener Code. */
(function () {
  return;   // 3.75.0: Serienseite wieder komplett im Jellyfin-Original (Nutzerwunsch 04.12.2026); Code bleibt für später erhalten
  /* eslint-disable no-unreachable */
  var css = document.createElement('style');
  css.textContent =
    'body.bmcSer #itemDetailPage #listChildrenCollapsible,body.bmcSer #itemDetailPage #childrenCollapsible{display:none!important}' +
    'body.bmcSer #itemDetailPage .itemDetailsGroup{display:none!important}' +
    '#bmcEps{padding:1.2em 0 2em;max-width:100%}' +
    '#bmcEps .bmcSeasonBar{padding:0 0 .8em}' +
    '#bmcEps select{appearance:none;-webkit-appearance:none;background:rgba(255,255,255,.14) url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'20\' height=\'20\' viewBox=\'0 0 24 24\'><path fill=\'white\' d=\'M7 10l5 5 5-5z\'/></svg>") no-repeat right 8px center;' +
    'color:#fff;border:0;border-radius:2em;padding:.55em 2.4em .55em 1.1em;font-size:1.05em;font-family:inherit;cursor:pointer}' +
    '#bmcEps select option{color:#000}' +
    '#bmcEps .bmcRow{display:flex;gap:1.1em;overflow-x:auto;padding:.3em .3em 1em 0;scroll-snap-type:x proximity;scrollbar-width:thin}' +
    '#bmcEps .bmcEp{flex:0 0 min(21em,78vw);width:min(21em,78vw);cursor:pointer;scroll-snap-align:start;color:inherit}' +
    '#bmcEps .bmcImg{position:relative;width:100%;aspect-ratio:16/9;border-radius:.5em;overflow:hidden;background:#1d2229 center/cover no-repeat}' +
    '#bmcEps .bmcEp:hover .bmcImg,#bmcEps .bmcEp:focus-visible .bmcImg{outline:2px solid rgba(255,255,255,.85)}' +
    '#bmcEps .bmcEp:focus-visible{outline:none}' +
    '#bmcEps .bmcChk{position:absolute;top:.5em;right:.5em;width:1.6em;height:1.6em;border-radius:50%;background:#2979ff;display:flex;align-items:center;justify-content:center}' +
    '#bmcEps .bmcChk svg{width:1.1em;height:1.1em;fill:#fff}' +
    '#bmcEps .bmcProg{position:absolute;left:0;right:0;bottom:0;height:.3em;background:rgba(255,255,255,.3)}' +
    '#bmcEps .bmcProg i{display:block;height:100%;background:#2979ff}' +
    '#bmcEps .bmcT{margin-top:.6em;font-weight:600;font-size:1.05em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#bmcEps .bmcM{margin-top:.15em;opacity:.7;font-size:.92em}' +
    '#bmcEps .bmcO{margin-top:.35em;opacity:.65;font-size:.92em;line-height:1.35;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}';
  document.head.appendChild(css);

  var done = '', busy = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pid() { var m = /^#\/details.*[?&]id=([0-9a-zA-Z]+)/.exec(location.hash); return m ? m[1] : ''; }
  function clear() { var e = document.getElementById('bmcEps'); if (e) e.remove(); document.body.classList.remove('bmcSer'); }

  function card(a, ep) {
    var ud = ep.UserData || {}, n = ep.ParentIndexNumber, i = ep.IndexNumber;
    var lab = (n != null && i != null ? 'S' + n + ':E' + i + ' - ' : (i != null ? 'E' + i + ' - ' : '')) + (ep.Name || '');
    var meta = [];
    if (ep.PremiereDate) { try { meta.push(new Date(ep.PremiereDate).toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: 'numeric' })); } catch (e) {} }
    if (ep.RunTimeTicks) meta.push(Math.round(ep.RunTimeTicks / 600000000) + ' Min.');
    var img = (ep.ImageTags && ep.ImageTags.Primary) ? a.getImageUrl(ep.Id, { type: 'Primary', maxWidth: 640, tag: ep.ImageTags.Primary }) : '';
    var pct = ud.PlayedPercentage || (ep.RunTimeTicks && ud.PlaybackPositionTicks ? ud.PlaybackPositionTicks * 100 / ep.RunTimeTicks : 0);
    var h = '<div class="bmcEp" tabindex="0" data-id="' + esc(ep.Id) + '"><div class="bmcImg"' + (img ? ' style="background-image:url(\'' + esc(img) + '\')"' : '') + '>' +
      (ud.Played ? '<span class="bmcChk"><svg viewBox="0 0 24 24"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg></span>' : '') +
      (!ud.Played && pct > 0 ? '<span class="bmcProg"><i style="width:' + Math.min(100, pct) + '%"></i></span>' : '') + '</div>' +
      '<div class="bmcT" title="' + esc(lab) + '">' + esc(lab) + '</div>' +
      (meta.length ? '<div class="bmcM">' + esc(meta.join('   ')) + '</div>' : '') +
      (ep.Overview ? '<div class="bmcO">' + esc(ep.Overview) + '</div>' : '') + '</div>';
    return h;
  }

  // Infozeile wie bei Emby: zusätzlich Sender, Anzahl Staffeln und Genres
  function extraInfo(a, uid, sid, seasons) {
    a.getItem(uid, sid).then(function (it) {
      var line = document.querySelector('#itemDetailPage:not(.hide) .itemMiscInfo-primary');
      if (!line || pid() !== sid) return;
      Array.prototype.forEach.call(line.querySelectorAll('.bmcX'), function (n) { n.remove(); });
      var parts = [];
      var st = (it.Studios || [])[0]; if (st && st.Name) parts.push(st.Name);
      parts.push(seasons.length + (seasons.length === 1 ? ' Staffel' : ' Staffeln'));
      if ((it.Genres || []).length) parts.push(it.Genres.slice(0, 3).join(', '));
      parts.forEach(function (t) { var d = document.createElement('div'); d.className = 'mediaInfoItem bmcX'; d.textContent = t; line.appendChild(d); });
      line.classList.remove('hide');
    });
  }

  // Anordnung (Nutzer, 03.12.2026): Staffel-Auswahl + Folgen ganz links (8 px) UNTER dem Cover, volle Breite. Nur Desktop/TV-Layout.
  function place(box) {
    var de = document.documentElement;
    if (!(de.classList.contains('layout-desktop') || de.classList.contains('layout-tv'))) { box.style.marginLeft = ''; box.style.marginTop = ''; box.style.width = ''; return; }
    box.style.marginLeft = ''; box.style.marginTop = ''; box.style.width = '';
    var r = box.getBoundingClientRect(), x = r.left, W = document.documentElement.clientWidth;
    box.style.marginLeft = (8 - x) + 'px'; box.style.width = (W - 16) + 'px'; box.style.maxWidth = 'none';
    var card = document.querySelector('#itemDetailPage .detailImageContainer .card');
    if (card) {
      var cb = card.getBoundingClientRect().bottom, top = box.getBoundingClientRect().top;
      if (top < cb + 12) box.style.marginTop = Math.ceil(cb + 12 - top) + 'px';
    }
  }
  window.addEventListener('resize', function () { var b = document.getElementById('bmcEps'); if (b) place(b); });

  function render(a, uid, sid, seasons) {
    var host = document.querySelector('#itemDetailPage #listChildrenCollapsible');
    if (!host) return;
    var old = document.getElementById('bmcEps'); if (old) old.remove();
    var box = document.createElement('div'); box.id = 'bmcEps';
    box.innerHTML = '<div class="bmcSeasonBar"><select aria-label="Staffel"></select></div><div class="bmcRow"></div>';
    host.parentNode.insertBefore(box, host);
    document.body.classList.add('bmcSer');
    place(box); var n = 0, iv = setInterval(function () { if (!box.isConnected || ++n > 40) { clearInterval(iv); return; } place(box); }, 400);
    extraInfo(a, uid, sid, seasons);
    var sel = box.querySelector('select'), row = box.querySelector('.bmcRow');
    seasons.forEach(function (s) { var o = document.createElement('option'); o.value = s.Id; o.textContent = s.Name; sel.appendChild(o); });
    function load() {
      row.innerHTML = '';
      a.getJSON(a.getUrl('Shows/' + sid + '/Episodes', { userId: uid, seasonId: sel.value, Fields: 'Overview,PrimaryImageAspectRatio' })).then(function (r) {
        row.innerHTML = (r.Items || []).map(function (e) { return card(a, e); }).join('');
        // zur ersten ungesehenen Folge scrollen
        var first = (r.Items || []).findIndex(function (e) { return !(e.UserData && e.UserData.Played); });
        if (first > 0 && row.children[first]) row.scrollLeft = row.children[first].offsetLeft - row.offsetLeft - 20;
      });
    }
    sel.addEventListener('change', load);
    // Staffel mit erster ungesehener Folge vorwählen
    var pick = seasons.filter(function (s) { return s.UserData && s.UserData.UnplayedItemCount > 0; })[0] || seasons[0];
    sel.value = pick.Id; load();
    row.addEventListener('click', function (e) { var c = e.target.closest('.bmcEp'); if (c) location.hash = '#/details?id=' + c.getAttribute('data-id'); });
    row.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var c = e.target.closest('.bmcEp'); if (c) location.hash = '#/details?id=' + c.getAttribute('data-id'); } });
  }

  function tick() {
    var page = document.querySelector('#itemDetailPage:not(.hide)'), id = pid();
    if (!page || !id) { if (done) { clear(); done = ''; } return; }
    if (done === id || busy === id) return;
    var a = window.ApiClient; if (!a || !a.getCurrentUserId) return;
    clear(); busy = id;
    var uid = a.getCurrentUserId();
    a.getItem(uid, id).then(function (it) {
      if (pid() !== id) { busy = ''; return; }
      if (it.Type !== 'Series') { done = id; busy = ''; return; }
      return a.getJSON(a.getUrl('Shows/' + id + '/Seasons', { userId: uid })).then(function (r) {
        busy = ''; if (pid() !== id) return;
        var s = r.Items || []; done = id;
        if (s.length) render(a, uid, id, s);
      });
    }).catch(function () { busy = ''; done = id; });
  }
  setInterval(tick, 350);
})();
