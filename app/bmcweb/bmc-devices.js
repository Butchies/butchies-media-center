/* Butchies: neue Geräte-Seite im Dashboard (#/dashboard/devices) – Kacheln mit Modell und Standort,
   Protokoll je Gerät und Rechte pro Gerät. Ersetzt die Tabelle von Jellyfin; Daten von /bmc/devices (nur Administrator). */
(function () {
  var ICON = { tv: 'M3 5h18v12H3zM8 21h8M12 17v4', web: 'M3 4h18v14H3zM3 8h18', phone: 'M7 2h10v20H7zM11 18h2',
               tablet: 'M5 2h14v20H5zM11 18h2', echo: 'M3 4h18v13H3zM9 21l3-4 3 4' };
  var RIGHTS = [['play', 'Abspielen', '', false], ['dl', 'Herunterladen', 'Filme aufs Gerät laden', false],
                ['edit', 'Medien bearbeiten', 'Bilder, Titel, Identifizieren', false],
                ['del', 'Löschen erlauben', 'Filme/Dateien endgültig vom NAS löschen', true],
                ['admin', 'Dashboard / Verwaltung', 'Einstellungen, Benutzer, Papierkorb leeren', true]];
  var st = { filter: 'alle', sel: null, data: null };

  var css = document.createElement('style');
  css.textContent =
    '#bmcDev{font-family:inherit;color:#e8e8e8;padding:8px 0 40px;display:flex;flex-direction:column;gap:20px}' +
    '#bmcDev h1{margin:0;font-size:30px;font-weight:600}' +
    '#bmcDev .top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}' +
    '#bmcDev .flt{display:flex;gap:8px;flex-wrap:wrap}#bmcDev .flt button{border:0;border-radius:18px;padding:10px 16px;cursor:pointer;font:inherit;font-size:14px;background:#262626;color:#ccc}' +
    '#bmcDev .flt button.on{background:#0b7ea8;color:#fff}' +
    '#bmcDev .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}' +
    '#bmcDev .dev{text-align:left;font:inherit;cursor:pointer;background:#1a1a1a;border:2px solid #2a2a2a;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:7px;color:inherit}' +
    '#bmcDev .dev:hover,#bmcDev .dev:focus{border-color:#00a4dc;outline:none}#bmcDev .dev.sel{border-color:#00a4dc}' +
    '#bmcDev .ic{width:52px;height:52px;border-radius:12px;background:#22313a;display:flex;align-items:center;justify-content:center}' +
    '#bmcDev .row1{display:flex;align-items:center;justify-content:space-between}' +
    '#bmcDev .pill{font-size:12px;padding:4px 10px;border-radius:10px;background:#2a2a2a;color:#999}#bmcDev .pill.on{background:#123d26;color:#5fd38a}' +
    '#bmcDev .nm{font-size:17px;font-weight:600;color:#fff;word-break:break-word}#bmcDev .sub{font-size:13px;color:#a8a8a8}' +
    '#bmcDev .lock{font-size:12px;color:#f0b060}' +
    '#bmcDev .panel{background:#1a1a1a;border:1px solid #2c2c2c;border-radius:14px;padding:22px;display:flex;flex-wrap:wrap;gap:24px}' +
    '#bmcDev .info{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 18px;font-size:13px;color:#b8b8b8;background:#151515;border-radius:10px;padding:12px 14px}' +
    '#bmcDev .info b{color:#fff}#bmcDev .log{display:flex;flex-direction:column;max-height:460px;overflow:auto}' +
    '#bmcDev .le{display:flex;gap:14px;padding:10px 0;border-bottom:1px solid #262626;font-size:14px}' +
    '#bmcDev .le .t{color:#9a9a9a;min-width:112px}#bmcDev .le .w{color:#8a8a8a;font-size:12px;margin-left:auto;text-align:right}' +
    '#bmcDev .rt{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0}' +
    '#bmcDev .tg{width:44px;height:24px;border-radius:12px;border:0;position:relative;cursor:pointer;flex:none;background:#444}' +
    '#bmcDev .tg span{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}' +
    '#bmcDev .tg.on span{left:23px}#bmcDev .tg.on{background:#0b7ea8}#bmcDev .tg.on.dg{background:#c0392b}' +
    '#bmcDev .btn{border:0;border-radius:8px;padding:12px 14px;cursor:pointer;font:inherit;background:#2a2a2a;color:#ddd}#bmcDev .btn.red{background:#8b1e1e;color:#fff}' +
    '#bmcDev .msg{font-size:13px;color:#f0b060;min-height:1em}' +
    '#bmcDev .geo{font-size:12px;color:#8a8a8a}';
  (document.head || document.documentElement).appendChild(css);

  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function api(path, opt) {
    opt = opt || {};
    var hd = { 'X-Emby-Token': window.ApiClient.accessToken() };
    if (opt.body) hd['Content-Type'] = 'application/json';
    return fetch(path, { method: opt.method || 'GET', headers: hd, body: opt.body }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || r.status); return j; });
    });
  }
  function when(s) {
    var d = new Date(s * 1000), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '. ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function page() { return document.querySelector('#devicesPage'); }
  function root() {
    var pg = page(); if (!pg) return null;
    var r = pg.querySelector('#bmcDev');
    if (!r) {
      r = document.createElement('div'); r.id = 'bmcDev';
      var host = pg.querySelector('.content-primary') || pg;
      [].forEach.call(host.children, function (c) { c.style.display = 'none'; });
      host.appendChild(r);
    }
    return r;
  }

  function render() {
    var r = root(); if (!r || !st.data) return;
    var items = st.data.Items.filter(function (d) {
      return st.filter === 'alle' || (st.filter === 'online' ? d.Active : st.filter === 'tv' ? (d.Kind === 'tv' || d.Kind === 'echo') : st.filter === 'web' ? d.Kind === 'web' : d.Kind === 'phone' || d.Kind === 'tablet');
    });
    var F = [['alle', 'Alle'], ['online', 'Gerade aktiv'], ['tv', 'Fernseher & Echo'], ['web', 'Browser'], ['mobil', 'Handy & Tablet']];
    var g = st.data.Geo || {};
    var h = '<div class="top"><h1>Geräte</h1><div class="flt">' + F.map(function (f) {
      return '<button type="button" data-f="' + f[0] + '" class="' + (st.filter === f[0] ? 'on' : '') + '">' + f[1] + '</button>';
    }).join('') + '</div></div><div class="grid">' + items.map(function (d) {
      var locked = Object.keys(d.Rights || {}).some(function (k) { return d.Rights[k] === false; });
      return '<button type="button" class="dev' + (d.Id === st.sel ? ' sel' : '') + '" data-id="' + esc(d.Id) + '">' +
        '<div class="row1"><div class="ic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#5fd0f5" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="' + (ICON[d.Kind] || ICON.web) + '"></path></svg></div>' +
        '<span class="pill' + (d.Active ? ' on' : '') + '">' + (d.Active ? 'aktiv' : 'offline') + '</span></div>' +
        '<div class="nm">' + esc(d.Name) + (d.Id === st.data.Me ? ' <span class="sub">(dieses Gerät)</span>' : '') + '</div>' +
        (d.Model && d.Model !== d.Name ? '<div class="sub">' + esc(d.Model) + '</div>' : '') + '<div class="sub">' + esc(d.App) + '</div>' +
        (d.Place ? '<div class="sub" style="color:#cfcfcf">📍 ' + esc(d.Place) + '</div>' : '') +
        '<div class="sub">Zuletzt: ' + (d.Last ? when(d.Last) : '–') + ' · ' + esc(d.User) + '</div>' +
        (d.Sessions > 1 ? '<div class="sub" style="font-size:12px">' + d.Sessions + ' Anmeldungen zusammengefasst</div>' : '') +
        (locked ? '<div class="lock">🔒 eingeschränkt</div>' : '') + '</button>';
    }).join('') + '</div>' +
    (items.length ? '' : '<p class="sub">Keine Geräte in dieser Auswahl.</p>') +
    '<div id="bmcDevPanel"></div><div class="geo">Standort-Liste: ' + esc(g.state || '–') + (g.month ? ' (' + esc(g.month) + ')' : '') +
    ' · Standortdaten: <a href="https://db-ip.com" target="_blank" rel="noopener">IP Geolocation by DB-IP</a> (CC BY 4.0)</div>';
    r.innerHTML = h;
    if (st.sel) panel();
  }

  function panel() {
    var box = document.getElementById('bmcDevPanel'); if (!box) return;
    var d = st.data.Items.filter(function (x) { return x.Id === st.sel; })[0];
    if (!d) { box.innerHTML = ''; return; }
    var rr = d.Rights || {}, me = d.Id === st.data.Me;
    box.innerHTML = '<section class="panel"><div style="flex:2 1 420px;min-width:0;display:flex;flex-direction:column;gap:12px">' +
      '<div class="top"><h2 style="margin:0;font-size:22px">' + esc(d.Name) + ' – Protokoll</h2><button type="button" class="btn" data-close="1">Schließen</button></div>' +
      '<div class="info"><div>Gerät: <b>' + esc(d.Model || d.Name) + '</b></div><div>App: ' + esc(d.App) + '</div>' +
      '<div>System: ' + esc(d.Os || '–') + '</div><div>Benutzer: ' + esc(d.User) + '</div>' +
      '<div>Standort: <b>' + esc(d.Place || '–') + '</b></div><div>Adresse: ' + esc(d.Ip || '–') + '</div></div>' +
      '<div class="log" id="bmcDevLog"><div class="sub">Lade Protokoll …</div></div></div>' +
      '<div style="flex:1 1 260px;display:flex;flex-direction:column;gap:6px"><h3 style="margin:0;font-size:17px">Rechte für dieses Gerät</h3>' +
      '<div class="sub" style="font-size:12px">Gilt zusätzlich zu den Benutzerrechten. Rot = kann Daten zerstören.</div>' +
      RIGHTS.map(function (x) {
        var on = rr[x[0]] !== false;
        var lockMe = me && x[0] === 'admin';
        return '<div class="rt"><div style="font-size:14px;color:' + (x[3] ? '#ff8a80' : '#e8e8e8') + '">' + x[1] +
          (x[2] ? '<div class="sub" style="font-size:12px">' + x[2] + '</div>' : '') + (lockMe ? '<div class="sub" style="font-size:12px">An diesem Gerät nicht abschaltbar</div>' : '') + '</div>' +
          '<button type="button" class="tg' + (on ? ' on' : '') + (x[3] ? ' dg' : '') + '" aria-pressed="' + on + '" aria-label="' + x[1] + '" data-r="' + x[0] + '"' + (lockMe ? ' disabled style="opacity:.5"' : '') + '><span></span></button></div>';
      }).join('') +
      '<div class="msg" id="bmcDevMsg"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">' +
      '<button type="button" class="btn" data-rename="1">Umbenennen</button>' +
      (me ? '' : '<button type="button" class="btn red" data-del="1">Aus der Liste entfernen</button>') + '</div></div></section>';
    api('/bmc/devices/log?id=' + encodeURIComponent([d.Id].concat(d.Older || []).join(','))).then(function (j) {
      var l = document.getElementById('bmcDevLog'); if (!l) return;
      l.innerHTML = j.Items.length ? j.Items.map(function (e) {
        return '<div class="le"><span class="t">' + when(e.At) + '</span><span>' + esc(e.Icon) + '</span><span style="flex:1">' + esc(e.Text) + '</span><span class="w">' + esc(e.Place) + '</span></div>';
      }).join('') : '<div class="sub">Noch keine Einträge – das Protokoll beginnt mit diesem Update.</div>';
    });
  }

  function load() {
    var r = root(); if (!r) return;
    if (!st.data) r.innerHTML = '<p class="sub">Lade Geräte …</p>';
    api('/bmc/devices').then(function (j) { st.data = j; render(); }, function (e) { r.innerHTML = '<p class="sub">Geräte konnten nicht geladen werden: ' + esc(e.message) + '</p>'; });
  }

  document.addEventListener('click', function (e) {
    var r = e.target.closest && e.target.closest('#bmcDev'); if (!r) return;
    var b;
    if ((b = e.target.closest('[data-f]'))) { st.filter = b.getAttribute('data-f'); render(); return; }
    if ((b = e.target.closest('.dev'))) { st.sel = b.getAttribute('data-id'); render(); var p = document.getElementById('bmcDevPanel'); p && p.scrollIntoView({ block: 'start' }); return; }
    if (e.target.closest('[data-close]')) { st.sel = null; render(); return; }
    var d = st.data && st.data.Items.filter(function (x) { return x.Id === st.sel; })[0]; if (!d) return;
    if ((b = e.target.closest('[data-r]'))) {
      var k = b.getAttribute('data-r'), nr = Object.assign({}, d.Rights || {}); nr[k] = (nr[k] === false);
      if (nr[k] === true) delete nr[k];
      var danger = (k === 'del' || k === 'admin') && nr[k] !== false;
      if (danger && !window.confirm('„' + b.getAttribute('aria-label') + '“ für dieses Gerät wieder erlauben?')) return;
      api('/bmc/devices/rights', { method: 'POST', body: JSON.stringify({ Id: d.Id, Older: d.Older || [], Rights: nr }) })
        .then(function () { d.Rights = nr; render(); }, function (er) { var m = document.getElementById('bmcDevMsg'); if (m) m.textContent = er.message; });
      return;
    }
    if (e.target.closest('[data-rename]')) {
      var n = window.prompt('Neuer Name für das Gerät:', d.Name); if (!n) return;
      window.ApiClient.ajax({ type: 'POST', url: window.ApiClient.getUrl('Devices/Options', { id: d.Id }), data: JSON.stringify({ CustomName: n }), contentType: 'application/json' })
        .then(function () { d.Name = n; render(); });
      return;
    }
    if (e.target.closest('[data-del]')) {
      if (!window.confirm('Gerät „' + d.Name + '“ aus der Liste entfernen? (Meldet es sich wieder, erscheint es neu.)')) return;
      api('/bmc/devices/remove', { method: 'POST', body: JSON.stringify({ Ids: [d.Id].concat(d.Older || []) }) })
        .then(function () { st.sel = null; load(); });
    }
  }, true);

  var last = '';
  function check() {
    var on = /#\/dashboard\/devices(\?|$)/.test(location.hash) && page();
    if (on && (last !== location.hash || !page().querySelector('#bmcDev'))) { last = location.hash; st.data = null; load(); }
    if (!on) last = '';
  }
  window.addEventListener('hashchange', function () { setTimeout(check, 300); });
  new MutationObserver(function () { if (/#\/dashboard\/devices/.test(location.hash) && page() && !page().querySelector('#bmcDev')) check(); })
    .observe(document.documentElement, { childList: true, subtree: true });
  setInterval(function () { if (st.data && page() && page().querySelector('#bmcDev') && !st.sel) load(); }, 30000);
})();
