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
  try { var qb = /[?&]silkband=(0|1)/.exec(location.search || ''); if (qb) { if (qb[1] === '0') localStorage.setItem('bmcSilkBand', '0'); else localStorage.removeItem('bmcSilkBand'); } } catch (e) {}   // ?silkband=0 schaltet das Banner auf der Startseite ab, ?silkband=1 wieder an
  var ua = navigator.userAgent || '';
  var echt = /\bSilk\/|; AEO[A-Z]{1,3}[ ;)]/.test(ua) && !/\bAFT[A-Z]/.test(ua);
  if (v === '0' || (v !== '1' && !echt)) return;
  window.BMC_SILK = true;
  document.documentElement.classList.add('bmc-silk');
  // Größe passt sich dem Bildschirm an (Echo Show gemessen: 1920×1200, Faktor 1 → Grundschrift 26 px).
  // Ändert sich das Fenster (Drehen, Browserleiste), wird neu gerechnet. Feinabstimmung: Adresse mit ?silkscale=1.2 öffnen (0.8 bis 1.6), ?silkscale=auto = zurück.
  var sc = 1, qs = /[?&]silkscale=([\d.]+|auto)/.exec(location.search || '');
  try {
    if (qs) { if (qs[1] === 'auto') localStorage.removeItem('bmcSilkScale'); else localStorage.setItem('bmcSilkScale', qs[1]); }
    sc = parseFloat(localStorage.getItem('bmcSilkScale')) || 1;
  } catch (e) { sc = qs ? parseFloat(qs[1]) || 1 : 1; }
  sc = Math.max(0.8, Math.min(1.6, sc));
  function fit() {
    var w = window.innerWidth || 1920, h = window.innerHeight || 1200;
    var k = Math.min(w / 1920, h / 1200), fs = Math.max(15, Math.min(34, 26 * k * sc));
    document.documentElement.style.setProperty('--bmc-fs', fs.toFixed(1) + 'px');
    document.documentElement.classList.toggle('bmc-portrait', h > w);
  }
  fit(); window.addEventListener('resize', fit); window.addEventListener('orientationchange', fit);
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'bmc/bmc-silk.css';
  (document.head || document.documentElement).appendChild(l);
})();
