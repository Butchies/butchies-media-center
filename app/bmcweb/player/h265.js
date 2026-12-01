/* Optionaler HEVC-Vergleichsplayer. Die Originaldatei bleibt auf dem NAS. */
(function () {
  'use strict';
  const status = document.getElementById('status');
  const button = document.getElementById('play');
  const query = new URLSearchParams(location.search);
  const id = (query.get('id') || '').replace(/[^a-f0-9]/gi, '');
  document.getElementById('back').search = location.search;
  let token = '';
  try {
    const saved = JSON.parse(localStorage.getItem('jellyfin_credentials') || '{}');
    token = ((saved.Servers || []).find(s => s.AccessToken) || {}).AccessToken || '';
  } catch (_) {}
  if (!id || !token) { status.textContent = 'Bitte im Media Center anmelden und einen Film auswählen.'; return; }
  if (typeof H265webjsPlayer !== 'function') { status.textContent = 'h265web.js konnte nicht geladen werden.'; return; }
  const player = H265webjsPlayer();
  const width = Math.max(320, window.innerWidth);
  const height = Math.max(250, window.innerHeight - 130);
  player.on_error_callback = error => {
    status.textContent = 'Wiedergabefehler: ' + (typeof error === 'string' ? error : JSON.stringify(error));
  };
  player.on_ready_show_done_callback = () => { status.textContent = 'Bild bereit. Falls der Ton fehlt: h265web.js unterstützt nicht jede Tonspur (insbesondere DTS/AC3/E-AC3).'; };
  try {
    const ok = player.build({ player_id: 'player', width, height,
      base_url: './h265web/', wasm_js_uri: 'h265web_wasm.js',
      wasm_wasm_uri: 'h265web_wasm.wasm', ignore_audio: false, auto_play: false });
    if (ok === false) throw new Error('SDK-Start fehlgeschlagen');
    const src = '/Videos/' + id + '/stream?Static=true&api_key=' + encodeURIComponent(token);
    player.load_media(new URL(src, location.href).href);
    status.textContent = 'Originalstream geladen. Zum Starten tippen.';
    button.disabled = false;
    button.onclick = () => {
      if (typeof player.notify_user_gesture === 'function') player.notify_user_gesture();
      player.play();
      status.textContent = 'Wiedergabe gestartet. Bei fehlendem Ton bitte den Audiocodec der Datei prüfen.';
    };
  } catch (error) { status.textContent = 'Player-Start fehlgeschlagen: ' + error.message; }
  window.addEventListener('pagehide', () => { try { player.release(() => {}); } catch (_) {} });
})();
