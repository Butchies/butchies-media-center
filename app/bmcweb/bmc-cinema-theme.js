/* Butchies Kino Theme – eigenes Design unter Einstellungen → Anzeige */
(function () {
  if (window.__bmcCinemaTheme) return;
  window.__bmcCinemaTheme = true;

  // Theme in die Auswahl einhängen
  function patchThemeSelect() {
    const selects = document.querySelectorAll('select');
    selects.forEach(sel => {
      if (sel.querySelector('option[value="kino"]')) return;
      const opt = document.createElement('option');
      opt.value = 'kino';
      opt.textContent = 'Kino';
      sel.appendChild(opt);
    });
  }

  // CSS für das Theme laden
  function ensureThemeCss() {
    if (document.querySelector('link[data-bmc-theme="kino"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'bmcweb/bmc-kino.css';
    link.setAttribute('data-bmc-theme', 'kino');
    link.media = 'not all';
    document.head.appendChild(link);
  }

  ensureThemeCss();

  const obs = new MutationObserver(patchThemeSelect);
  obs.observe(document.body, { childList: true, subtree: true });
  patchThemeSelect();
})();
