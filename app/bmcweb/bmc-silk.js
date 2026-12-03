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
  try { if (echt && v !== '1' && (!localStorage.getItem('layout') || localStorage.getItem('layout') === 'auto')) localStorage.setItem('layout', 'desktop'); } catch (e) {}
  if (v !== '1') return;
  window.BMC_SILK = true;
  document.documentElement.classList.add('bmc-silk');
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'bmc/bmc-silk.css';
  (document.head || document.documentElement).appendChild(l);
})();
