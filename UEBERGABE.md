# Übergabe-Prompt – Butchies Media Center (Stand 30.11.2026)

Du arbeitest an **Butchies Media Center** (Python-3.9-Server mit Jellyfin-API + jellyfin-web 10.11.11, Port 8097, WD MyCloud EX2 Ultra). Nutzer: Deutsch, technisch unerfahren, einfach erklären. Regeln stehen in `CLAUDE.md`. Vorlagen des Nutzers (`design/`) immer **1:1** übernehmen, nicht „übersetzen“. Nie selbst Medienordner freigeben.

## Was gemacht wurde
- 3.x: Jellyfin-API in Python (Login, Bibliotheken, Metadaten/TMDB, Untertitel, Playlists, Künstler, Geräte, WebSocket), Direct Stream, Browser-Hilfe (Remux), Fernzugriff über Apache-Port 8920.
- 3.11.1: die 6 Butchies-Farbdesigns wieder entfernt (auf Wunsch).
- **3.12.0:** komplette eigene Oberfläche nach den Vorlagen: Seitenleiste/Startseite/Bibliotheken/Suche/Einstellungen (`bmcweb/bmc-shell.*`), Detailseiten aller Typen (`bmc-moviedetail.*`), Player (`bmcweb/play/`), PlaybackInfo → eigener Player (`bmc-core.js`). Passwortwechsel verlangt immer das alte Passwort.

## Was offen ist
1. **Fehler gemeldet 30.11.2026:** Dashboard (`/web/#/dashboard`) zeigt „Unexpected Application Error – r.map is not a function“. Spur: Chunk `6496…` = Plugin-Bereich der Dashboard-Seitenleiste (`excludePaths: r?.map`, `r.map`) erwartet vom Server eine **Liste** der Plugin-Konfigurationsseiten (`/web/ConfigurationPages?enableInMainMenu=true`), bekommt aber offenbar ein Objekt/Fehler. Noch nicht bestätigt und nicht behoben: Route in `jf_api.py` suchen (Schein-Plugins „Butchies-Player“, „TMDb-Metadaten“, „Browser-Hilfe“), Antwort auf `[]`/Liste prüfen, lokal mit Playwright testen (`BMC_DATA=… BMC_MEDIA=… BMC_PORT=18099 python3 app/server.py`).
2. **Verwaltung/Dashboard im eigenen Design** (noch Original-Jellyfin-Look) – danach Gesamtfortschritt ca. 100 %.
3. Nutzer-Tests auf echten Geräten: Windows-Player, Android-App, Fire TV (Apps kommen aus `Butchies/jellyfin`); danach Log `grep "JF unbekannt" server.log` auswerten.
4. Hinweis: Jellyfin-.NET läuft auf diesem NAS nicht (32-KB-Seiten), Video-Umrechnung unmöglich (x265 nur über Gerät/Browser-Hilfe).

## Ablauf bei Änderungen
Änderung in `app/` → Version in `app/apkg.rc`, `app/apkg.xml`, `app/server.py` erhöhen → oben in `CHANGELOG.md` → push `main` → Workflow „WD-App bauen“ → `.bin` im Release. Neue Version erst nach komplett fertiger Phase. Antwort endet mit Fortschritt %, nächste Phase, „🔄 Website-Update“ und „📱 Neue APK nötig“.
