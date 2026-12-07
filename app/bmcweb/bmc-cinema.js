/* Butchies Kino Modus – eigene Seite nur mit Neuerscheinungen */
(function () {
  if (window.__bmcCinema) return;
  window.__bmcCinema = true;

  function injectButton() {
    const hero = document.querySelector('.homeHero') || document.querySelector('[class*="hero"]') || document.querySelector('.homeSectionsContainer');
    if (!hero || document.getElementById('bmc-kino-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'bmc-kino-btn';
    btn.innerHTML = '▶ KINO MODUS';
    btn.style.cssText = `
      position: absolute; right: 40px; bottom: 40px;
      background: linear-gradient(180deg,#2a2410,#1a160c);
      border: 2px solid #d4af37; color: #d4af37;
      padding: 14px 28px; border-radius: 8px; font-weight: 600;
      letter-spacing: 1px; cursor: pointer; z-index: 20;
      box-shadow: 0 0 20px rgba(212,175,55,.4);
    `;
    btn.onclick = openKino;
    hero.style.position = 'relative';
    hero.appendChild(btn);
  }

  function openKino() {
    location.hash = '#/kino';
  }

  function renderKino() {
    if (location.hash !== '#/kino') return;
    const main = document.querySelector('.mainAnimatedPage') || document.body;
    main.innerHTML = `
      <div style="padding:40px;text-align:center;color:#d4af37">
        <h1>KINO MODUS</h1>
        <p>Nur Neuerscheinungen</p>
        <button onclick="history.back()" style="margin-top:20px">← Zurück</button>
      </div>
    `;
    // Hier später die Poster-Wand + API-Abfrage einbauen
  }

  const obs = new MutationObserver(() => {
    injectButton();
    if (location.hash === '#/kino') renderKino();
  });
  obs.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('hashchange', renderKino);
})();
