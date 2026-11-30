/* Butchies Media Center: Zurück-Pfeil oben links (wie bei Emby) auf den Unterseiten (Filmseite, Listen …).
   An der Stelle sitzt sonst das Profil-Symbol; es ist dort ausgeblendet und auf der Startseite weiter da. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    '.bmcBackBtn{position:fixed;top:14px;left:62px;z-index:1250;width:38px;height:38px;border:0;padding:0;margin:0;' +
    'display:none;align-items:center;justify-content:center;cursor:pointer;color:#fff;background:none;opacity:.9;' +
    'filter:drop-shadow(0 0 3px rgba(0,0,0,.7))}' +
    '.bmcBackBtn:hover,.bmcBackBtn:focus-visible{opacity:1;transform:scale(1.12);outline:none}' +
    '.bmcBackBtn svg{width:30px;height:30px;fill:currentColor}' +
    'body.bmcBack .bmcBackBtn{display:flex}' +
    'body.bmcSub header.MuiAppBar-root .MuiIconButton-root:has(.MuiAvatar-root){display:none!important}' +
    '@media (max-width:700px){.bmcBackBtn{left:10px}}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'bmcBackBtn'; btn.title = 'Zurück'; btn.setAttribute('aria-label', 'Zurück');
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>';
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
