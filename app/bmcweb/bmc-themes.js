/* Butchies Media Center: macht zusätzliche Designs (z. B. Abyss, Kino) in Jellyfin unter
   Einstellungen → Anzeige → Design wählbar. Eigener Code; die Designs selbst bleiben unverändert.
   Ablauf: Jellyfin setzt beim Wählen <html data-theme="abyss">. Abyss baut auf dem Jellyfin-Design
   „Dark“ auf und erwartet data-theme="dark“ – daher wird stattdessen "dark" gesetzt und die
   Abyss-Dateien (link[data-bmc-theme="abyss"]) eingeschaltet. Jedes andere Design schaltet sie aus.
   Im Admin-Dashboard bleibt es wie im echten Jellyfin beim Standard-Aussehen. */
(function () {
  var html = document.documentElement;
  var EXTRA = { abyss: 'dark', nebula: 'dark', jellyfish: 'dark', netflin: 'dark', neutralfin: 'dark', kino: 'dark' };
  var active = null;
  var spotlight = null;
  var kinoScript = null;
  var st = document.createElement('style');
  st.textContent = 'html:not(.bmc-abyss):not(.bmc-nebula) .featurediframe{display:none!important}';
  (document.head || html).appendChild(st);

  function dashboard() { return /^#\/(dashboard|configurationpage)/i.test(location.hash || ''); }

  function apply() {
    var on = !!active && !dashboard();
    var links = document.querySelectorAll('link[data-bmc-theme]');
    for (var i = 0; i < links.length; i++) {
      var use = on && links[i].getAttribute('data-bmc-theme') === active;
      links[i].media = use ? 'all' : 'not all';
    }
    html.classList.toggle('bmc-abyss', on && active === 'abyss');
    html.classList.toggle('bmc-nebula', on && active === 'nebula');
    html.classList.toggle('bmc-kino', on && active === 'kino');

    var silkBand = false; try { silkBand = localStorage.getItem('bmcSilkBand') === '1'; } catch (e) { /* aus */ }
    var noBand = false; try { noBand = window.BMC_TV && localStorage.getItem('bmcTvBand') === '0'; } catch (e) { /* mit Laufband */ }
    if ((active === 'abyss' || active === 'nebula') && !spotlight && !(window.BMC_SILK && !silkBand) && !noBand) {
      spotlight = document.createElement('script');
      spotlight.src = 'ui/spotlight-loader.js';
      (document.body || html).appendChild(spotlight);
    }

    // Kino-Script laden, wenn das Design aktiv ist (gleiche Methode wie Spotlight)
    if (active === 'kino' && !kinoScript) {
      kinoScript = document.createElement('script');
      kinoScript.src = 'bmcweb/bmc-cinema.js';
      (document.body || html).appendChild(kinoScript);
    }
  }

  var orig = html.setAttribute;
  html.setAttribute = function (name, value) {
    if (String(name).toLowerCase() === 'data-theme') {
      var v = String(value);
      if (EXTRA[v]) { active = v; value = EXTRA[v]; } else { active = null; }
      var r = orig.call(this, name, value);
      apply();
      return r;
    }
    return orig.apply(this, arguments);
  };
  var cur = html.getAttribute('data-theme');
  if (cur && EXTRA[cur]) { html.setAttribute('data-theme', cur); }
  addEventListener('hashchange', apply);
  addEventListener('popstate', apply);
  ['pushState', 'replaceState'].forEach(function (k) {
    var f = history[k];
    history[k] = function () { var r = f.apply(this, arguments); setTimeout(apply, 0); return r; };
  });
  var last = location.href;
  setInterval(function () { if (location.href !== last) { last = location.href; apply(); } }, 500);
  apply();
})();
