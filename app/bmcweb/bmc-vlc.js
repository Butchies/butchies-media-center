/* Butchies: Knopf „In VLC“ auf der Detailseite (nur Android/ChromeOS). Öffnet die Originaldatei direkt in der VLC-App –
   VLC spielt auch Formate, die der Browser nicht kann (H.265, AC3, DTS). */
(function () {
  var ua = navigator.userAgent || '';
  if (!/Android|CrOS/.test(ua)) return;
  function add() {
    var page = document.querySelector('#itemDetailPage:not(.hide)');
    if (!page) return;
    var row = page.querySelector('.mainDetailButtons');
    if (!row || row.querySelector('.bmcVlc')) return;
    var id = (/[?&]id=([0-9a-f]+)/i.exec(location.hash) || [])[1];
    var api = window.ApiClient;
    if (!id || !api) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'button-flat detailButton emby-button bmcVlc'; b.title = 'In VLC abspielen';
    b.innerHTML = '<div class="detailButton-content"><span class="material-icons detailButton-icon" aria-hidden="true">open_in_new</span><span class="detailButton-icon-text">VLC</span></div>';
    b.onclick = function () {
      api.getItem(api.getCurrentUserId(), id).then(function (it) {
        if (!it || !(it.MediaType === 'Video')) return;
        var u = api.serverAddress() + '/Videos/' + id + '/stream?static=true&api_key=' + encodeURIComponent(api.accessToken());
        var m = /^(https?):\/\/(.*)$/.exec(u);
        location.href = 'intent://' + m[2] + '#Intent;scheme=' + m[1] + ';package=org.videolan.vlc;type=video/*;S.title=' +
          encodeURIComponent(it.Name || '') + ';S.browser_fallback_url=' + encodeURIComponent('https://play.google.com/store/apps/details?id=org.videolan.vlc') + ';end';
      });
    };
    row.appendChild(b);
  }
  new MutationObserver(add).observe(document.documentElement, { childList: true, subtree: true });
})();
