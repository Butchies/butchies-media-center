/* Butchies Media Center: Jellyfin-Logo und -Name in der Oberfläche durch Butchies ersetzen. Eigener Code. */
(function () {
  var NAME = 'Butchies Media Center';
  var ICON = 'bmc/brand/icon.png';
  function fix(root) {
    var imgs = (root || document).querySelectorAll('img[src*="icon-transparent"], img[src*="banner-light"], img[src*="banner-dark"]');
    for (var i = 0; i < imgs.length; i++) {
      var s = imgs[i].getAttribute('src') || '';
      imgs[i].src = s.indexOf('icon-transparent') >= 0 ? ICON : (s.indexOf('banner-dark') >= 0 ? 'bmc/brand/banner-dark.png' : 'bmc/brand/banner-light.png');
    }
    if (/^Jellyfin\b/.test(document.title)) document.title = document.title.replace(/^Jellyfin/, NAME);
  }
  new MutationObserver(function () { fix(); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  var t = document.querySelector('title');
  if (t) new MutationObserver(function () { fix(); }).observe(t, { childList: true, characterData: true, subtree: true });
  fix();
})();
