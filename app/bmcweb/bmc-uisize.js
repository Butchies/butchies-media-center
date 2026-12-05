/* Butchies Media Center: „Anzeigegröße“ unter Einstellungen → Anzeige.
   Automatisch (Standard) / Klein / Normal / Groß / Sehr groß / Riesig. Es ändert NUR die Größe der Cover
   (Filme/Serien in Bibliothek und Startseite: Raster und Regalreihen). Schrift und Menüs bleiben unverändert; das große Cover oben auf der Detailseite folgt bei „Klein“ (Abyss) mit.
   „Automatisch“ erkennt das Gerät und die Ausrichtung selbst (Handy hoch/quer, sehr große Bildschirme) und
   passt sich beim Drehen sofort an.
   Wie es geht: Die Kartenbreiten der Jellyfin-Oberfläche stehen in deren Stylesheets (Prozent in Rastern,
   „vw“ in den Regalreihen, je nach Fensterbreite). Dieses Skript liest sie aus den geladenen Stylesheets und
   legt eine zweite Fassung mit angepassten Breiten darüber – so bleibt es auch nach einem Update der
   Jellyfin-Oberfläche richtig. In Rastern wird die Anzahl pro Zeile gerundet (z. B. 6 → 4), damit keine
   halben Karten entstehen. Gespeichert wird pro Gerät/Browser (localStorage „bmcUiSize“). */
