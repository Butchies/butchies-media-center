/* Butchies Media Center: wählbarer Zusatz-Player (nur Direkt-Stream, nichts wird umgewandelt).
   – Einstellungen → Wiedergabe: „Alternativer Player“ (gilt für dieses Gerät, wird im Browser gespeichert).
   – Filmseite: ist ein anderer Player gewählt, erscheint neben „Abspielen“ ein Knopf, der den Film unverändert
     (Original-Datei, mit allen Tonspuren/Untertiteln) an den gewählten Player übergibt.
   Eigener Code, keine Fremdbibliothek. */
(function () {
  var KEY = 'bmcAltPlayer';
  var CHOICES = [
    ['web', 'Eingebauter Web-Player (Standard)'],
    ['butchies', 'Butchies-Player – entschlüsselt im Browser (x265/HEVC, DTS, AC3, TrueHD)'],
    ['h265web', 'h265web.js – HEVC-Testplayer (AAC-Ton)'],
    ['m3u', 'Playlist-Datei (.m3u) – öffnet im VLC, PotPlayer, mpv oder Kodi des PCs'],
    ['android-vlc', 'Android: VLC'],
    ['android-mx', 'Android: MX Player'],
    ['ios-vlc', 'iPhone/iPad: VLC'],
    ['copy', 'Nur den Direkt-Link kopieren']
  ];
  var NAMES = { butchies: 'Butchies-Player', h265web: 'h265web.js', m3u: 'Playlist-Datei', 'android-vlc': 'VLC', 'android-mx': 'MX Player', 'ios-vlc': 'VLC', copy: 'Link kopieren' };

  function get() { try { return localStorage.getItem(KEY) || 'web'; } catch (e) { return 'web'; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* ohne Speicher bleibt es beim Standard */ } }
  function msg(t) { if (window.Dashboard && Dashboard.alert) Dashboard.alert(t); else alert(t); }

  /* ---------- Einstellung (Wiedergabe-Seite) ---------- */
  function patchSettings() {
    var sel = document.querySelector('#selectAudioLanguage');
    if (!sel || document.querySelector('#bmcAltPlayer')) return;
    var box = sel.closest('.selectContainer') || sel.parentNode;
    var wrap = document.createElement('div');
    wrap.className = 'selectContainer';
    wrap.innerHTML = '<select is="emby-select" id="bmcAltPlayer" label="Alternativer Player (dieses Gerät)"></select>' +
      '<div class="fieldDescription">Gilt nur für dieses Gerät. Der Film wird immer unverändert (Direkt-Stream) übergeben – ' +
      'das NAS rechnet nichts um. Bei „Standard“ spielt wie bisher der Browser.</div>';
    var s = wrap.querySelector('select');
    CHOICES.forEach(function (c) { var o = document.createElement('option'); o.value = c[0]; o.textContent = c[1]; s.appendChild(o); });
    s.value = get();
    s.addEventListener('change', function () { set(s.value); });
    box.parentNode.insertBefore(wrap, box);
  }

  /* ---------- Knopf auf der Filmseite ---------- */
  function api() { return window.ApiClient; }
  function origin() {
    var a = api(), base = (a && a.serverAddress && a.serverAddress()) || location.origin;
    return String(base).replace(/\/+$/, '');
  }
  function streamUrl(msId, itemId) {
    return origin() + '/Videos/' + encodeURIComponent(itemId) + '/stream?static=true&MediaSourceId=' + encodeURIComponent(msId) +
      '&api_key=' + encodeURIComponent(api().accessToken());
  }
  function safeName(s) { return String(s || 'film').replace(/[\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 80) || 'film'; }

  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, fail) {
      var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(e); } ta.remove();
    });
  }

  function launch(mode, item, ms) {
    var url = streamUrl(ms.Id, item.Id), title = item.Name || '';
    var hostPath = url.replace(/^https?:\/\//, '');
    var secure = /^https:/.test(url);
    if (mode === 'butchies' || mode === 'h265web') {
      var pos = Math.floor(((item.UserData && item.UserData.PlaybackPositionTicks) || 0) / 1e7);
      location.href = 'bmc/player/player.html?id=' + encodeURIComponent(ms.Id) +
        (mode === 'h265web' ? '&engine=h265web' : '') + (pos > 30 ? '&t=' + pos : '');
    } else if (mode === 'm3u') {
      var secs = Math.floor(((item.UserData && item.UserData.PlaybackPositionTicks) || 0) / 1e7);
      var txt = '#EXTM3U\r\n#EXTINF:-1,' + title.replace(/[\r\n]+/g, ' ') + '\r\n' +
        (secs > 30 ? '#EXTVLCOPT:start-time=' + secs + '\r\n' : '') + url + '\r\n';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([txt], { type: 'audio/x-mpegurl' }));
      a.download = safeName(title) + '.m3u';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      msg('Die Datei „' + a.download + '“ wurde geladen. Öffne sie mit VLC, PotPlayer, mpv oder Kodi (Doppelklick). ' +
          'Der Film wird dabei unverändert vom NAS gestreamt.');
    } else if (mode === 'android-vlc') {
      location.href = 'intent://' + hostPath + '#Intent;scheme=' + (secure ? 'https' : 'http') +
        ';package=org.videolan.vlc;type=video/*;S.title=' + encodeURIComponent(title) + ';end';
    } else if (mode === 'android-mx') {
      location.href = 'intent://' + hostPath + '#Intent;scheme=' + (secure ? 'https' : 'http') +
        ';package=com.mxtech.videoplayer.ad;type=video/*;S.title=' + encodeURIComponent(title) + ';end';
    } else if (mode === 'ios-vlc') {
      location.href = 'vlc-x-callback://x-callback-url/stream?url=' + encodeURIComponent(url);
    } else if (mode === 'copy') {
      copyText(url).then(function () {
        msg('Direkt-Link kopiert. In VLC: Medien → Netzwerkstream öffnen → Strg+V.');
      }, function () { window.prompt('Direkt-Link (markieren und kopieren):', url); });
    }
  }

  var cur = null, busy = false;  // cur = Film der geöffneten Seite (für die Übernahme des Abspielen-Knopfs)
  function currentSource(page, item) {
    var sel = page.querySelector('.selectSource, #selectSource');  // Versionsauswahl (doppelte Filme)
    var id = sel && sel.value, list = item.MediaSources || [];
    return list.filter(function (m) { return m.Id === id; })[0] || list[0];
  }

  function patchDetail() {
    var page = document.querySelector('#itemDetailPage:not(.hide)');
    var mode = get();
    var old = page && page.querySelector('.bmcExtBtn');
    if (!page || mode === 'web' || !api() || !api().accessToken || !api().accessToken()) { if (old) old.remove(); return; }
    var bar = page.querySelector('.mainDetailButtons');
    if (!bar) return;
    var m = /[?&]id=([0-9a-f-]{32,36})/i.exec(location.hash);
    if (!m) { if (old) old.remove(); return; }
    var id = m[1];
    if (old && old.getAttribute('data-id') === id && old.getAttribute('data-mode') === mode) return;
    if (busy) return; busy = true;
    api().getItem(api().getCurrentUserId(), id).then(function (item) {
      busy = false; cur = item && { id: id, item: item };
      if (location.hash.indexOf(id) < 0 || !item || !item.MediaSources || !item.MediaSources.length ||
          !/^(Movie|Episode|Video|MusicVideo)$/.test(item.Type || '')) { if (old) old.remove(); return; }
      var b = page.querySelector('.bmcExtBtn');
      if (b) b.remove();
      b = document.createElement('button');
      b.setAttribute('is', 'emby-button'); b.type = 'button';
      b.className = 'button-flat detailButton emby-button bmcExtBtn';
      b.setAttribute('data-id', id); b.setAttribute('data-mode', mode);
      b.innerHTML = '<div class="detailButton-content"><span class="material-icons detailButton-icon open_in_new" aria-hidden="true"></span>' +
        '<span class="detailButton-text"></span></div>';
      b.querySelector('.detailButton-text').textContent = 'Mit ' + (NAMES[mode] || 'Player') + ' öffnen';
      b.title = 'Spielt die Original-Datei im gewählten Player (auch „Abspielen“ übergibt dann dorthin) (Einstellungen → Wiedergabe → Alternativer Player)';
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        launch(get(), item, currentSource(page, item));
      });
      var play = bar.querySelector('.btnPlay, .btnResume');
      if (play && play.nextSibling) bar.insertBefore(b, play.nextSibling); else bar.appendChild(b);
    }, function () { busy = false; });
  }

  // Übernahme: ist ein Zusatz-Player gewählt, übergibt „Abspielen/Fortsetzen“ auf der Filmseite den Film an ihn
  // (bei „Standard“ bleibt alles wie im Original).
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest && ev.target.closest('#itemDetailPage:not(.hide) .btnPlay, #itemDetailPage:not(.hide) .btnResume');
    var mode = get();
    if (!t || mode === 'web' || !cur || location.hash.indexOf(cur.id) < 0 || !cur.item.MediaSources || !cur.item.MediaSources.length) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    launch(mode, cur.item, currentSource(document.querySelector('#itemDetailPage:not(.hide)'), cur.item));
  }, true);

  setInterval(function () {
    var h = location.hash || '';
    if (/#\/(mypreferencesplayback|settings\/playback)/i.test(h)) patchSettings();
    else if (/#\/details/i.test(h)) patchDetail();
  }, 900);
})();
