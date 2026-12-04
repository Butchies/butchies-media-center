/* Butchies Media Center: Darsteller-Seite zeigt zusätzlich ALLE Filme/Serien des Darstellers laut TMDb,
   die nicht in der eigenen Bibliothek liegen („Weitere Titel“). Die Karten sind nicht abspielbar und öffnen die TMDb-Seite.
   Nur mit TMDb-Schlüssel (Dashboard → Plugins → TMDb-Metadaten). Eigener Code. */
(function () {
  var done = '';
  var st = document.createElement('style');
  st.textContent = '#bmcCredits .itemsContainer{display:flex;flex-wrap:wrap;white-space:normal;overflow:visible}#bmcCredits .bmcCreditCard{flex:0 0 auto}';
  (document.head || document.documentElement).appendChild(st);
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function card(c, cls) {
    var url = 'https://www.themoviedb.org/' + (c.type === 'tv' ? 'tv/' : 'movie/') + c.id;
    var img = c.poster ? ' style="background-image:url(&quot;https://image.tmdb.org/t/p/w342' + esc(c.poster) + '&quot;)"' : '';
    var sub = [c.year, c.type === 'tv' ? 'Serie' : '', c.role].filter(Boolean).join(' · ');
    return '<div class="' + cls + ' bmcCreditCard"><div class="cardBox cardBox-bottompadded"><div class="cardScalable">' +
      '<div class="cardPadder cardPadder-portrait"></div>' +
      '<a href="' + url + '" target="_blank" rel="noopener" class="cardImageContainer coveredImage cardContent" aria-label="' + esc(c.title) + '"' + img + '></a></div>' +
      '<div class="cardText cardTextCentered cardText-first"><bdi><a href="' + url + '" target="_blank" rel="noopener" class="textActionButton" title="' + esc(c.title) + '">' + esc(c.title) + '</a></bdi></div>' +
      '<div class="cardText cardTextCentered cardText-secondary"><bdi>' + esc(sub) + '</bdi></div></div></div>';
  }

  function run() {
    var m = /^#\/details\?[^#]*\bid=(90[0-9a-f]{30})\b/i.exec(location.hash || '');
    if (!m || !window.ApiClient) { done = ''; return; }
    var page = document.querySelector('#itemDetailPage:not(.hide)');
    if (!page || !page.querySelector('.detailImageContainer')) return;
    var id = m[1];
    if (done === id && document.getElementById('bmcCredits')) return;
    done = id;
    var old = document.getElementById('bmcCredits'); if (old) old.remove();
    var api = window.ApiClient;
    api.ajax({ type: 'GET', url: api.getUrl('bmc/person/' + id + '/credits'), dataType: 'json' }).then(function (r) {
      if (done !== id || !r || !r.Items || !r.Items.length) return;
      var secs = [].slice.call(page.querySelectorAll('.verticalSection')).filter(function (x) { return x.querySelector('.card') && x.offsetParent; });
      var last = secs[secs.length - 1];
      var ref = last && last.querySelector('.card'), cont = last && last.querySelector('.itemsContainer');
      // gleiche Karten- und Reihen-Klassen wie die vorhandenen Filme → gleiche Größe (folgt der Anzeigegröße)
      var cls = ref ? ref.className.replace(/\b(card-withuserdata|bmcCreditCard)\b/g, '').replace(/\s+/g, ' ').trim() : 'card portraitCard card-hoverable';
      var ccls = cont ? cont.className.replace(/\bfocuscontainer-x\b/g, '').replace(/\s+/g, ' ').trim() : 'itemsContainer vertical-wrap padded-left padded-right';
      var box = document.createElement('div');
      box.id = 'bmcCredits'; box.className = 'verticalSection';
      box.innerHTML = '<div class="sectionTitleContainer sectionTitleContainer-cards padded-left"><h2 class="sectionTitle sectionTitle-cards">Weitere Titel (nicht in deiner Bibliothek)</h2></div>' +
        '<div class="' + ccls + '">' + r.Items.map(function (c) { return card(c, cls); }).join('') + '</div>';
      if (last && last.parentNode) last.parentNode.insertBefore(box, last.nextSibling);
      else (page.querySelector('.detailPagePrimaryContent') || page).appendChild(box);
    }, function () { /* ohne Schlüssel/Netz: nichts anzeigen */ });
  }
  setInterval(run, 800);
})();
