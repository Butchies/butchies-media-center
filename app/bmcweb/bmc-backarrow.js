/* Butchies Media Center: Zurück-Pfeil oben links (wie bei Emby) auf den Unterseiten (Filmseite, Listen …).
   An der Stelle sitzt sonst das Profil-Symbol; es ist dort ausgeblendet und auf der Startseite weiter da. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.bmcBackBtn{position:fixed;top:12px;left:68px;z-index:1250;width:42px;height:42px;border-radius:50%;border:0;padding:0;' +
    'display:none;align-items:center;justify-content:center;cursor:pointer;color:#fff;background:rgba(0,0,0,.28);' +
    '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}' +
    '.bmcBackBtn:hover,.bmcBackBtn:focus-visible{background:rgba(255,255,255,.22);outline:none}' +
    '.bmcBackBtn svg{width:26px;height:26px;fill:currentColor}' +
    'body.bmcBack .bmcBackBtn{display:flex}' +
    'body.bmcSub header.MuiAppBar-root .MuiIconButton-root:has(.MuiAvatar-root){display:none!important}' +
    '@media (max-width:700px){.bmcBackBtn{left:10px}}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'bmcBackBtn'; btn.title = 'Zurück'; btn.setAttribute('aria-label', 'Zurück');
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>';
  btn.addEventListener('click', function () {
    if (history.length > 1) history.back(); else location.hash = '#/home';
  });

  // Unterseite = alles außer Startseite, Anmeldung und Player. Dort: Profil-Symbol weg (nur auf der Startseite sichtbar)
  function sub() {
    var h = (location.hash || '').replace(/[?].*$/, '');
    return !(h === '' || h === '#' || h === '#/' || /^#\/(home|login|selectserver|startup|video)/i.test(h));
  }
  function wanted() {
    // eigener Zurück-Pfeil von Jellyfin schon da (z. B. in den Einstellungen)? → keinen zweiten
    return sub() && !document.querySelector('header.MuiAppBar-root [data-testid="ArrowBackIcon"]');
  }
  function sync() {
    if (!btn.isConnected && document.body) document.body.appendChild(btn);
    if (!document.body) return;
    document.body.classList.toggle('bmcSub', sub());
    document.body.classList.toggle('bmcBack', wanted());
  }
  addEventListener('hashchange', sync);
  setInterval(sync, 500); sync();
})();
