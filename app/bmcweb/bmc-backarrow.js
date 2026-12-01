/* Butchies Media Center: drei schlichte Symbole oben links auf der Filmseite (wie bei Emby):
   ‹ Zurück · ⌂ Startseite · ☰ Menü (öffnet das Profil-Menü: Profil, Einstellungen, Abmelden …).
   Auf der Startseite und den Listen bleibt die normale Kopfzeile. Eigener Code. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.bmcNav{position:fixed;top:12px;left:56px;z-index:1250;display:none;align-items:center;gap:2px}' +
    'body.bmcBack:has(#itemDetailPage:not(.hide)) .bmcNav{display:flex}' +
    '.bmcNav button{width:38px;height:38px;border:0;padding:0;margin:0;display:flex;align-items:center;justify-content:center;' +
    'cursor:pointer;color:#fff;background:none;opacity:.9;filter:drop-shadow(0 0 3px rgba(0,0,0,.7))}' +
    '.bmcNav button:hover,.bmcNav button:focus-visible{opacity:1;transform:scale(1.12);outline:none}' +
    '.bmcNav svg{width:28px;height:28px;fill:currentColor}' +
    // Filmseite: sonst keine Leisten oben – Kopfzeile unsichtbar, aber vorhanden (das Menü hängt am Profil-Symbol darin)
    'body.bmcSub:has(#itemDetailPage:not(.hide)) header.MuiAppBar-root{opacity:0!important;pointer-events:none!important}' +
    // das unsichtbare Profil-Symbol sitzt genau unter ☰, damit das Menü dort aufgeht
    'body.bmcSub:has(#itemDetailPage:not(.hide)) header.MuiAppBar-root .MuiIconButton-root:has(.MuiAvatar-root){position:fixed!important;top:12px!important;left:136px!important;' +
    'width:38px!important;height:38px!important;margin:0!important;transform:none!important}' +
    // Darstellung „Mobil“: die alte Kopfzeile ist sichtbar – unsere Symbole sitzen dann IN ihr (eine Reihe mit Cast, Suche, Profil)
    '.headerLeft>.bmcNav{position:static}' +
    'body.bmcBack:has(#itemDetailPage:not(.hide)) .headerLeft:has(>.bmcNav)>:not(.bmcNav){display:none!important}' +
    '@media (max-width:700px){.bmcNav{left:4px}body.bmcSub:has(#itemDetailPage:not(.hide)) header.MuiAppBar-root .MuiIconButton-root:has(.MuiAvatar-root){left:84px!important}}';
  document.head.appendChild(css);

  var P = {
    back: 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z',
    home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
    menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z'
  };
  var nav = document.createElement('div');
  nav.className = 'bmcNav';
  function add(key, title, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.title = title; b.setAttribute('aria-label', title);
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + P[key] + '"/></svg>';
    b.addEventListener('click', fn);
    nav.appendChild(b);
  }
  add('back', 'Zurück', function () { if (history.length > 1) history.back(); else location.hash = '#/home'; });
  add('home', 'Startseite', function () { location.hash = '#/home'; });
  add('menu', 'Menü', function () {
    if (nav.parentNode !== document.body) {          // alte Kopfzeile: ihr Profil-Knopf öffnet Profil/Einstellungen/Abmelden
      var u = document.querySelector('.skinHeader .headerUserButton');
      if (u) u.click();
      return;
    }
    var a = document.querySelector('header.MuiAppBar-root .MuiIconButton-root:has(.MuiAvatar-root)');
    if (a) a.click();
  });

  // nur die Filmseite (Film, Serie, Folge …): dort nur diese drei Symbole, sonst keine Leisten
  function sub() { return /^#\/details/i.test(location.hash || ''); }
  function sync() {
    if (!document.body) return;
    var s = sub();
    var old = document.querySelector('.skinHeader.focuscontainer-x .headerLeft');
    var host = s && old && old.closest('.skinHeader').getBoundingClientRect().height > 0 ? old : document.body;
    if (nav.parentNode !== host) host.insertBefore(nav, host === old ? old.firstChild : null);
    document.body.classList.toggle('bmcSub', s);
    document.body.classList.toggle('bmcBack', s);
  }
  addEventListener('hashchange', sync);
  setInterval(sync, 400); sync();
})();
