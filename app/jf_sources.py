"""Zusätzliche Datenquellen für Filme und Serien, wenn TMDb nichts findet – ohne Schlüssel:
Deutsche Wikipedia (Titel, Beschreibung, Bild) und Wikidata (IMDb-/TMDb-Nummer).

Alles hier ist „Best Effort“: Fehler (kein Internet, Seite antwortet anders) führen nie zu einem Absturz,
es gibt dann einfach kein Ergebnis."""
import difflib
import json
import re
import time
import unicodedata
import urllib.parse
import urllib.request

UA = 'ButchiesMediaCenter/3 (privater NAS-Medienserver)'
WIKI_API = 'https://de.wikipedia.org/w/api.php'
WIKIDATA_API = 'https://www.wikidata.org/w/api.php'
P_IMDB, P_TMDB_MOVIE, P_TMDB_TV = 'P345', 'P4947', 'P4983'

EDITION = re.compile(r"(?i)\b(theatrical|extended|director'?s? cut|directors cut|uncut|unrated|remastered|special edition|"
                     r"kinofassung|final cut|ultimate edition|ungeschnitten|restored|imax|collector'?s? edition)\b")
_UML = {'ae': 'ä', 'oe': 'ö', 'ue': 'ü', 'Ae': 'Ä', 'Oe': 'Ö', 'Ue': 'Ü', 'AE': 'Ä', 'OE': 'Ö', 'UE': 'Ü'}


def umlaut(s):
    """'30 ueber Nacht' -> '30 über Nacht' (Dateinamen haben oft ae/oe/ue statt Umlauten)."""
    return re.sub(r'(?<![aeiouAEIOUqQ])(ae|oe|ue|Ae|Oe|Ue|AE|OE|UE)', lambda m: _UML[m.group(0)], s)


def norm(t):
    """Vergleichsform: klein, Umlaute als ae/oe/ue, ohne Sonderzeichen."""
    t = str(t or '').lower().replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue').replace('ß', 'ss')
    t = unicodedata.normalize('NFKD', t)
    t = ''.join(ch for ch in t if not unicodedata.combining(ch))
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', t).split())


def variants(name):
    """Suchvarianten eines Titels: Original, mit Umlauten, ohne „Extended/Theatrical/…“."""
    name = str(name or '').strip()
    base = ' '.join(EDITION.sub(' ', name).split())
    out = []
    for v in (name, umlaut(name), base, umlaut(base)):
        if v and v not in out:
            out.append(v)
    return out


def year_ok(results, year, datekey):
    """Nur Treffer, deren Jahr zum gesuchten Jahr passt (±1) – für unsichere Suchvarianten."""
    if not year:
        return results[:1]
    good = []
    for r in results or []:
        d = str(r.get(datekey) or '')[:4]
        if d.isdigit() and abs(int(d) - int(year)) <= 1:
            good.append(r)
    return good


def _get_json(url, ctx=None, params=None):
    if params:
        url += '?' + urllib.parse.urlencode(params)
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'}),
                                    timeout=15, context=ctx) as r:
            data = json.loads(r.read(2_000_000).decode('utf-8'))
        time.sleep(0.2)  # höflich zu Wikipedia
        return data
    except Exception:
        return None


def _search(kind, q, wanted, year, ctx):
    """Sucht in der deutschen Wikipedia und nimmt den ersten Treffer, der wirklich passt."""
    suffix = ' Fernsehserie' if kind == 'series' else ' Film'
    data = _get_json(WIKI_API, ctx, {
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': 0, 'gsrlimit': 5,
        'gsrsearch': '%s %s%s' % (q, year or '', suffix) if year and kind != 'series' else q + suffix,
        'prop': 'extracts|pageprops|pageimages', 'exintro': 1, 'explaintext': 1, 'exlimit': 'max', 'exsentences': 6,
        'ppprop': 'wikibase_item', 'piprop': 'thumbnail', 'pithumbsize': 600})
    pages = ((data or {}).get('query') or {}).get('pages') or {}
    wanted_n = [norm(w) for w in wanted]
    for p in sorted(pages.values(), key=lambda x: x.get('index', 99)):
        title = str(p.get('title') or '')
        base = re.sub(r'\s*\([^)]*\)\s*$', '', title).strip()
        extract = str(p.get('extract') or '').strip()
        head = (title + ' ' + extract[:800]).lower()
        if not extract:
            continue
        if max(difflib.SequenceMatcher(None, norm(base), w).ratio() for w in wanted_n) < 0.85:
            continue
        if ('serie' if kind == 'series' else 'film') not in head:
            continue
        if kind != 'series' and year and not any(str(y) in head for y in (year, year - 1, year + 1)):
            continue
        return {'title': base, 'overview': extract, 'thumb': (p.get('thumbnail') or {}).get('source'),
                'qid': (p.get('pageprops') or {}).get('wikibase_item')}
    return None


def _wikidata_ids(qid, kind, ctx):
    data = _get_json(WIKIDATA_API, ctx, {'action': 'wbgetentities', 'ids': qid, 'props': 'claims', 'format': 'json'})
    claims = (((data or {}).get('entities') or {}).get(qid) or {}).get('claims') or {}

    def first(prop):
        for c in claims.get(prop) or []:
            v = (((c.get('mainsnak') or {}).get('datavalue') or {}).get('value'))
            if isinstance(v, str) and v:
                return v
        return None
    ids = {}
    imdb = first(P_IMDB)
    if imdb and re.fullmatch(r'tt\d+', imdb):
        ids['imdb'] = imdb
    tmdb = first(P_TMDB_TV if kind == 'series' else P_TMDB_MOVIE)
    if tmdb and tmdb.isdigit():
        ids['tmdb'] = tmdb
    return ids


def find(kind, name, year, ctx=None):
    """kind 'movie'|'series'. Ergebnis: {'title','overview','thumb','ids'} oder None."""
    vs = variants(name)
    for q in vs:
        hit = _search(kind, q, vs, year, ctx)
        if hit:
            hit['ids'] = _wikidata_ids(hit['qid'], kind, ctx) if hit.get('qid') else {}
            return hit
    return None
