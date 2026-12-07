/* Butchies Kino Modus – kompletter Ablauf */
(function () {
  if (window.__bmcCinema) return;
  window.__bmcCinema = true;

  const GOLD = '#d4af37';

  function injectButton() {
    const hero = document.querySelector('.homeHero') || document.querySelector('[class*="hero"]') || document.querySelector('.homeSectionsContainer');
    if (!hero || document.getElementById('bmc-kino-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'bmc-kino-btn';
    btn.innerHTML = '▶ KINO MODUS';
    btn.style.cssText = `
      position:absolute;right:40px;bottom:40px;z-index:20;
      background:linear-gradient(180deg,#2a2410,#1a160c);
      border:2px solid ${GOLD};color:${GOLD};padding:14px 28px;
      border-radius:8px;font-weight:600;letter-spacing:1px;cursor:pointer;
      box-shadow:0 0 20px rgba(212,175,55,.4);
    `;
    btn.onclick = () => location.hash = '#/kino';
    hero.style.position = 'relative';
    hero.appendChild(btn);
  }

  async function loadNewReleases() {
    const api = window.ApiClient;
    if (!api) return [];
    try {
      const r = await api.getItems(api.getCurrentUserId(), {
        IncludeItemTypes: 'Movie',
        SortBy: 'PremiereDate,ProductionYear',
        SortOrder: 'Descending',
        Limit: 12,
        Recursive: true,
        ImageTypeLimit: 1,
        EnableImageTypes: 'Primary'
      });
      return r.Items || [];
    } catch (e) { return []; }
  }

  function renderLobby(items) {
    const main = document.querySelector('.mainAnimatedPage') || document.body;
    main.innerHTML = `
      <style>
        #kino-root{position:fixed;inset:0;background:#0a0908;color:#f0e6d0;z-index:9999;overflow:auto}
        .lobby{min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:40px 20px}
        .wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:24px;max-width:1100px;width:100%;margin-top:20px}
        .poster{background:#1a140c;border:8px solid ${GOLD};cursor:pointer;text-align:center;transition:.3s;aspect-ratio:2/3;display:flex;flex-direction:column}
        .poster:hover{transform:scale(1.05)}
        .poster img{width:100%;flex:1;object-fit:cover}
        .poster span{padding:8px;font-size:13px}
        .back{position:absolute;top:20px;left:20px;color:${GOLD};cursor:pointer;font-size:18px}
        #curtain-stage{display:none;position:fixed;inset:0;background:#000;z-index:10000}
        .curtain{position:absolute;top:0;bottom:0;width:50%;background:linear-gradient(#4a0000,#8b0000);transition:transform 5.5s ease}
        .curtain.left{left:0}
        .curtain.right{right:0}
        .curtain.open.left{transform:translateX(-100%)}
        .curtain.open.right{transform:translateX(100%)}
        #screen{position:absolute;inset:10%;background:#111;opacity:0;transition:opacity 2s 1.5s;display:flex;align-items:center;justify-content:center;font-size:24px}
        #screen.show{opacity:1}
      </style>
      <div id="kino-root">
        <div class="back" onclick="location.hash='#'">← Zurück</div>
        <div class="lobby">
          <h1 style="color:${GOLD};letter-spacing:3px">KINO EINGANG</h1>
          <p>Neuerscheinungen</p>
          <div class="wall" id="wall"></div>
        </div>
      </div>
      <div id="curtain-stage">
        <div class="curtain left" id="cL"></div>
        <div class="curtain right" id="cR"></div>
        <div id="screen"></div>
      </div>
    `;
    const wall = document.getElementById('wall');
    items.forEach(it => {
      const p = document.createElement('div');
      p.className = 'poster';
      const img = it.ImageTags && it.ImageTags.Primary
        ? window.ApiClient.getImageUrl(it.Id, { type: 'Primary', maxHeight: 600 })
        : '';
      p.innerHTML = img ? `<img src="${img}"><span>${it.Name}</span>` : `<span>${it.Name}</span>`;
      p.onclick = () => enterHall(it);
      wall.appendChild(p);
    });
  }

  function enterHall(item) {
    document.getElementById('kino-root').style.display = 'none';
    document.getElementById('curtain-stage').style.display = 'block';
    // Hier könntest du Audio abspielen: new Audio('crowd.mp3').play();
    setTimeout(() => {
      document.getElementById('cL').classList.add('open');
      document.getElementById('cR').classList.add('open');
    }, 600);
    setTimeout(() => {
      const s = document.getElementById('screen');
      s.classList.add('show');
      s.textContent = item.Name + ' startet...';
      // Später: location.hash = '#/details?id=' + item.Id;
    }, 4000);
  }

  async function showKino() {
    if (location.hash !== '#/kino') return;
    const items = await loadNewReleases();
    renderLobby(items);
  }

  const obs = new MutationObserver(() => {
    injectButton();
    if (location.hash === '#/kino') showKino();
  });
  obs.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('hashchange', showKino);
})();
