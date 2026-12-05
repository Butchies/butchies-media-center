/* Butchies Media Center – eigene Einstellungen (Einstellungen → Startseite → „Butchies“).
   Gespeichert pro Gerät/Browser in localStorage 'bmc-opts'. Eigener Code. */
(function () {
  'use strict';
  var KEY = 'bmc-opts';
  var DEF = { hero: true, heroCount: 10, heroSource: 'released', splash: true, splashReload: true, splashSound: true };
  function load() { var o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {} var r = {}; for (var k in DEF) r[k] = (k in o) ? o[k] : DEF[k]; return r; }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} apply(); }
  function apply() { document.documentElement.classList.toggle('bmc-nohero', load().hero === false); }
  window.BmcOpts = { load: load, save: save };
  apply();

  function sel(id, label, opts, val, hint) {
    return '<div class="bmc-opt"><label for="' + id + '">' + label + '</label><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' + (hint ? '<div class="bmc-hint">' + hint + '</div>' : '') + '</div>';
  }
  function chk(id, label, val, hint) {
    return '<div class="bmc-opt"><label class="bmc-chk"><input type="checkbox" id="' + id + '"' + (val ? ' checked' : '') + '><span>' + label + '</span></label>' + (hint ? '<div class="bmc-hint">' + hint + '</div>' : '') + '</div>';
  }
  function build(host) {
    if (document.getElementById('bmcOpts')) return;
    var o = load(), box = document.createElement('div'); box.id = 'bmcOpts'; box.className = 'bmc-opts';
    box.innerHTML = '<h2>Butchies</h2><p class="bmc-hint">Diese Einstellungen gelten für dieses Gerät und wirken nach dem Neuladen der Seite.</p>' +
      '<div class="bmc-card"><h3>Kopfbild oben auf der Startseite</h3>' +
      chk('boHero', 'Kopfbild anzeigen', o.hero) +
      sel('boCount', 'Anzahl der Einträge', [[5, '5'], [10, '10'], [15, '15'], [20, '20']], o.heroCount) +
      sel('boSource', 'Was wird gezeigt?', [['released', 'Kürzlich veröffentlichte Filme'], ['added', 'Zuletzt hinzugefügte Filme und Serien']], o.heroSource, 'Es kommen nur Einträge mit Hintergrundbild vor.') + '</div>' +
      '<div class="bmc-card"><h3>Start-Animation</h3>' +
      chk('boSplash', 'Start-Animation nach der Anmeldung zeigen', o.splash) +
      chk('boReload', 'Auch beim erneuten Aufrufen der Seite zeigen (nicht bei Aktualisieren)', o.splashReload) +
      chk('boSound', 'Ton abspielen (wenn der Browser es erlaubt)', o.splashSound, 'Nach einem Aktualisieren sperren Browser den Ton, solange du nicht auf der Seite geklickt hast.') + '</div>' +
      '<div class="bmc-msg" id="boMsg" role="status"></div>';
    host.appendChild(box);
    function read() {
      return { hero: box.querySelector('#boHero').checked, heroCount: +box.querySelector('#boCount').value, heroSource: box.querySelector('#boSource').value,
        splash: box.querySelector('#boSplash').checked, splashReload: box.querySelector('#boReload').checked, splashSound: box.querySelector('#boSound').checked };
    }
    box.addEventListener('change', function () {
      save(read()); var m = box.querySelector('#boMsg'); m.textContent = 'Gespeichert. Lade die Startseite neu, damit es wirkt.'; m.className = 'bmc-msg ok';
    });
  }
  function scan() {
    if (!/#\/(mypreferenceshome|settings\/homescreen)/i.test(location.hash || '')) return;
    var s = document.getElementById('selectHomeSection1'); if (!s) return;
    var host = s.closest('.homeScreenSettingsContainer') || s.closest('form') || s.parentElement;
    if (host) build(host.parentElement && host.parentElement.querySelector('#bmcOpts') ? host.parentElement : (host.parentElement || host));
  }
  setInterval(scan, 1000);
})();
