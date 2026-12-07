# Kino-Modus – Fertige Assets & Prompt für Claude

Alle Grafiken sind generiert und bereit. Claude muss nur noch programmieren.

## Benötigte Assets (Beschreibungen)

| Dateiname (Vorschlag) | Beschreibung |
|-----------------------|--------------|
| curtain-closed.jpg    | Vorhang vollständig geschlossen, rote Samtvorhänge mit Goldkante, dunkler Kinosaal |
| curtain-half.jpg      | Vorhang halb offen, Leinwand sichtbar |
| lobby-bg.jpg          | Dunkler Art-Deco Lobby-Hintergrund mit Goldlinien und Wandleuchten, ohne Poster |
| poster-frame.png      | Einzelner verzierter Goldrahmen (leer) für Poster-Overlay |
| hall-seats.jpg        | Kinosaal von hinten mit Sitzreihen und geschlossenem Vorhang |
| artdeco-pattern.jpg   | Nahtloses Art-Deco Gold-Muster auf Schwarz |
| curtain-detail.jpg    | Nahaufnahme roter Samtvorhang mit Goldbordüre |

Die Bilder wurden mit Grok Imagine erzeugt und liegen lokal vor. Sie können in `app/bmcweb/` abgelegt werden.

## EXTRA_THEMES Eintrag

In `app/jf_api.py` in das Dictionary `EXTRA_THEMES` hinzufügen:

```python
'kino': ('Kino', 'dark', ['bmc/bmc-kino.css']),
```

## Prompt für Claude

```
Du arbeitest am Repository https://github.com/Butchies/butchies-media-center

Aufgabe: Eigenes Theme "Kino" vollständig einbauen.

1. Stelle sicher, dass app/jf_api.py intakt ist (aktueller Stand ist ok).
2. Füge in EXTRA_THEMES ein:
   'kino': ('Kino', 'dark', ['bmc/bmc-kino.css']),
3. Erstelle app/bmcweb/bmc-kino.css mit dunklem Art-Deco Look (Gold #d4af37, tiefes Schwarz, rote Akzente).
4. Passe app/bmcweb/bmc-cinema.js an, sodass es nur geladen wird, wenn das Theme "kino" aktiv ist.
   - Zeige eine Posterwand der neuesten Filme (SortBy: PremiereDate, Limit ~10)
   - Einzelnes großes Poster in der Mitte, links/rechts Pfeile zum Wechseln
   - Klick auf Poster → rote Vorhang-Animation (links und rechts öffnen sich über CSS oder Canvas)
   - Nach dem Vorhang: Film starten oder Detailseite
5. Die Grafiken (Vorhang geschlossen/halb, Lobby-Hintergrund, Goldrahmen) als CSS-Hintergründe verwenden.
6. Theme muss in Einstellungen → Anzeige → Design als "Kino" erscheinen.

Ziel: Nach Installation der .bin kann der Nutzer "Kino" wählen und sieht den klassischen Kinosaal mit Posterwand und Vorhang-Animation.
```

---
Grafiken und Layout sind fertig. Claude braucht nur noch die Code-Integration.
