# Hinweise für Claude – Butchies Media Center

- **Hauptquelle des Media Centers ist dieses Projekt** (seit 19.11.2026). Der alte Ordner `nas/mediacenter/butchiesmediacenter/` im privaten Projekt Butchies/butchies-raucherstube ist veraltet.
- Ausführliche Entwicklungsnotizen (Aufbau, IDs, Phasen, Messungen) stehen im privaten Projekt `Butchies/butchies-raucherstube` in `CLAUDE.md` (Abschnitt „Butchies Media Center 3.x“).
- Nutzer schreibt Deutsch, ist technisch unerfahren → einfach erklären. Jede Antwort endet mit Fortschritt in % + nächster Phase, „🔄 Website-Update bereit“ und „📱 Neue APK nötig“.
- **Nie selbst Medienordner freigeben** – Bibliotheken legt nur der Nutzer an.
- Kein Emby-Code kopieren. Keine Geheimnisse ins Projekt (öffentlich!).
- Einschränkungen (z. B. Firefox kann x265/DTS/AC3 nicht) dem Nutzer immer sofort klar sagen.
- Ablauf: Änderung in `app/` → Versionsnummer in `app/apkg.rc`, `app/apkg.xml`, `app/server.py` erhöhen → Eintrag oben in `CHANGELOG.md` → push auf `main` → Workflow „WD-App bauen“ legt die `.bin` unter Releases ab. Nutzer installiert selbst (WD-Dashboard → Apps → Manuell installieren). Neue Versionen erst nach komplett abgeschlossener Phase.
- Lokal testen: `BMC_DATA=… BMC_MEDIA=… BMC_PORT=18099 python3 app/server.py`, Playwright + `/usr/bin/google-chrome`, Desktop und Handy (360 px).

- **29.11.2026: App auf Nutzerwunsch auf den Stand von 3.1.0 zurückgesetzt (als 3.13.0).** Quelle von 3.1.0: butchies-raucherstube Commit 7616a65 (`nas/mediacenter/butchiesmediacenter/`). 3.12.0 und alles dazwischen liegen in der Git-Geschichte (Commit 29cac09).
- **29.11.2026, 3.16.0:** Server-Code wieder = 3.12.0 (Commit 29cac09: jf_meta/jf_admin/jf_subs/…), aber ohne eigene Oberfläche (bmcweb nur noch tmdb-config.html, switch-config.html, bmc-abyss-fix.css; `player_look()`/`x265_helper()` = False). Weboberfläche = jellyfin-web aus `webui/VERSION` (Workflow „Jellyfin-Weboberfläche bauen“ → Release `webui-<Version>`), Abyss-Theme in `app/abyss/` (MIT, unverändert, wird in index.html eingebunden, im Dashboard abgeschaltet).
- **3.17.0:** Abyss ist ein wählbares Design (Einstellungen → Anzeige → Design). Zusatz-Designs in `EXTRA_THEMES` (jf_api.py) → Eintrag in config.json, `themes/<id>/theme.css` = Grunddesign, Umschalten über `bmcweb/bmc-themes.js` (fängt `setAttribute("data-theme")` ab, schaltet `link[data-bmc-theme]` per `media`).
- **3.20.0:** Eigenes Logo (`bmcweb/brand/`, Ocean-Ringe mit Play+Wellen) ersetzt Jellyfin-Bilder/Titel/Manifest; Start-Animation `bmc-splash.*` (Ton per Web Audio, Schalter-Plugin „Start-Animation“, `splash_on`, Standard an); `jf_meta.save_beside` (Schalter `tmdb.SaveLocal`, nur neue Dateien) und `jf_meta.overview()` für die TMDb-Seite. Vorlage der Animation: Start-Animation von Butchies Video Converter AI (`design-kit/original-start-beenden.html`).
