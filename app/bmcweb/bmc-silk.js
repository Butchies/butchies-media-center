/* Butchies Media Center: eigene Ansicht für den Silk-Browser (Echo Show, Fire-Tablet).
   Wird automatisch erkannt: große Knöpfe und Schrift zum Antippen, keine rechenintensiven Effekte, kein Laufband.
   Zum Ausprobieren auf einem anderen Gerät: Adresse mit ?silk=1 öffnen, mit ?silk=0 wieder aus,
   ?silk=auto = wieder selbst erkennen. Fire TV behält die Fernseh-Ansicht. */
(function () {
  var v = null, q = /[?&]silk=(0|1|auto)/.exec(location.search || '');
  try {
    if (q) { if (q[1] === 'auto') localStorage.removeItem('bmcSilk'); else localStorage.setItem('bmcSilk', q[1]); }
    v = localStorage.getItem('bmcSilk');
  } catch (e) { v = q ? q[1] : null; }
  try { var qb = /[?&]silkband=(0|1)/.exec(location.search || ''); if (qb) { if (qb[1] === '1') localStorage.setItem('bmcSilkBand', '1'); else localStorage.removeItem('bmcSilkBand'); } } catch (e) {}   // ?silkband=1 = Banner auf der Startseite an, ?silkband=0 = aus (Standard)
  var ua = navigator.userAgent || '';
  var echt = /\bSilk\/|; AEO[A-Z]{1,3}[ ;)]/.test(ua) && !/\bAFT[A-Z]/.test(ua);
  /* 3.63.0: Echo-Sonderansicht aus (Nutzerwunsch) – Standard-Browser-Ansicht. Nur noch per ?silk=1 testbar. */
  /* Echo/Silk meldet sich sonst als Handy (zu große Fotos): Layout „normal wie am PC“, Größe richtet sich nur nach der Auflösung. */
  try { if (echt && v !== '1') localStorage.setItem('layout', 'desktop'); } catch (e) {}
  if (echt && v !== '1') { try { var st = document.createElement('style'); st.textContent = 'html,body{overflow-x:hidden !important;max-width:100% !important;}'; (document.head || document.documentElement).appendChild(st); var fix = function () { if (window.scrollX) window.scrollTo(0, window.scrollY); }; window.addEventListener('scroll', fix, { passive: true }); } catch (e) {} }   // Seite darf nicht seitlich wegrutschen
  if (v !== '1') return;
  window.BMC_SILK = true;
  document.documentElement.classList.add('bmc-silk');
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'bmc/bmc-silk.css';
  (document.head || document.documentElement).appendChild(l);
})();

/* 3.99.7: Echo Show (Silk): kleiner Vollbild-Knopf. Vollbild darf nur nach einem Tipp starten; ob Silk es zulaesst, entscheidet der Browser. */
(function () {
  var ua = navigator.userAgent || '';
  if (!(/\bSilk\/|; AEO[A-Z]{1,3}[ ;)]/.test(ua) && !/\bAFT[A-Z]/.test(ua))) return;
  var d = document, de = d.documentElement;
  if (!(de.requestFullscreen || de.webkitRequestFullscreen)) return;
  function make() {
    if (d.getElementById('bmcFsBtn') || !d.body) return;
    var b = d.createElement('button'); b.id = 'bmcFsBtn'; b.type = 'button'; b.textContent = '⛶';
    b.setAttribute('aria-label', 'Vollbild');
    b.style.cssText = 'position:fixed;right:.6em;bottom:.6em;z-index:99999;width:2.6em;height:2.6em;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:1.2em;opacity:.7';
    b.onclick = function () {
      try {
        if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); }
        else { (de.requestFullscreen || de.webkitRequestFullscreen).call(de); }
      } catch (e) {}
    };
    function vis() { b.style.display = (d.fullscreenElement || d.webkitFullscreenElement) ? 'none' : ''; }
    d.addEventListener('fullscreenchange', vis); d.addEventListener('webkitfullscreenchange', vis);
    d.body.appendChild(b);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', make); else make();
})();