(function () {
  var KEY = 'bmcUiSize';
  var SIZES = [   // id, Verschiebung der Karten pro Reihe (+ = mehr/kleinere Karten), Name deutsch, Name englisch – wie bei Emby (Bildgröße)
    ['xs', 3, 'Extra klein', 'Extra small'], ['s2', 2, 'Kleiner', 'Smaller'], ['s1', 1, 'Klein', 'Small'],
    ['auto', null, 'Standard', 'Default'],
    ['l1', -1, 'Groß', 'Large'], ['l2', -2, 'Größer', 'Larger'], ['l3', -3, 'Extragroß', 'Extra large']
  ];
  var OLD = { klein: 's1', normal: 'auto', gross: 'l1', sehrgross: 'l2', riesig: 'l3' };   // Namen aus früheren Versionen
  var FKEY = 'bmcFontSize';
  var FSIZES = [   // eigene Schriftgröße (Menüs, Texte, Leisten) – getrennt von der Cover-Größe
    ['auto', null, 'Automatisch (Standard)', 'Automatic (default)'],
    ['klein', 0.85, 'Klein', 'Small'], ['normal', 1, 'Normal', 'Normal'], ['gross', 1.15, 'Groß', 'Large'],
    ['sehrgross', 1.3, 'Sehr groß', 'Very large'], ['riesig', 1.5, 'Riesig', 'Huge']
  ];
  var CARD = /\.(?:portraitCard|squareCard|backdropCard|smallBackdropCard|bannerCard|overflow[A-Za-z]*Card)\b/;
  var STYLE_ID = 'bmcUiSizeStyle';
  var FIELD_ID = 'bmcSelectSize';

  function stored() {
    var v = null; try { v = localStorage.getItem(KEY); } catch (e) { /* kein Speicher */ }
    if (OLD[v]) v = OLD[v];
    for (var i = 0; i < SIZES.length; i++) if (SIZES[i][0] === v) return v;
    return 'auto';
  }

  function fstored() {
    var v = null; try { v = localStorage.getItem(FKEY); } catch (e) { /* kein Speicher */ }
    for (var i = 0; i < FSIZES.length; i++) if (FSIZES[i][0] === v) return v;
    return 'auto';
  }
  function ffactor(id) {
    if (id === 'auto') return auto().f;
    for (var i = 0; i < FSIZES.length; i++) if (FSIZES[i][0] === id) return FSIZES[i][1];
    return 1;
  }

  // Standard: wie früher „Automatisch“ – Handy quer mehr/kleinere Karten, sehr große Bildschirme größere; f = Faktor für Schrift/Leisten
  function auto() {
    var w = window.innerWidth, h = window.innerHeight;
    if (w > h && h <= 500) return { a: 2, f: 0.9 };    // Handy quer
    if (w >= 2500) return { a: -2, f: 1.3 };           // 4K-Fernseher / sehr große Bildschirme
    return { a: 0, f: 1 };
  }
  function adjust(id) {
    if (id === 'auto') return auto().a;
    for (var i = 0; i < SIZES.length; i++) if (SIZES[i][0] === id) return SIZES[i][1];
    return 0;
  }
  window.bmcCardAdjust = function (offset) {   // für einzelne Bereiche (Startseite): Größe des Geräts, verschoben um den Wert des Bereichs
    var v = adjust(stored()) - (offset || 0);
    return Math.max(-3, Math.min(3, v));
  };

  function num(v) { return Math.round(v * 10000) / 10000; }

  // Breite einer Regel umrechnen wie bei Emby: Breite = 100 % / max(Karten pro Reihe + Verschiebung, Mindestzahl).
  // Die Verschiebung steht in --bmc-adj (Gerät: auf <html>; einzelne Bereiche überschreiben sie). null = nicht anfassen
  function minCards(sel) { return /portrait/i.test(sel) ? 3 : /square/i.test(sel) ? 2 : 1; }
  function scaled(width, sel) {
    var m = /^([\d.]+)(%|vw)$/.exec(String(width).trim());
    if (!m) return null;
    var w = parseFloat(m[1]);
    if (!(w > 0)) return null;
    var n = (m[2] === 'vw' ? 93 : 100) / w, r = Math.round(n);
    if (r < 1 || Math.abs(n - r) > 0.35) return null;            // keine glatte Kartenzahl: Regel unverändert lassen
    var mc = minCards(sel);
    return 'calc(' + (m[2] === 'vw' ? '93vw' : '100%') + ' / max(' + r + ' + var(--bmc-adj,0), ' + mc + '))';
  }

  // Listen/Raster (Startseite, Bibliothek, Detailseiten mit Darstellern/Ähnlichem/Sammlungen); im Player, Dashboard und Einstellungen gilt die Größe nicht
  function scope(sel) { return String(sel).split(',').map(function (p) { p = p.trim(); return 'html:not(.bmc-nosize) ' + p + (p.indexOf('::') < 0 ? ':not(.detailImageContainer .card)' : ''); }).join(','); }   // :not(...) = das große Cover oben auf der Detailseite bleibt immer gleich groß
  function route() {
    var h = location.hash || '';
    var off = /^#\/(video|dashboard|configurationpage|mypreferences|userprofile|settings)/i.test(h);   // Detailseiten (auch Darsteller, Sammlungen, Ähnliche Titel) folgen jetzt der gewählten Größe
    document.documentElement.classList.toggle('bmc-nosize', off);
  }
  addEventListener('hashchange', route); route();

  function collect(rules, out) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.type === 1) {                                  // normale Regel
        if (!r.style || !r.style.width || !CARD.test(r.selectorText || '')) continue;
        var w = scaled(r.style.width, r.selectorText);
        if (w) out.push(scope(r.selectorText) + '{width:' + w + '!important}');
      } else if (r.type === 4 && r.cssRules) {             // @media
        var inner = []; collect(r.cssRules, inner);
        if (inner.length) out.push('@media ' + r.media.mediaText + '{' + inner.join('') + '}');
      } else if (r.type === 12 && r.cssRules) {            // @supports
        var inner2 = []; collect(r.cssRules, inner2);
        if (inner2.length) out.push('@supports ' + r.conditionText + '{' + inner2.join('') + '}');
      }
    }
  }

  function build() {
    var id = stored();
    var st = document.getElementById(STYLE_ID);
    document.documentElement.setAttribute('data-bmc-size', id);
    var hd = document.querySelector('.skinHeader');          // Höhe der Kopfleiste (für das Kopfbild im Querformat)
    if (hd && hd.offsetHeight) document.documentElement.style.setProperty('--bmc-head', hd.offsetHeight + 'px');
    var adj = adjust(id);
    document.documentElement.style.setProperty('--bmc-adj', String(adj));
    // Detailseite (großes Cover, Abstand, Buttons/Texte): folgt Bildgröße (nur kleiner) und Schriftgröße
    var bf = adj >= 3 ? 0.8 : adj === 2 ? 0.88 : adj === 1 ? 0.94 : 1;   // nur leicht kleiner, damit das Cover zum Rest passt
    var ff0 = ffactor(fstored()); ff0 = Math.max(0.5, Math.min(1.15, ff0));
    var ds = Math.round(bf * (ff0 < 1 ? 1 : ff0) * 100) / 100;   // Schriftgröße: Cover wächst bei „Groß“, schrumpft bei „Klein“ nicht
    document.documentElement.style.setProperty('--bmc-ds', String(ds));
    document.documentElement.style.setProperty('--bmc-dt', String(bf));
    if (ds !== 1 || bf !== 1) document.documentElement.setAttribute('data-bmc-dsx', '1'); else document.documentElement.removeAttribute('data-bmc-dsx');
    var out = [];
    var sheets = document.styleSheets;
    for (var i = 0; i < sheets.length; i++) {
      if (sheets[i].ownerNode && sheets[i].ownerNode.id === STYLE_ID) continue;
      var rules; try { rules = sheets[i].cssRules; } catch (e) { continue; }
      if (rules) collect(rules, out);
    }
    var ff = ffactor(fstored());
    if (ff !== 1) {   // Schrift und Leisten: vom Grundwert ausgehen, den Jellyfin selbst setzt (Desktop, Handy 90 %, TV 125 %)
      if (st) st.textContent = '';                          // erst ohne unsere Regeln messen
      var base = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      out.push('html{font-size:' + num(base * ff) + 'px!important}',
               '.alphaPicker{font-size:' + num(base) + 'px!important}');   // A–Z-Leiste soll auch bei „Riesig“ auf den Bildschirm passen
    }
    if (!st && !out.length) return;
    if (!st) {
      st = document.createElement('style'); st.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(st);
    }
    var css = out.join('\n');
    if (st.textContent !== css) st.textContent = css;     // nur schreiben, wenn sich etwas ändert
  }

  var timer = null;
  function later(ms) { clearTimeout(timer); timer = setTimeout(build, ms || 120); }

  // Jellyfin lädt manche Stylesheets erst beim Öffnen einer Seite nach → dann neu berechnen
  document.addEventListener('load', function (e) {
    var el = e.target; if (el && el.tagName === 'LINK' && el.rel === 'stylesheet') later();
  }, true);
  new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var a = muts[i].addedNodes;
      for (var j = 0; j < a.length; j++) {
        if (a[j].tagName === 'STYLE' && a[j].id !== STYLE_ID) { later(); return; }
      }
    }
  }).observe(document.head || document.documentElement, { childList: true });
  addEventListener('load', function () { later(); });
  // Drehen / Fenstergröße ändern: nur in „Automatisch“ nötig
  function onTurn() { if (stored() === 'auto') later(200); }
  addEventListener('resize', onTurn);
  addEventListener('orientationchange', onTurn);
  build();

  // ---- Auswahlfeld unter Einstellungen → Anzeige (direkt unter „Design“) ----
  var en = /^en/i.test(document.documentElement.lang || navigator.language || '');
  var LABEL = en ? 'Image size' : 'Bildgröße';
  var HELP = en ? 'Choose the size of the image grids.' : 'Lege die gewünschte Größe der Bildraster fest.';

  var FLABEL = en ? 'Font size' : 'Schriftgröße';
  var FHELP = en ? 'Makes text and menus smaller or larger on this device. Covers are not changed by this.'
                 : 'Macht Schrift und Menüs auf diesem Gerät kleiner oder größer. Die Cover ändern sich dadurch nicht.';

  var fst = document.createElement('style');
  fst.textContent =
    '.bmcSizeField{display:block;box-sizing:border-box;width:100%;background:rgba(255,255,255,.09);' +
    'border-radius:4px 4px 0 0;border-bottom:1px solid rgba(255,255,255,.6);padding:8px 12px 6px}' +
    '.bmcSizeField label{display:block;font-size:.75rem;opacity:.7}' +
    '.bmcSizeField select{display:block;width:100%;background:transparent;color:inherit;border:0;outline:0;' +
    'font:inherit;font-size:1rem;padding:3px 0;margin-left:-4px;color:#fff;opacity:1;color-scheme:dark}' +
    '.bmcSizeField option{background:#262626;color:#fff}' +
    '.bmcSizeHelp{font-size:.85rem;opacity:.7;margin:6px 12px 0}' +
    // Handy quer (Abyss-Kopfbild): Das Kopfbild ist 100vh hoch, beginnt aber unter der Kopfleiste – dadurch rutschte der
    // „Play“-Knopf unten aus dem Bild. Jetzt endet es genau am unteren Rand (dvh = ohne Browserleisten gerechnet).
    '@media (max-width:1024px) and (orientation:landscape) and (hover:none) and (pointer:coarse){' +
    '.featurediframe{height:calc(100vh - var(--bmc-head,48px))!important;height:calc(100dvh - var(--bmc-head,48px))!important}}';
  (document.head || document.documentElement).appendChild(fst);

  function anchor() {
    var l = document.getElementById('display-settings-theme-label');           // Jellyfin 12 (React/MUI)
    if (l && l.closest) return l.closest('.MuiFormControl-root');
    var t = document.getElementById('selectTheme');                            // ältere Oberfläche
    return t && (t.closest ? t.closest('.selectContainer') : t.parentNode);
  }

  function makeField(id, label, help, list, get, set) {
    var wrap = document.createElement('div'); wrap.id = id + 'Box';
    var lab = document.createElement('label'); lab.htmlFor = id; lab.textContent = label;
    var sel = document.createElement('select'); sel.id = id;
    list.forEach(function (z) { var o = document.createElement('option'); o.value = z[0]; o.textContent = en ? z[3] : z[2]; sel.appendChild(o); });
    sel.value = get();
    sel.addEventListener('change', function () { set(sel.value); build(); });
    var field = document.createElement('div'); field.className = 'bmcSizeField';
    field.appendChild(lab); field.appendChild(sel);
    var h = document.createElement('div'); h.className = 'bmcSizeHelp'; h.textContent = help;
    wrap.appendChild(field); wrap.appendChild(h);
    return wrap;
  }
  function addField() {
    if (document.getElementById(FIELD_ID + 'Box')) return;
    var box = anchor();
    if (!box || !box.parentNode) return;
    var w1 = makeField(FIELD_ID, LABEL, HELP, SIZES, stored, function (v) { try { localStorage.setItem(KEY, v); } catch (e) { /* nur bis zum Neuladen */ } });
    var w2 = makeField('bmcSelectFont', FLABEL, FHELP, FSIZES, fstored, function (v) { try { localStorage.setItem(FKEY, v); } catch (e) { /* nur bis zum Neuladen */ } });
    box.parentNode.insertBefore(w1, box.nextSibling);
    box.parentNode.insertBefore(w2, w1.nextSibling);
  }
  new MutationObserver(function () { if (!document.getElementById(FIELD_ID + 'Box')) addField(); })
    .observe(document.documentElement, { childList: true, subtree: true });
  addField();
})();
