/* Butchies Media Center: drei schlichte Symbole oben links auf den Unterseiten (wie bei Emby):
   ‹ Zurück · ⌂ Startseite · ☰ Menü (öffnet das Profil-Menü: Profil, Einstellungen, Abmelden …).
   Auf der Startseite bleibt das normale Profil-Symbol. Eigener Code. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.bmcNav{position:fixed;top:12px;left:56px;z-index:1250;display:none;align-items:center;gap:2px}' +
    'body.bmcBack .bmcNav{display:flex}' +
    '.bmcNav button{width:38px;height:38px;border:0;padding:0;margin:0;display:flex;align-items:center;justify-content:center;' +
    'cursor:pointer;color:#fff;background:none;opacity:.9;filter:drop-shadow(0 0 3px rgba(0,0,0,.7))}' +
    '.bmcNav button:hover,.bmcNav button:focus-visible{opacity:1;transform:scale(1.12);outline:none}' +
    '.bmcNav svg{width:28px;height:28px;fill:currentColor}' +
    // Profil-Symbol unsichtbar, aber vorhanden (das Menü hängt daran)
    'body.bmcSub header.MuiAppBar-root .MuiIconButton-root:has(.MuiAvatar-root){opacity:0!important;pointer-events:none!important}' +
    '@media (max-width:700px){.bmcNav{left:4px}}';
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
    var a = document.querySelector('header.MuiAppBar-root .MuiIconButton-root:has(.MuiAvatar-root)');
    if (a) a.click();
  });

  // Unterseite = alles außer Startseite, Anmeldung und Player
  function sub() {
    var h = (location.hash || '').replace(/[?].*$/, '');
    return !(h === '' || h === '#' || h === '#/' || /^#\/(home|login|selectserver|startup|video)/i.test(h));
  }
  function sync() {
    if (!document.body) return;
    if (!nav.isConnected) document.body.appendChild(nav);
    var s = sub();
    document.body.classList.toggle('bmcSub', s);
    document.body.classList.toggle('bmcBack', s);
  }
  addEventListener('hashchange', sync);
  setInterval(sync, 400); sync();
})();
