/* Butchies Media Center: Fährt man mit der Maus über eine Sammlung, fächern sich ihre Poster über der Karte auf
   (das nächste zur Maus richtet sich auf und zeigt den Titel; Klick öffnet den Film). Eigener Code nach der Idee
   „Collection Preview“ – nur Anzeige, nutzt ApiClient. Beachtet „Bewegung reduzieren“. */
(function () {
  if (!window.matchMedia || !matchMedia('(hover:hover)').matches) return;
  var css = document.createElement('style');
  css.textContent =
    '.bmcFan{position:fixed;z-index:9990;pointer-events:none;height:0}' +
    '.bmcFan .p{position:absolute;bottom:0;width:7.2em;aspect-ratio:2/3;border-radius:.5em;background:#222 center/cover no-repeat;box-shadow:0 .4em 1.2em rgba(0,0,0,.6);' +
    'transform-origin:50% 100%;pointer-events:auto;cursor:pointer;transition:transform .22s ease,opacity .2s;opacity:0}' +
    '.bmcFan .p b{position:absolute;left:0;right:0;bottom:-1.9em;text-align:center;font-size:.8em;font-weight:700;color:#fff;text-shadow:0 1px 4px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0}' +
    '.bmcFan .p.on{z-index:5}.bmcFan .p.on b{opacity:1}' +
    '@media (prefers-reduced-motion:reduce){.bmcFan .p{transition:none}}';
  document.head.appendChild(css);
  var cache = {}, fan = null, cur = null, hideT = null;
  function kill() { if (fan) { fan.remove(); fan = null; } cur = null; }
  function kids(api, id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    return api.getItems(api.getCurrentUserId(), { ParentId: id, SortBy: 'PremiereDate,ProductionYear,SortName', SortOrder: 'Ascending', Limit: 8, Fields: 'PrimaryImageAspectRatio' })
      .then(function (r) { cache[id] = (r.Items || []); return cache[id]; });
  }
  function show(card, api, id) {
    kids(api, id).then(function (items) {
      if (cur !== card || !items.length) return;
      kill(); cur = card;
      var r = card.getBoundingClientRect(), n = items.length, em = 16 * 7.2;
      fan = document.createElement('div'); fan.className = 'bmcFan';
      fan.style.left = (r.left + r.width / 2) + 'px'; fan.style.top = (r.top + 8) + 'px';
      var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
      items.forEach(function (it, i) {
        var p = document.createElement('div'); p.className = 'p';
        var mid = (n - 1) / 2, off = i - mid, step = Math.min(em * .55, (Math.max(r.width, 240) * 1.4) / n);
        p.style.left = (off * step - em / 2) + 'px';
        if (it.ImageTags && it.ImageTags.Primary) p.style.backgroundImage = 'url("' + api.getImageUrl(it.Id, { type: 'Primary', tag: it.ImageTags.Primary, maxWidth: 260, quality: 85 }) + '")';
        p.dataset.rot = String(off * 7); p.style.transform = 'rotate(' + off * 7 + 'deg)';
        p.innerHTML = '<b></b>'; p.firstChild.textContent = it.Name + (it.ProductionYear ? ' (' + it.ProductionYear + ')' : '');
        p.addEventListener('click', function () { location.hash = '#/details?id=' + it.Id + '&serverId=' + encodeURIComponent(it.ServerId || ''); kill(); });
        fan.appendChild(p);
      });
      document.body.appendChild(fan);
      var ps = fan.querySelectorAll('.p');
      requestAnimationFrame(function () { for (var i = 0; i < ps.length; i++) { ps[i].style.opacity = 1; ps[i].style.transform = 'translateY(-' + (r.height * .55) + 'px) rotate(' + ps[i].dataset.rot + 'deg)'; } });
      fan.addEventListener('mousemove', function (e) { for (var i = 0; i < ps.length; i++) { var b = ps[i].getBoundingClientRect(), on = e.clientX >= b.left && e.clientX <= b.right; ps[i].classList.toggle('on', on); if (on) ps[i].style.transform = 'translateY(-' + (r.height * .55 + 14) + 'px) rotate(0deg)'; else ps[i].style.transform = 'translateY(-' + (r.height * .55) + 'px) rotate(' + ps[i].dataset.rot + 'deg)'; } });
    });
  }
  document.addEventListener('mouseover', function (e) {
    var card = e.target.closest && e.target.closest('.card[data-type="BoxSet"]');
    if (fan && fan.contains(e.target)) { clearTimeout(hideT); return; }
    if (!card) { clearTimeout(hideT); hideT = setTimeout(kill, 180); return; }
    clearTimeout(hideT);
    if (card === cur) return;
    cur = card; var api = window.ApiClient; if (!api) return;
    setTimeout(function () { if (cur === card) show(card, api, card.getAttribute('data-id')); }, 250);
  });
  addEventListener('hashchange', kill); addEventListener('wheel', function () { kill(); }, { passive: true });
})();
