/* h265web.js runs inside the existing NAS player page when engine=h265web. */
window.startH265Mode = function ({ itemId, token, fail, leave }) {
  const stage = document.getElementById('stage');
  document.getElementById('ui').hidden = true;
  document.getElementById('screen').hidden = true;
  document.getElementById('pgs').hidden = true;
  document.getElementById('spinner').hidden = true;
  const panel = document.createElement('div');
  panel.style.cssText = 'position:absolute;inset:0;background:#090c12;color:white;font:16px sans-serif;display:flex;flex-direction:column';
  panel.innerHTML = '<header style="display:flex;gap:12px;align-items:center;padding:12px;background:#171c29">' +
    '<button id="h265Back" type="button">← Zurück</button><button id="h265Play" type="button" disabled>Wiedergabe starten</button>' +
    '<span>h265web.js</span></header><div id="h265Canvas" style="flex:1;min-height:200px"></div>' +
    '<div id="h265Status" role="status" style="padding:8px 14px;min-height:24px">Player wird geladen …</div>';
  stage.appendChild(panel);
  panel.querySelector('#h265Back').onclick = leave;
  const status = panel.querySelector('#h265Status');
  const button = panel.querySelector('#h265Play');
  if (typeof H265webjsPlayer !== 'function') { fail('h265web.js konnte nicht geladen werden.'); return; }
  const player = H265webjsPlayer();
  player.on_error_callback = error => {
    status.textContent = 'Wiedergabefehler: ' + (typeof error === 'string' ? error : JSON.stringify(error));
  };
  player.on_ready_show_done_callback = () => {
    status.textContent = 'Bild bereit. Bei fehlendem Ton bitte den Audiocodec prüfen (AAC wird unterstützt).';
  };
  try {
    const ok = player.build({ player_id: 'h265Canvas', width: Math.max(320, innerWidth),
      height: Math.max(200, innerHeight - 110), base_url: './h265web/',
      wasm_js_uri: 'h265web_wasm.js', wasm_wasm_uri: 'h265web_wasm.wasm',
      ignore_audio: false, auto_play: false });
    if (ok === false) throw new Error('SDK-Start fehlgeschlagen');
    const src = '/Videos/' + itemId + '/stream?Static=true&api_key=' + encodeURIComponent(token);
    player.load_media(new URL(src, location.href).href);
    status.textContent = 'Originalstream vom NAS geladen. Zum Starten tippen.';
    button.disabled = false;
    button.onclick = () => {
      if (typeof player.notify_user_gesture === 'function') player.notify_user_gesture();
      player.play();
      status.textContent = 'Wiedergabe gestartet. Fehlender Ton kann an einer nicht unterstützten Tonspur liegen.';
    };
  } catch (error) { fail('Player-Start fehlgeschlagen: ' + error.message); }
  window.addEventListener('pagehide', () => { try { player.release(() => {}); } catch (_) {} });
};
