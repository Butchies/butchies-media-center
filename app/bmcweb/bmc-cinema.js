/* Butchies Kino Design – kompletter Kinosaal als eigenes Theme
   Wird aktiv, wenn Design „Kino“ gewählt ist.
*/
(function () {
  if (window.__bmcKinoDesign) return;
  window.__bmcKinoDesign = true;

  const GOLD = '#d4af37';

  function isKino() {
    return document.documentElement.classList.contains('bmc-kino');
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

  function renderCinemaHome(items) {
    const main = document.querySelector('.mainAnimatedPage') || document.querySelector('#indexPage') || document.body;
    if (!main) return;

    main.innerHTML = `
      <style>
        #kino-home{min-height:100vh;background:#0a0908;color:#f0e6d0;padding:40px 20px}
        #kino-home h1{text-align:center;color:${GOLD};letter-spacing:6px;font-size:42px;margin:20px 0 10px}
        #kino-home .sub{text-align:center;opacity:.6;margin-bottom:40px;font-size:16px}
        .wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:24px;max-width:1100px;margin:0 auto}
        .poster{background:#1a140c;border:8px solid ${GOLD};border-radius:2px;cursor:pointer;transition:.3s;overflow:hidden}
        .poster:hover{transform:scale(1.04);box-shadow:0 10px 40px rgba(212,175,55,.25)}
        .poster img{width:100%;aspect-ratio:2/3;object-fit:cover;display:block}
        .poster .name{padding:12px;text-align:center;font-size:14px}
        #curtain-stage{display:none;position:fixed;inset:0;background:#000;z-index:9999}
        .curtain{position:absolute;top:0;bottom:0;width:50%;background:linear-gradient(#4a0000,#8b0000);transition:transform 6s ease}
        .curtain.left{left:0}
        .curtain.right{right:0}
        .curtain.open-l{transform:translateX(-100%)}
        .curtain.open-r{transform:translateX(100%)}
        #screen{position:absolute;inset:10%;background:#111;opacity:0;transition:opacity 2s 1.5s;display:flex;align-items:center;justify-content:center;font-size:26px;color:#fff;text-align:center}
        #screen.show{opacity:1}
      </style>
      <div id="kino-home">
        <h1>KINO</h1>
        <div class="sub">Neuerscheinungen</div>
        <div class="wall" id="kinoWall"></div>
      </div>
      <div id="curtain-stage">
        <div class="curtain left" id="cLeft"></div>
        <div class="curtain right" id="cRight"></div>
        <div id="screen"></div>
      </div>
    `;

    const wall = document.getElementById('kinoWall');
    items.forEach(it => {
      const p = document.createElement('div');
      p.className = 'poster';
      const img = it.ImageTags && it.ImageTags.Primary
        ? window.ApiClient.getImageUrl(it.Id, { type: 'Primary', maxHeight: 700 })
        : '';
      p.innerHTML = img ? `<img src="${img}"><div class="name">${it.Name}</div>` : `<div class="name" style="padding:60px 10px">${it.Name}</div>`;
      p.onclick = () => openCurtain(it);
      wall.appendChild(p);
    });
  }

  function openCurtain(item) {
    document.getElementById('kino-home').style.display = 'none';
    document.getElementById('curtain-stage').style.display = 'block';
    setTimeout(() => {
      document.getElementById('cLeft').classList.add('open-l');
      document.getElementById('cRight').classList.add('open-r');
    }, 500);
    setTimeout(() => {
      const s = document.getElementById('screen');
      s.classList.add('show');
      s.innerHTML = `${item.Name}<br><small style="font-size:18px;opacity:.6">startet...</small>`;
    }, 4000);
  }

  async function activate() {
    if (!isKino()) return;
    if (location.hash && location.hash !== '#/home' && location.hash !== '#/') return;
    const items = await loadNewReleases();
    renderCinemaHome(items);
  }

  const obs = new MutationObserver(() => {
    if (isKino()) activate();
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('hashchange', activate);
  setTimeout(activate, 800);
})();
