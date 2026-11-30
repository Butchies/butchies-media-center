/* Konto-Einstellungen: Anzeigename, Login-Name und Passwort getrennt ändern */
(function () {
  'use strict';
  function tok() { try { var c = JSON.parse(localStorage.getItem('jellyfin_credentials')); return c.Servers[0].AccessToken; } catch (e) { return ''; } }
  function api(method, body) {
    return fetch(location.pathname.replace(/\/web\/.*$/, '').replace(/\/$/, '') + '/bmc/account', {
      method: method, headers: { 'Content-Type': 'application/json', 'Authorization': 'MediaBrowser Token="' + tok() + '"' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) { return r.text().then(function (t) { if (!r.ok) throw new Error(t || 'Fehler'); try { return JSON.parse(t); } catch (e) { return {}; } }); });
  }
  function row(id, label, type, hint) {
    return '<div class="inputContainer"><label class="inputLabel inputLabelUnfocused" for="' + id + '">' + label + '</label>' +
      '<input id="' + id + '" class="emby-input" type="' + type + '" autocomplete="off">' + (hint ? '<div class="fieldDescription">' + hint + '</div>' : '') + '</div>';
  }
  function build(page) {
    if (page.querySelector('#bmcAccount')) return;
    var anchor = page.querySelector('form.updatePasswordForm') || page.firstElementChild;
    var box = document.createElement('div'); box.id = 'bmcAccount'; box.className = 'bmc-account';
    box.innerHTML = '<h2>Konto</h2><div class="bmc-msg" id="bmcAccMsg" role="status"></div>' +
      '<div class="bmc-card"><h3>Anzeigename</h3>' + row('bmcDisp', 'Name, der in der App angezeigt wird', 'text', 'Darf Leerzeichen und Umlaute enthalten. Der Login ändert sich dadurch nicht.') +
      '<button type="button" class="emby-button raised button-submit" id="bmcSaveDisp"><span>Anzeigename speichern</span></button></div>' +
      '<div class="bmc-card"><h3>Login-Name</h3>' + row('bmcLogin', 'Name zum Anmelden', 'text', '3–32 Zeichen: Buchstaben, Ziffern, _ oder -') +
      row('bmcLoginPw', 'Aktuelles Passwort zur Bestätigung', 'password') +
      '<button type="button" class="emby-button raised button-submit" id="bmcSaveLogin"><span>Login-Name speichern</span></button></div>';
    anchor.parentNode.insertBefore(box, anchor);
    var msg = box.querySelector('#bmcAccMsg');
    function say(t, ok) { msg.textContent = t; msg.className = 'bmc-msg ' + (ok ? 'ok' : 'bad'); }
    api('GET').then(function (d) { box.querySelector('#bmcDisp').value = d.DisplayName || ''; box.querySelector('#bmcLogin').value = d.LoginName || ''; var h = page.querySelector('h2.username'); if (h) h.textContent = d.DisplayName || d.LoginName; }).catch(function () {});
    box.querySelector('#bmcSaveDisp').onclick = function () {
      api('POST', { Action: 'display', DisplayName: box.querySelector('#bmcDisp').value }).then(function (d) {
        var h = page.querySelector('h2.username'); if (h) h.textContent = d.DisplayName; say('Anzeigename gespeichert.', true);
      }).catch(function (e) { say(e.message, false); });
    };
    box.querySelector('#bmcSaveLogin').onclick = function () {
      api('POST', { Action: 'login', LoginName: box.querySelector('#bmcLogin').value, CurrentPw: box.querySelector('#bmcLoginPw').value }).then(function () {
        box.querySelector('#bmcLoginPw').value = ''; say('Login-Name gespeichert. Ab jetzt meldest du dich damit an.', true);
      }).catch(function (e) { say(e.message, false); });
    };
  }
  function scan() { var p = document.getElementById('userProfilePage'); if (p && p.querySelector('form.updatePasswordForm')) build(p); }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
