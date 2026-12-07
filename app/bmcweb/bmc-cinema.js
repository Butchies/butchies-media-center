/* Butchies Kino Modus – komplette Funktion
   - Eigene Seite #/kino
   - Eingang mit Posterwand (nur Neuerscheinungen)
   - Vorhang-Animation
   - Übergang zum Film
*/
(function () {
  if (window.__bmcCinemaFull) return;
  window.__bmcCinemaFull = true;

  const GOLD = '#d4af37';

  function injectEntry() {
    if (document.getElementById('bmc-kino-entry')) return;
    const nav = document.querySelector('.headerTop') || document.querySelector('.skinHeader') || document.body;
    const btn = document.createElement('button');
    btn.id = 'bmc-kino-entry';
    btn.textContent = 'Kino';
    btn.style.cssText = `
      margin-left:12px;padding:6px 14px;border-radius:6px;
      background:transparent;border:1px solid ${GOLD};color:${GOLD};
      font-weight:600;cursor:pointer;font-size:14px;
    `;
    btn.onclick = () => location.hash = '#/kino';
    nav.appendChild(btn);
  }

  async function getNewReleases() {
    const api = window.ApiClient;
    if (!api) return [];
    try {
      const res = await api.getItems(api.getCurrentUserId(), {
        IncludeItemTypes: 'Movie',
        SortBy: 'PremiereDate,ProductionYear',
        SortOrder: 'Descending',
        Limit: 15,
        Recursive: true,
        ImageTypeLimit: 1,
        EnableImageTypes: 'Primary,Backdrop'
      });
      return res.Items || [];
    } catch (e) {
      console.error('Kino: Filme laden fehlgeschlagen', e);
      return [];
    }
  }

  function showLobby(items) {
    const root = document.querySelector('.mainAnimatedPage') || document.body;
    root.innerHTML = `
      <style>
        #kino-lobby{position:fixed;inset:0;background:#0a0908;color:#f0e6d0;z-index:9000;overflow:auto;padding:40px 20px}
        #kino-lobby h1{color:${GOLD};text-align:center;letter-spacing:4px;margin-bottom:8px}
        #kino-lobby .sub{text-align:center;opacity:.7;margin-bottom:30px}
        .poster-wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:20px;max-width:1200px;margin:0 auto}
        .poster{background:#1a140c;border:6px solid ${GOLD};border-radius:4px;cursor:pointer;overflow:hidden;transition:.25s}
        .poster:hover{transform:translateY(-8px);box-shadow:0 12px 30px rgba(212,175,55,.3)}
        .poster img{width:100%;aspect-ratio:2/3;object-fit:cover;display:block}
        .poster .title{padding:10px;text-align:center;font-size:13px;font-weight:500}
        .back-btn{position:absolute;top:20px;left:20px;color:${GOLD};cursor:pointer;font-size:18px;z-index:10}
        #curtain-layer{display:none;position:fixed;inset:0;background:#000;z-index:9500}
        .curtain{position:absolute;top:0;bottom:0;width:50%;background:linear-gradient(to bottom,#5a0000,#a00000);transition:transform 6s cubic-bezier(.4,0,.2,1)}
        .curtain.left{left:0}
        .curtain.right{right:0}
        .curtain.open-left{transform:translateX(-105%)}
        .curtain.open-right{transform:translateX(105%)}
        #film-screen{position:absolute;inset:8%;background:#111;opacity:0;transition:opacity 2.5s 2s;display:flex;align-items:center;justify-content:center;font-size:28px;color:#fff;text-align:center;padding:40px}
        #film-screen.visible{opacity:1}
      </style>
      <div id="kino-lobby">
        <div class="back-btn" onclick="location.hash='#'">← Zurück</div>
        <h1>KINO</h1>
        <div class="sub">Neuerscheinungen</div>
        <div class="poster-wall" id="posterWall"></div>
      </div>
      <div id="curtain-layer">
        <div class="curtain left" id="curL"></div>
        <div class="curtain right" id="curR"></div>
        <div id="film-screen"></div>
      </div>
    `;

    const wall = document.getElementById('posterWall');
    items.forEach(item => {
      const div = document.createElement('div');
      div.className = 'poster';
      const imgUrl = (item.ImageTags && item.ImageTags.Primary)
        ? window.ApiClient.getImageUrl(item.Id, { type: 'Primary', maxHeight: 800 })
        : '';
      div.innerHTML = imgUrl
        ? `<img src="${imgUrl}" alt=""><div class="title">${item.Name}</div>`
        : `<div class="title" style="padding:40px 10px">${item.Name}</div>`;
      div.onclick = () => startCinema(item);
      wall.appendChild(div);
    });
  }

  function startCinema(item) {
    document.getElementById('kino-lobby').style.display = 'none';
    document.getElementById('curtain-layer').style.display = 'block';

    setTimeout(() => {
      document.getElementById('curL').classList.add('open-left');
      document.getElementById('curR').classList.add('open-right');
    }, 400);

    setTimeout(() => {
      const screen = document.getElementById('film-screen');
      screen.classList.add('visible');
      screen.innerHTML = `<div>${item.Name}<br><small style="font-size:16px;opacity:.7">startet...</small></div>`;
    }, 3500);
  }

  async function openKino() {
    if (location.hash !== '#/kino') return;
    const items = await getNewReleases();
    showLobby(items);
  }

  const observer = new MutationObserver(() => {
    injectEntry();
    if (location.hash === '#/kino') openKino();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  window.addEventListener('hashchange', openKino);
  injectEntry();
})();
