/* Staffel- und Serienseite: Liste scrollt für sich (Stile in bmc-listscroll.css). Merkt sich, wo die Liste beginnt. */
(function () {
  function run() {
    var pgs = document.querySelectorAll('.itemDetailPage'), pg = null;
    for (var i = 0; i < pgs.length; i++) { if (pgs[i].offsetHeight) pg = pgs[i]; else pgs[i].classList.remove('bmcListScroll'); }
    if (!pg) return;
    var list = pg.querySelector('#listChildrenCollapsible');
    var on = !!(list && list.offsetHeight && /^#\/details/.test(location.hash) && pg.querySelector('#childrenContent .listItem, #childrenContent .card'));
    pg.classList.toggle('bmcListScroll', on);
    if (!on) return;
    var top = list.getBoundingClientRect().top + (window.pageYOffset || 0);
    var cur = parseInt(pg.style.getPropertyValue('--bmc-ls-top'), 10);
    if (!(Math.abs(cur - top) < 2)) pg.style.setProperty('--bmc-ls-top', Math.round(top) + 'px');
  }
  setInterval(run, 700);
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'bmc/bmc-listscroll.css';
  document.head.appendChild(l);
})();
