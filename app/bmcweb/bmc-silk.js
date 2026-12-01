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
  var ua = navigator.userAgent || '';
  var echt = /\bSilk\/|; AEO[A-Z]{1,3}[ ;)]/.test(ua) && !/\bAFT[A-Z]/.test(ua);
  if (v === '0' || (v !== '1' && !echt)) return;
  window.BMC_SILK = true;
  document.documentElement.classList.add('bmc-silk');
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'bmc/bmc-silk.css';
  (document.head || document.documentElement).appendChild(l);
})();
