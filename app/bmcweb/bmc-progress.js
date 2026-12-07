/* Butchies Media Center: der Fortschrittsbalken auf den Postern erscheint nur im Bereich „Weiterschauen“.
   Hier wird dieser Bereich (Startseite, Filme-Seite) per Überschrift erkannt und markiert; der Rest steht in bmc-brand.css. */
(function () {
  var RE = /weiter\s*schauen|weiterschauen|fortsetzen|continue\s*watching|resume/i;
  function mark() {
    var secs = document.querySelectorAll('.verticalSection:not([data-bmc-res])');
    for (var i = 0; i < secs.length; i++) {
      var t = secs[i].querySelector('.sectionTitle');
      if (!t || !t.textContent.trim()) continue;
      secs[i].setAttribute('data-bmc-res', RE.test(t.textContent) ? '1' : '0');
      if (secs[i].getAttribute('data-bmc-res') === '1') secs[i].classList.add('bmc-resume');
    }
  }
  setInterval(mark, 700);
  addEventListener('hashchange', function () { setTimeout(mark, 300); });
})();
