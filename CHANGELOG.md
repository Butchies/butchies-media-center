## 30.12.2026 – Butchies Media Center 4.3.2: Standort-Liste lud nicht (SSL-Zertifikatsfehler auf dem NAS) – nutzt jetzt dieselben Zertifikate wie TMDb; bei einem Fehler neuer Versuch nach 1 Stunde statt 24.

## 30.12.2026 – Butchies Media Center 4.3.1: Geräte-Seite aufgeräumt: gleiche Geräte (gleiches Modell, App, Benutzer – Browser bekommen nach dem Löschen ihrer Daten neue Kennungen) werden zu EINER Kachel zusammengefasst („x Anmeldungen zusammengefasst“, Protokoll und Rechte gelten für alle); Einträge, die 30 Tage nicht da waren, werden entfernt; „Abyss Spotlight“ (internes Laufband) ist kein Gerät mehr; Name aus dem Modell statt „Chrome Android“ (z. B. „Amazon Echo Show 11“, „Chrome (PC)“).

## 30.12.2026 – Butchies Media Center 4.3.0: Neue Geräte-Seite (Dashboard → Geräte, nur Administrator): Kacheln mit Gerätetyp/Modell (aus der Gerätekennung), System, App, ungefährem Standort („Zuhause“ bzw. Stadt/Land aus einer Offline-Liste von DB-IP, monatlich im Hintergrund geladen, keine Adresse geht nach draußen), Filter, Protokoll je Gerät (Anmelden, Wiedergabe Start/Stopp, Bearbeiten, Bilder, Löschen, Papierkorb) und Rechte pro Gerät (Abspielen, Herunterladen, Bearbeiten, Löschen, Verwaltung – zusätzlich zu den Benutzerrechten; das eigene Gerät kann sich die Verwaltung nicht selbst wegnehmen).

## 25.12.2026 – Butchies Media Center 4.2.2 (Admin, TMDb-Metadaten-Seite): Fortschrittsbalken überall – Suche doppelter Filme, Löschen („✔ Erfolgreich gelöscht“, Zeile verschwindet sofort), Neu-Einlesen der Bibliothek danach, „Sammlungen neu einlesen“ mit x von y und %. Neu: „Papierkorb prüfen“ / „Papierkorb endgültig leeren“ (.recycle, $RECYCLE.BIN, .Trash-… im Medienordner). Löschen über die Seite war und ist endgültig.

## 25.12.2026 – Butchies Media Center 4.2.1: Doppelte Filme löschen nimmt die Bilder dieser Datei mit (Poster, Hintergrund, Logo … mit gleichem Dateinamen). Ordner-Bilder (poster.jpg, fanart.jpg) bleiben für die verbleibende Version.

## 25.12.2026 – Butchies Media Center 4.2.0 (nur Administrator, Dashboard → Plugins → TMDb-Metadaten): Knopf „Sammlungen neu einlesen“; Sammlungen schon ab 2 Filmen (vorher 3), Filme ohne Reihe werden nach 30 Tagen erneut geprüft. Neu: „Doppelte Filme suchen“ – Liste aller mehrfach vorhandenen Filme mit Pfad, Auflösung, Codec, Größe; beste Datei mit ★; einzelne Dateien nach Rückfrage endgültig löschen.

## 25.12.2026 – Butchies Media Center 4.1.9: Angemeldet bleiben – zweite Reserve: Der Server erkennt das Gerät an Adresse + Browser-Kennung (im Heimnetz jedes Gerät, von unterwegs nur Echo Show/Silk) und stellt die Anmeldung wieder her, auch wenn der Browser Seitenspeicher UND Cookies gelöscht hat. Nach „Abmelden“ wird der Eintrag gelöscht.

## 25.12.2026 – Butchies Media Center 4.1.8: Echo Show: Wischen ruhiger – Kartenreihen ohne Schnapp-Punkte und weiches Scrollen, seitliches Wischen schiebt die Seite nicht mehr mit hoch/runter (overscroll-behavior), keine Hover-Vergrößerung beim Antippen.

## 25.12.2026 – Butchies Media Center 4.1.7: Sammlungen zeigen fehlende (schon erschienene) Filme der Reihe als graues Cover mit „Fehlt“ – nur in Sammlungen, nicht anklickbar. TV-App: Auf der Detailseite steuert die Fernbedienung nur noch Knöpfe, Karten (Besetzung, Staffeln, Ähnliches) und Reiter an – nicht mehr Genres, Studios, Links im Text und Datei-Infos.

## 20.12.2026 – Butchies Media Center 4.1.6: TV-App: „Abspielen“ im großen Startbild startete bei Folgen immer den originalen Player (Info-Link zeigt auf die Serie) – jetzt Geräte-Player. System-Check erkennt das Format auch am Dateinamen (x265/HEVC, DTS, AC3, E-AC3), wenn die Technikdaten noch nicht gelesen sind.

## 19.12.2026 – Butchies Media Center 4.1.5 / TV-App 5.0.1: TV-App: Geräte-Player (VLC) schaltet nach 10 s ohne Bild automatisch auf Software-Decoder (vorher nur schwarz). System-Check: Ist „Web-Player“ gewählt, prüft die App vor dem Start, ob das Gerät Video- und Tonformat kann – sonst wird automatisch der eigene Geräte-Player benutzt.

## 16.12.2026 – Butchies Media Center 4.1.4: TV-App fest auf Full HD (1920). Nach dem ersten Login erkennt sie die Auflösung des Fernsehers und zeigt eine Auswahl (Full HD empfohlen, 4K, Mittel, Groß); später im TV-Menü (⚙ → Anzeigegröße) wieder aufrufbar.

## 15.12.2026 – Butchies Media Center 4.1.3: TV-App nutzt die echte Auflösung des Fernsehers (Full HD 1920, 4K 3840). Anzeigemodus war leer (Jellyfin 12 kennt „desktop“ nicht mehr) – jetzt „Desktop (Legacy)“ als Vorgabe und frei wählbar (TV-App und Echo Show).

## 15.12.2026 – Butchies Media Center 4.1.2: TV-App prüft beim Start die Bildrate und schaltet bei Ruckeln automatisch auf „schlank“ (ohne Weichzeichner, Schatten, Animationen, weiches Scrollen). Im TV-Menü (⚙) umschaltbar: Leistung Automatisch / Schnell / Schön.

## 15.12.2026 – Butchies Media Center 4.1.1: TV-App passt sich an die Auflösung an wie der Browser am PC: 1920 Breite als Standard, Grundschrift nicht mehr doppelt so groß (Jellyfin-Regel für hohe Bildschirme und Android-Schriftvergrößerung abgeschaltet).

## 14.12.2026 – Butchies Media Center 4.1.0: Neuer Knopf „VLC“ auf der Detailseite (nur Android/Chromebook): öffnet die Originaldatei direkt in der VLC-App – spielt auch H.265, AC3 und DTS.

## 11.12.2026 – Butchies Media Center 4.0.9: „Kürzlich hinzugefügt in Filme ›“ öffnet die Filme-Bibliothek sortiert nach „Hinzugefügt am“ (neueste zuerst).

## 11.12.2026 – Butchies Media Center 4.0.8: Bildwechsel (Hintergrund, Poster, Logo) wird sofort überall angezeigt – Bilder ohne Kennung werden nicht mehr eine Woche im Browser zwischengespeichert.

## 11.12.2026 – Butchies Media Center 4.0.7: Identifizieren ersetzt jetzt auch Poster, Hintergrund und Logo im Medienordner durch die Bilder des neuen Treffers.

## 11.12.2026 – Butchies Media Center 4.0.6: Identifizieren wechselt jetzt komplett: alte eigene Änderungen und alte NFO-IDs werden verworfen, der neue TMDb-Treffer gewinnt (Titel, Beschreibung, Besetzung, Bilder).

## 11.12.2026 – Butchies Media Center 4.0.5: Stand 3.99.6 + Besetzung: Namen stehen unter dem Bild.

## 11.12.2026 – Butchies Media Center 4.0.4: App komplett zurück auf den Stand von 3.99.6 (alles danach entfernt).

## 11.12.2026 – Butchies Media Center 4.0.3: zurück auf den Stand von 3.99.9 (Original-Abyss, Medieninfo-Verschiebung und Design-Sperre-Änderung wieder entfernt).

## 11.12.2026 – Butchies Media Center 4.0.2: Original-Abyss: Design-Auswahl war gesperrt (ausgegraut) – Sperre aufgehoben, man kann wieder zu anderen Designs wechseln.

## 10.12.2026 – Butchies Media Center 4.0.1: Abyss und Butchies Standard: Medieninformationen/Dateien stehen jetzt bei den übrigen Angaben (vor der Besetzung) statt ganz unten.

## 10.12.2026 – Butchies Media Center 4.0.0: Original-Abyss (github.com/AumGupta/abyss-jellyfin, unverändert) wieder als eigenes Design „Abyss“. „Butchies Standard“ bleibt Standard.

## 10.12.2026 – Butchies Media Center 3.99.9: Besetzung – Namen stehen jetzt wirklich unter dem Bild (Abyss-Regel wurde vorher nicht überschrieben). Abyss heißt jetzt „Butchies Standard“, ist Standard-Design und steht ganz oben in der Design-Liste.

## 09.12.2026 – Butchies Media Center 3.99.8: Abyss Mobil/TV-Layout: doppelte, abgeschnittene Reihe Startseite/Favoriten unter der Kopfzeile entfernt.

## 09.12.2026 – Butchies Media Center 3.99.7: Echo Show (Silk): kleiner Vollbild-Knopf unten rechts (nur auf Silk).

## 09.12.2026 – Butchies Media Center 3.99.6: Abyss: Besetzung & Mitwirkende – das Porträtbild liegt nicht mehr über Name und Rolle (Kartenfeld wächst mit dem Bild).

## 08.12.2026 – Butchies Media Center 3.99.5: Administrator ist ausschließlich das Konto svennew02; alle anderen Konten sind normale Benutzer, auch wenn sie früher Admin waren. Gibt es svennew02 noch nicht, bleibt die bisherige Rolle (kein Aussperren).

## 07.12.2026 – Butchies Media Center 3.99.4: Detailseite wieder wie vorher: Logo und Titel-Text werden beide angezeigt; Emby-Hintergrundbild oben rechts entfernt (Layout wie bei 3.96.2). Bild-Editor und Fortschrittsbalken bleiben.

## 07.12.2026 – Butchies Media Center 3.99.3: Kino-Design wieder komplett entfernt (Design-Eintrag, Script, CSS).

## 07.12.2026 – Butchies Media Center 3.99.2: Der Fortschrittsbalken auf den Postern erscheint nur noch im Bereich „Weiterschauen“, nicht mehr bei angefangenen Filmen in anderen Listen.

## 07.12.2026 – Butchies Media Center 3.99.1: Kino-Design: großes Poster in der Mitte mit Pfeilen (auch Tastatur) zum Blättern durch die 10 neuesten Filme; Klick → roter Vorhang öffnet sich → Detailseite des Films. Art-déco-Lobby, Goldrahmen und Samt rein per CSS.

## 07.12.2026 – Butchies Media Center 3.99.0: Neues Design „Kino“ (Einstellungen → Anzeige → Design): dunkler Kinosaal mit goldenen Akzenten, Startseite mit Posterwand der neuesten Filme (nach Premierendatum); Klick auf ein Poster öffnet den roten Samtvorhang und führt dann zum Film. jf_api.py aus 85536d4 wiederhergestellt.

## 07.12.2026 – Butchies Media Center 3.98.2: Emby-Hintergrundbild kein eigenes Plugin mehr, sondern über die vorhandene Einstellung „Detailbanner“ (Profil → Anzeige) schaltbar; Logo, Cover und Text stehen wieder an der alten Stelle (Platz des Bildes oben bleibt frei, in jedem Design).

## 07.12.2026 – Butchies Media Center 3.98.1: Das Emby-Hintergrundbild ist jetzt ein Plugin und kann in Dashboard → Plugins ein- und ausgeschaltet werden (Standard: an).

## 07.12.2026 – Butchies Media Center 3.98.0: Alle Designs: Hintergrundbild der Film-/Serienseite wie bei Emby – groß oben rechts, geht nach links und unten sanft in den dunklen Hintergrund über.

## 07.12.2026 – Butchies Media Center 3.97.1: Bild-Editor: Hochladen und Online-Bild wählen ersetzen immer das vorhandene Bild (auch bei Hintergründen), keine zusätzlichen Bilder mehr; die sinnlosen Pfeile sind weg.

## 07.12.2026 – Butchies Media Center 3.97.0: Abyss: Gibt es ein Logo-Bild, wird der Titel-Text nicht mehr angezeigt – nur das Logo; ohne Logo bleibt der Text.

## 06.12.2026 – Butchies Media Center 3.96.2: Nebula-Detailseite zurück auf den Stand von 3.95.1 (Emby-Umbau und Bildänderungen entfernt).

## 06.12.2026 – Butchies Media Center 3.96.1: Nebula: Detailseite wieder im normalen Nebula-Layout (Tonspuren, Details, Knöpfe wie vorher); nur die Bilder angepasst – Hintergrundbild abgedunkelt über die ganze Seite, Cover mit sauberer Rundung.

## 06.12.2026 – Butchies Media Center 3.96.0: Nebula: Detailseite im Emby-Aufbau – kleineres Cover oben links, daneben Titel, Infozeile, Tonspuren, Knöpfe und Beschreibung in einer Spalte, Besetzung darunter, Hintergrundbild abgedunkelt über die ganze Seite.

## 06.12.2026 – Butchies Media Center 3.95.1: „Weitere Titel“ bei Darstellern: nur echte Schauspielrollen (keine Sprech-/Zeichentrickrollen, Dokus, Shows, „Self“, Moderation, Einträge ohne Rolle), Dubletten (gleicher Titel + Jahr) entfernt.

## 06.12.2026 – Butchies Media Center 3.95.0: Bilder in Originalauflösung: Poster, Hintergrund, Logo, Staffelposter von TMDb als „original“ (statt 780/1280 px), Darstellerfotos größer; sparsame Kopien nur noch ab 1000 px (Poster) bzw. 3840 px (Hintergrund). Früher erkannte Filme/Serien holen die großen Bilder im Hintergrund nach.

## 06.12.2026 – Butchies Media Center 3.94.1: Serienseite zeigt die Folgen jetzt auch beim ersten Öffnen: Folgen-Reihe wird wieder eingesetzt, wenn Jellyfin die Seite erst später aufbaut; fehlgeschlagene Abfragen werden wiederholt.

## 06.12.2026 – Butchies Media Center 3.94.0: Nebula zeigt jetzt auch das Spotlight-Banner (Abspielen / Info) auf der Startseite; schwarze Leiste auf der Detailseite blendet unten weich aus.

## 05.12.2026 – Butchies Media Center 3.93.8: Größenänderung des Detailseiten-Covers (3.93.2–3.93.7) zurückgenommen, Stand wie 3.93.1.

## 05.12.2026 – Butchies Media Center 3.93.7: Cover der Detailseite nur noch leicht kleiner (94 % / 88 % / 80 %), passt wieder zum Rest.

## 05.12.2026 – Butchies Media Center 3.93.6: Schrift der Detailseite wird nur noch im Design Abyss mitskaliert (in Nebula & Co. wurden Karten abgeschnitten); Cover und Abstand bleiben in allen Designs.

## 05.12.2026 – Butchies Media Center 3.93.5: Cover/Buttons der Detailseite folgen der Anzeigegröße in allen fünf Designs, jedes mit eigener Rechnung (Jellyfish, NeutralFin angepasst).

## 05.12.2026 – Butchies Media Center 3.93.4: Großes Cover, Buttons und Texte der Detailseite folgen Anzeigegröße und Schriftgröße in allen Designs (auch Nebula).

## 05.12.2026 – Butchies Media Center 3.93.3: Auf der Detailseite (Abyss) schrumpfen bei Anzeigegröße Klein/Kleiner/Extra klein auch Buttons, Titel und Texte mit.

## 05.12.2026 – Butchies Media Center 3.93.2: Das große Cover der Detailseite wird bei Anzeigegröße Klein / Kleiner / Extra klein mit kleiner (Abyss, Desktop); der Text rückt mit.

## 05.12.2026 – Butchies Media Center 3.93.1: Designs getrennt: Emby-Optik (Cast-Karten, Überschriften, „Über“) wirkt nur noch im Design Abyss, nicht mehr in Nebula, Jellyfish, Netflin, NeutralFin.

## 05.12.2026 – Butchies Media Center 3.93.0: Neues Plugin „Sammlungs-Vorschau“ (Dashboard → Plugins, standardmäßig aus): Maus über eine Sammlung fächert ihre Poster auf.

# Änderungen – Butchies Media Center

Neueste zuerst.


## 05.12.2026 – Butchies Media Center 3.92.0: Neue Designs „Netflin“ und „NeutralFin“
- „Netflin“ (ahza-code, GPL-2): Netflix-Look mit Schwarz/Grau/Rot, Kopfzeilen-Schriftzug „BUTCHIES“.
- „NeutralFin“ (KartoffelChipss, GPL-2, auf Basis von ElegantFin): schlichtes, neutrales Dunkel-Design.
- Beide laufen offline (Schriften lokal bzw. Systemschrift), Texte auf Deutsch. Wählbar unter Einstellungen → Anzeige → Design.

## 05.12.2026 – Butchies Media Center 3.91.0: Neues Design „Jellyfish“
- Neues Design „Jellyfish“ (n00bcodr, DBAD-Lizenz): blaue Farbpalette „Jellyblue“, runde Karten, Schrift Quicksand. Wählbar unter Einstellungen → Anzeige → Design.
- Läuft offline (Schriften und Hintergrund lokal), Texte auf Deutsch.

## 05.12.2026 – Butchies Media Center 3.90.0: Neues Design „Nebula“
- Neues Design „Nebula“ (MIT, nemesbak): runde Karten, Glas-Effekt, Verlauf Violett → Cyan. Wählbar unter Einstellungen → Anzeige → Design.
- Texte auf Deutsch übersetzt, Schrift ohne Google-Download (läuft offline auf dem NAS). Das Karussell des Designs ist nicht dabei – Butchies hat ein eigenes.

## 05.12.2026 – Butchies Media Center 3.89.5: Abyss-Design direkt auf Deutsch
- Im Abyss-Design selbst stehen „Abspielen“ und „Fortsetzen“ statt „Play“/„Resume“ (weitere englische Texte gibt es im Design nicht). Die Zusatzregel aus 3.89.4 entfällt.

## 05.12.2026 – Butchies Media Center 3.89.4: Taste „Play“ auf Deutsch
- Die Taste auf Film- und Serienseite hieß noch „Play“/„Resume“ (fest im Abyss-Design eingebaut). Jetzt „Abspielen“ und „Fortsetzen“.

## 05.12.2026 – Butchies Media Center 3.89.3: Filmseite – Knöpfe links unter der Infozeile
- Auf der Filmseite stehen Abspielen, Gesehen, Favorit und Mehr jetzt links unter Titel und Infozeile (wie auf der Serienseite und bei Emby), nicht mehr weit rechts außen.

## 05.12.2026 – Butchies Media Center 3.89.2: Filmseite wieder wie vorher (Fehler in 3.89.0 behoben)
- Der neue Kopfbereich aus 3.89.0 überdeckte Titel und Beschreibung (Poster zu groß, Texte übereinander). Zurückgenommen: Poster, Logo, Titel und Knöpfe sind wieder wie in 3.88.
- Beibehalten: Besetzung mit Rollen mittig, „Über“-Abschnitt, Überschriften.

## 05.12.2026 – Butchies Media Center 3.89.1: Oberfläche immer auf Deutsch
- Die Oberfläche startet jetzt immer auf Deutsch, auch wenn der Browser (z. B. Silk, Firefox) auf Englisch steht. Wer in den Einstellungen selbst eine Sprache wählt, behält sie.

## 05.12.2026 – Butchies Media Center 3.89.0: Film- und Serienseite im Emby-Aufbau
- Poster links, daneben Titel, Infozeile, Video/Audio/Untertitel, Knöpfe und Beschreibung (wie bei Emby).
- Besetzung & Mitwirkende: Hochformat-Porträts, Name fett, Rolle darunter, mittig. Bildunterschriften bei „Ähnlich wie dieses“ mittig.
- Neuer Abschnitt „Über“ (Genres, Studios) am Ende der Seite. Serien: Folgenreihe mit Staffelwahl unter dem Kopfbereich.

## 05.12.2026 – Butchies Media Center 3.88.2: Menü sofort, Startseite bleibt gefüllt
- Das Drei-Punkte-Menü (Identifizieren, Bilder bearbeiten …) öffnet sofort, wie bei Emby: Film und Benutzer werden nicht mehr erst beim Klick vom Server geholt, sondern aus dem schon geladenen Stand genommen.
- Nach Scan/Identifizierung wird der Katalog im Hintergrund neu gebaut; bis er fertig ist, wird der alte Stand geliefert. Vorher hing die Seite währenddessen und zeigte „Nichts hier“.

## 05.12.2026 – Butchies Media Center 3.88.1: Animation nicht mehr bei Aktualisieren
- Die Start-Animation erscheint nur noch beim neuen Aufrufen der Seite, nicht mehr bei F5/Aktualisieren/Zurück.
- Zeigt die Startseite „Nichts hier“ (z. B. weil das NAS beim Laden zu langsam war), lädt sie sich bis zu 3-mal von selbst neu.

## 05.12.2026 – Butchies Media Center 3.88.0: Anmeldung bleibt, neue Filme werden erkannt
- Nach dem Anmelden erscheint das Login-Fenster nicht mehr ein zweites Mal; nur noch eine Start-Animation.
- „Angemeldet bleiben“ gilt jetzt dauerhaft bis zum Abmelden (auch Jellyfins eigene Auto-Login-Einstellung wird mitgesetzt).
- Silk/Echo Show: Zusätzlich zum Browserspeicher wird ein sicheres Anmelde-Cookie (HttpOnly) gesetzt, damit die Anmeldung nicht verloren geht, wenn der Browser den Speicher leert. Abmelden löscht es.
- Neue Filme/Serien werden zuerst und schneller identifiziert; ändert sich ein Film, werden nicht mehr alle anderen neu gesucht.
- Mehr Suchvarianten (gekürzte Titel, englische Suche); bereits erkannte Daten gehen nie verloren; Wiederholung bei „nicht gefunden“ nach 6 Stunden für neue Dateien.

## 05.12.2026 – Butchies Media Center 3.87.0: Play ruft fehlende Daten erst ab
- Klickst du bei einem Film oder einer Folge auf Play/Fortsetzen und es fehlen Cover oder Beschreibung, werden die Daten (NFO/TMDb) jetzt zuerst abgerufen („Daten werden abgerufen …“, höchstens ca. 20 Sekunden) und danach startet die Wiedergabe. Gesperrte Einträge (Daten sperren) bleiben unverändert. Ohne TMDb-Schlüssel startet es nach der Wartezeit trotzdem.

## 05.12.2026 – Butchies Media Center 3.86.0: Logo-Bild ersetzt den Titel-Text
- Hat ein Film oder eine Serie ein Logo-Bild, steht der Titel nicht mehr zusätzlich als Text darunter (bei Staffel/Folge verschwindet der doppelte Serienname). Ohne Logo bleibt der Text.

## 05.12.2026 – Butchies Media Center 3.85.0: Serienseite exakt wie am 03.12. um 22:40
- Serienseite genau auf den Stand von Version 3.67.0 gebracht: auch die Rand-Abstände der Verschiebung (3.68.0) sind entfernt. Staffel-Auswahl und Folgen stehen in der Inhaltsspalte rechts neben dem Cover.

## 04.12.2026 – Butchies Media Center 3.84.0: Serienseite wie vor der Verschiebung (3.69.0 zurückgenommen)
- Staffel-Auswahl und Folgen stehen wieder an der ursprünglichen Stelle in der Inhaltsspalte (rechts neben dem Cover), ohne die Verschiebung nach ganz links unter das Cover.

## 04.12.2026 – Butchies Media Center 3.83.0: Serienseite mit Staffel-Auswahl wieder da
- Serienseite wieder wie vor 3.75.0: Staffel-Auswahl (Auswahlfeld) und darunter die Folgen mit Bild, „S1:E1 - Titel“, Datum · Dauer und Kurzbeschreibung. Die Staffel-Kartenreihe des Jellyfin-Originals entfällt dadurch wieder.

## 04.12.2026 – Butchies Media Center 3.82.0: Detailseiten wieder wie im Original
- Das festgehaltene Cover auf den Detailseiten (3.81.0) ist wieder weg: Cover scrollt mit der Seite wie im Jellyfin-Original. Die Sprechrollen-Filterung auf der Darsteller-Seite bleibt.

## 04.12.2026 – Butchies Media Center 3.81.0: Cover bleibt stehen, keine Sprechrollen mehr
- **Detailseiten am PC (wie Emby):** das Cover links bleibt beim Scrollen sichtbar, rechts läuft alles mit der Seite.
- **Darsteller-Seite „Weitere Titel“:** Sprechrollen (Zeichentrick/Synchron, „(voice)“) werden ausgeblendet – nur echte Auftritte und Regie.

## 04.12.2026 – Butchies Media Center 3.80.0: Scrollen in Fenstern zurückgenommen
- Die Liste auf Staffel-, Serien- und Darstellerseiten scrollt nicht mehr in einem eigenen Fenster (3.78.0 rückgängig) – die ganze Seite scrollt wieder wie im Original.

## 04.12.2026 – Butchies Media Center 3.79.0: Bibliotheken heißen deutsch
- Englische Standardnamen von Bibliotheken werden überall deutsch angezeigt: „Movie/Movies“ → „Filme“, „Series/TV Shows“ → „Serien“, „Music“ → „Musik“ (Menü, Reiter, Startseite, „Kürzlich hinzugefügt in …“). Eigene Namen bleiben unverändert.

## 04.12.2026 – Butchies Media Center 3.78.0: „Kürzlich hinzugefügt in …“ einzeln, Folgenliste scrollt für sich
- **Startseite:** „Neueste Medien“ wird wie bei Emby je Bibliothek zu eigenen Bereichen („Kürzlich hinzugefügt in Serien“ usw.) – jeder lässt sich im Startseiten-Editor löschen, verschieben, bearbeiten; neuer Typ „Neueste Medien einer Bibliothek“. Überschrift mit Pfeil öffnet die Bibliothek.
- **Staffel-/Serienseite (PC):** nur die Liste scrollt, Cover und Titel bleiben stehen (am Handy unverändert).

## 04.12.2026 – Butchies Media Center 3.77.0: Startseitenbereiche und Bildgröße wie bei Emby (ohne TV)
- **Einstellungen → Startseite:** neuer Editor – Bereiche hinzufügen, per Griff ziehen, bearbeiten, löschen (bis 10, Grenze von Jellyfin). Typen: Meine Medien (auch klein), Weiterschauen, Musik/Bücher weiter, Nächste Folge, Neueste Medien und „Dynamische Medien“ (Medienart, Bibliothek, Genre, Filter, Sortierung, Anzahl, Inhalt einer Sammlung/Wiedergabeliste, eigene Bildgröße je Bereich). TV/Live-TV-Bereiche entfernt.
- **Bildgröße** (Einstellungen → Anzeige) nach Emby-Prinzip: Extra klein, Kleiner, Klein, Standard, Groß, Größer, Extragroß (Karten pro Reihe ±3, Mindestzahl wie bei Emby). Alte Einstellungen werden umgestellt.

## 04.12.2026 – Butchies Media Center 3.76.0: Komplette Filmografie, Cover-Größe überall, eigene Sammlungs-Cover
- **Darsteller-Seite:** unter den Filmen auf deiner Platte erscheint „Weitere Titel (nicht in deiner Bibliothek)“ mit allen Filmen/Serien des Darstellers laut TMDb (Karten öffnen die TMDb-Seite; Talkshows/„Er selbst“ werden ausgeblendet). Nur mit TMDb-Schlüssel, 7 Tage zwischengespeichert.
- **Cover-Größe** (Einstellungen → Anzeige) gilt jetzt auch auf allen Detailseiten (Darsteller, Sammlungen, Ähnliche Titel, Besetzung …). Das große Cover oben auf der Detailseite bleibt unverändert.
- **Sammlungs-Cover:** Das eigene TMDb-Plakat der Sammlung wird jetzt gesucht (deine Sprache → Englisch → beste Plakat-Liste) und bei Fehlschlag einmal am Tag neu versucht, statt das Cover eines einzelnen Films zu nehmen.

## 04.12.2026 – Butchies Media Center 3.75.0: Serienseite wieder Jellyfin-Original
- Die Emby-ähnliche Folgenreihe und die Umstellung der Serienseite (3.47–3.69) sind abgeschaltet; die Serienseite sieht aus wie im normalen Jellyfin.
- Serien mit Release-Gruppe vorn im Dateinamen (z. B. „pl3x reacher“) werden mit der vorhandenen Serie („Reacher“) zusammengeführt; „pl3x“ wird immer entfernt.

## 04.12.2026 – Butchies Media Center 3.74.0: „Kollektionen“ heißt jetzt „Sammlungen“
- Der Startseiten-Bereich heißt „Sammlungen“ (wie der Menüpunkt) und sein Pfeil öffnet den Menüpunkt „Sammlungen“.

## 04.12.2026 – Butchies Media Center 3.73.0: Kollektionen mit Cover, Pfeil und Begrenzung
- **Cover der automatischen Kollektionen** werden jetzt angezeigt (der Server kannte sie beim Bildabruf ohne Anmeldung nicht und antwortete „nicht gefunden“).
- Startseiten-Bereich „Kollektionen“: höchstens 10 Einträge, Überschrift mit Pfeil wie bei „Kürzlich hinzugefügt in …“; der Pfeil öffnet den Reiter „Kollektionen“ der Filmseite.
- Reiter „Kollektionen“ der Filmseite zeigt jetzt die Sammlungen (war leer, weil Sammlungen keiner Bibliothek zugeordnet sind).

## 04.12.2026 – Butchies Media Center 3.72.0: „Kürzlich hinzugefügt“ öffnet die Liste
- Der Pfeil neben „Kürzlich hinzugefügt in Filme/Serien“ auf der Startseite öffnet jetzt die Liste der Filme/Serien (Reiter 1) statt „Vorschläge“.

## 04.12.2026 – Butchies Media Center 3.71.0: Vorschläge wie bei Emby
- Reiter „Vorschläge“ der Film-Bibliothek zeigt jetzt Empfehlungen aus dem, was angeschaut wurde: „Weil du X gesehen hast“, „Mit <Schauspieler>“, „Regie <Name>“ (nur ungesehene Filme der gleichen Bibliothek, ähnlich nach Genre, Schauspielern, Studios, Schlagwörtern). Ohne Seh-Verlauf bleibt der Bereich leer.

## 04.12.2026 – Butchies Media Center 3.70.0: Fehler „m.map is not a function“ im Reiter Vorschläge behoben
- Der Reiter „Vorschläge“ der Film-Bibliothek (Klick auf „Kürzlich hinzugefügt in Movie“) stürzte ab, weil der Server bei den Film-Empfehlungen ein Objekt statt einer Liste schickte. Jetzt kommt eine (leere) Liste, die Seite lädt.

## 03.12.2026 – Butchies Media Center 3.69.0: Serienseite – Staffel und Folgen wirklich unter dem Cover
- Staffel-Auswahl und Folgen-Leiste rücken auf der Serienseite ganz nach links (8 px), volle Breite, und starten immer unterhalb des Covers (keine Überlagerung), auch bei kleineren Fenstern. In 3.68.0 fehlte das, weil die Folgen-Leiste im Textblock rechts neben dem Cover sitzt.

## 03.12.2026 – Butchies Media Center 3.68.0: Serienseite nach Nutzer-Anordnung
- Staffel-Auswahl und Folgen-Leiste stehen ganz links (8 px) unter dem Cover und laufen über die volle Breite; Besetzung und weitere Abschnitte danach bei 55 px.

## 03.12.2026 – Butchies Media Center 3.67.0: Echo – Seite rutscht nicht mehr nach links
- Auf dem Echo kann die Seite nicht mehr seitlich verschoben werden (Poster und Überschriften waren links abgeschnitten).

## 03.12.2026 – Butchies Media Center 3.66.0: Sammlungen erst ab 3 Filmen
- Eine Sammlung erscheint erst, wenn mindestens 3 Filme dazu vorhanden sind (vorher 2).

## 03.12.2026 – Butchies Media Center 3.65.0: Echo Show – immer PC-Oberfläche
- Der Echo (Silk) bekommt jetzt immer die PC-Oberfläche (Kopfleiste, Banner, Karten wie am PC), auch wenn früher etwas anderes gespeichert war.

## 03.12.2026 – Butchies Media Center 3.64.0: Echo Show – Layout wie am PC
- Der Echo (Silk) nutzt die normale PC-Oberfläche; Größe nur nach der Bildschirmauflösung, keine Gerätesonderlösung mehr.

## 03.12.2026 – Butchies Media Center 3.63.0: Echo Show – Standard-Ansicht
- Auf Nutzerwunsch ist die Sonderansicht für Echo Show/Silk abgeschaltet: der Echo zeigt dieselbe Standard-Oberfläche wie jeder Browser (Test der alten Ansicht nur noch mit `?silk=1`).

## 03.12.2026 – Butchies Media Center 3.62.0: Echo – Ansicht von gestern wiederhergestellt
- Kopfleiste, Schriftgröße und Seitenaufbau der Silk-Ansicht wieder wie in 3.57 (die Änderungen von 3.58–3.61 haben die Kopfleiste doppelt übereinander gelegt).
- Behalten: Besetzungs-Fotos im Hochformat (2:3) und größere ‹ ⌂ ☰ oben links auf der Filmseite.
- Banner auf der Startseite ist auf dem Echo standardmäßig aus; an mit `?silkband=1`, aus mit `?silkband=0`. Original-Ansicht jederzeit mit `?silk=0`.

## 03.12.2026 – Butchies Media Center 3.61.0: Echo – Seite nicht mehr seitlich verschiebbar
- Silk-Ansicht: kein seitliches Verschieben mehr (Seitenanfang rutschte nach links raus), Kopfleiste darf schrumpfen statt umzubrechen. Zurück zur Original-Ansicht jederzeit mit `?silk=0` an der Adresse.

## 03.12.2026 – Butchies Media Center 3.60.0: Echo-Ansicht – Banner, Fotos, Kopfleiste
- **Banner (Spotlight) der Startseite läuft jetzt auch auf dem Echo Show** (`bmc-themes.js` lud es für Silk bewusst nicht). Abschalten: Adresse mit `?silkband=0` öffnen, wieder an mit `?silkband=1`.
- Besetzungs-Fotos (Handy-Modus von Abyss: 35 vw quadratisch, dadurch abgeschnittene Gesichter) jetzt 15 vw breit im Hochformat 2:3 (Hochformat des Geräts: 26 vw).
- Kopfleiste: Tab-Namen brechen nicht mehr um („Butchies Media Center“ stand dreizeilig), Abschnittstitel mit Pfeil bleiben in einer Zeile.

## 03.12.2026 – Butchies Media Center 3.59.0: Echo-Ansicht passt sich der Bildschirmgröße an
- Silk-Ansicht rechnet die Größe jetzt aus dem Fenster (gemessen am Echo Show: 1920×1200, Faktor 1 → Grundschrift 26 px) und rechnet beim Drehen/Ändern neu. Symbole, Tasten und Kopfzeile wachsen mit (rem statt feste Pixel). Hochformat wird erkannt (`bmc-portrait`).
- Feinabstimmung: Adresse mit `?silkscale=1.2` öffnen (0,8 bis 1,6), `?silkscale=auto` setzt zurück.

## 03.12.2026 – Butchies Media Center 3.58.0: Echo-Show-Ansicht (Silk) größer und mit Banner
- Symbole ‹ ⌂ ☰ oben links auf der Filmseite deutlich größer (72 px), Kopfzeile der Startseite mit größeren Tasten, Schrift und Profilbild.
- Besetzung & Mitwirkende / Ähnliches auf der Filmseite: Fotos nicht mehr riesig (ca. 6 nebeneinander).
- Das große Spotlight-Banner der Startseite (wie am PC) wird auf dem Echo wieder angezeigt (war seit 3.44.0 für Silk abgeschaltet).

## 03.12.2026 – Butchies Media Center 3.57.0: Titelmusik automatisch
- Serien bekommen ihre Titelmusik automatisch aus dem Titelmusik-Archiv von Plex (tvthemes.plexapp.com/<TVDB>.mp3, wie die Emby-Plugins). Gespeichert nur in `data/meta/themes/` – Medienordner bleiben unverändert; eigene theme.mp3 hat Vorrang. Nicht gefundene erst nach 30 Tagen erneut.
- Neuer Schalter „Titelmusik laden“ (Standard an, `theme_dl`). Plex kann das Archiv jederzeit abschalten.
- Technik: `app/jf_themes.py`.

## 03.12.2026 – Butchies Media Center 3.56.0: Titelmusik
- Serien- und Filmseiten spielen die Titelmusik, wenn im Ordner `theme.mp3` (oder .m4a/.flac/.ogg/.opus/.wav) bzw. ein Unterordner `theme-music` liegt (Filme nur mit eigenem Ordner). Dateien werden nur gelesen.
- Schalter unter Einstellungen → Erweiterungen: „Titelmusik“ (Standard an, `theme_on`). Am Gerät zusätzlich Einstellungen → Anzeige → „Titelmusik abspielen“.

## 03.12.2026 – Butchies Media Center 3.55.0: Weiterschauen je Serie nur letzte Folge
- „Weiterschauen“ zeigt von jeder Serie nur noch die zuletzt angefangene Folge (vorher alle angefangenen Folgen). Filme unverändert.
- Neuer Schalter unter Einstellungen → Erweiterungen: „Weiterschauen“ (Standard an, `resume_one`).

## 03.12.2026 – Butchies Media Center 3.54.0: Film-Sammlungen automatisch
- Filme einer Reihe (z. B. „Hotel Transsilvanien“ 1–3) erscheinen automatisch zusammen unter „Sammlungen“ – sortiert nach Jahr, mit Name, Beschreibung und Poster von TMDb. Ab 2 vorhandenen Filmen.
- Neuer Schalter auf der TMDb-Seite: „Film-Sammlungen automatisch anlegen“ (Standard an). Eigene Sammlungen bleiben unverändert, automatische lassen sich nicht löschen.
- Technik: `app/jf_collections.py` (Hintergrund-Abfrage je Film einmal, Speicher `data/meta/collections.json`, Poster `data/meta/coll/`).

## 03.12.2026 – Butchies Media Center 3.53.0: Schauspieler-Infos
- Darsteller-Seiten zeigen jetzt Lebenslauf, Geburtstag, Geburtsort (und ggf. Todestag) von TMDb – vorher wurden diese Infos gar nicht geladen.
- Neue Option (TMDb-Seite, Standard an): „Schauspieler-Infos auf Englisch, wenn es keine deutschen gibt“. Zwischenspeicher 30 Tage in `data/meta/people/<id>.json` (`jf_meta.person_info`).

## 03.12.2026 – Butchies Media Center 3.52.1: Ordnerstruktur wieder sichtbar
- „Über“ zeigt je Version wieder den Ordnerweg (Zeile „Ordner“: Medienordner › Unterordner …) und darunter den Dateinamen. Ursache: 3.52.0 nahm den kurzen Pfad der Version (nur Dateiname). Neu: `BmcPath` in jeder Version.

## 03.12.2026 – Butchies Media Center 3.52.0: alle Versionen eines Films unten sichtbar
- „Über“ auf der Filmseite zeigt bei mehreren Versionen (z. B. 1080p und 4K) **jede Version mit eigener Karte** (Cover, Datei, Video, Ton, Untertitel); nur 1 Untertitel je Version. Die Liste verschwindet nicht, wenn oben eine andere Version gewählt wird.
- Codec-Test: Ist das Bild schuld (z. B. H.265 10 Bit auf Echo Show), steht das jetzt so da – nicht mehr „keine Tonspur rettet es“.
- Löschen von Versionen bewusst NICHT eingebaut (auf Nutzerwunsch zurückgestellt).

## 03.12.2026 – Butchies Media Center 3.51.0: Codec-Test mit System-, Netz- und Detail-Angaben
- Gerät wird erkannt (Echo Show/Fire über Silk), Betriebssystem, Chromium-/Silk-Version, GPU in der Auswertung.
- **Netz:** Antwortzeit zum Media Center, Erreichbarkeit von Google, GitHub, TMDb, Cloudflare (vom Gerät aus, nur Anfrage – keine Daten gesendet), WebRTC-Verbindungsart (STUN von Google). Keine IP-Adressen werden gespeichert.
- **Apps einbinden:** Service-Worker, „Zum Startbildschirm“, installierte verwandte Apps; Hinweis, was eine Webseite nicht kann.
- Textdatei in der Freigabe enthält jetzt jede rote/gerettete Zeile mit Grund und die gelernten KI-Regeln.

## 03.12.2026 – Butchies Media Center 3.50.0: Auswertung als Textdatei in einer Freigabe
- Der Codec-Test legt die Auswertung zusätzlich als `Codec-Test-<Gerät>.txt` in die Freigabe **TimeMachineBackup** (sonst Public), damit sie im Explorer ohne Zugriff auf den Datenordner abrufbar ist. Pfad wird nach dem Test angezeigt; fehlt die Freigabe, passiert nichts.

## 03.12.2026 – Butchies Media Center 3.49.0: fertiges Test-Paket (Ton, Bild, Untertitel)
- **Neu: Test-Paket in der App** (ca. 11 MB, 228 Dateien, `app/codectest/`): fertige Mini-Clips, ffmpeg auf dem Server ist dafür nicht nötig. Enthält 8 Video-Formate × 12 Tonformate, Mix mit mehreren Tonspuren (inkl. AAC-Ersatzspuren für die KI), reine Tondateien (Stereo, 5.1, 7.1, verschiedene Abtastraten), Auflösungen 480p bis 4K, Bildraten 24–60, HDR10/HLG, Farbformate 4:2:2/4:4:4, Untertitel (eingebaut und als Datei) und Standbilder (JPG, PNG, WebP, AVIF, GIF, BMP, ICO, SVG).
- **Neue Phase „5 · Bild, Surround, HDR, Untertitel, Bilder“** im Codec-Test; die Auswertung fasst alles in einfacher Sprache zusammen.
- Technik: `/bmc/codectest/pack/<datei>`, Erzeugung mit `tools/make_codectest_pack.py`. Dateinamen ohne „+“ (sonst 404).
- Hinweis: Rot bei H.265/HDR heißt nur, dass das jeweilige Gerät es nicht kann.

## 03.12.2026 – Butchies Media Center 3.48.0: Codec-Test in den Einstellungen
- **Neu: Einstellungen → Startseite → „Butchies“ → Codec-Test.** Prüft auf dem Gerät, auf dem du gerade bist: H.264 / H.265 (zusätzlich VP9, AV1) mit 8 und 10 Bit, 12 Tonformate (AAC, MP3, Opus, Vorbis, FLAC, AC3, E-AC3, DTS, TrueHD, PCM, ALAC, MP2) und einen Mix aus mehreren Tonspuren. Ergebnis als Farb-Tabelle (grün / rot / „KI“ = gerettet).
- **Regel-KI** (feste Regeln, kein Sprachmodell): wird etwas rot, probiert sie andere Tonspuren (gleiche Sprache, bekannte Formate zuerst) und dann die Umwandlung des Tons in AAC durch den Server. Was geholfen hat, wird als Regel pro Gerät gespeichert (`data/codectest/`).
- **Gerät & Hardware:** Modell/Android-Version (soweit der Browser sie meldet), Kerne, Arbeitsspeicher (Näherung), Grafik, HDR, Ton-Kanäle, Netz, Akku, Hardware-Decoder je Format (inkl. 4K), Kopierschutz Widevine L1/L3 / PlayReady (so prüfen Netflix/Amazon), Speicher und was die Seite gespeichert hat.
- **Auswertung** in einfacher Sprache mit „Kopieren“-Knopf. Prüfclips erzeugt der Server mit ffmpeg, falls vorhanden; „Meine Filme“ geht auch ohne ffmpeg (echte Dateien, je Kombination ein Film).
- **Einschränkungen (ehrlich):** Eine Webseite darf nicht lesen, welche Apps installiert sind (Netflix, Amazon, andere Player), und kann keine APK still installieren – nur laden, dann bestätigst du selbst. Das Lesen installierter Apps ginge nur über die TV-App mit neuer APK. Tonspur-Wechsel/AAC-Umwandlung brauchen ffmpeg auf dem Server.
- Technik: `app/jf_codectest.py` (`/bmc/codectest/plan|clip|report`), `app/bmcweb/bmc-codectest.js`; im Test mit Chrome (Desktop) alle 96 Prüfclips + 16 Mix + 5 Beispielfilme.

## 01.12.2026 – Butchies Media Center 3.47.1
- Handy: Filmseite ohne doppelte Kopfzeile (Symbole ‹ ⌂ ☰ sitzen in der Leiste), Player nur eine Leiste mit Logo, Player-Knöpfe kleiner.
## 01.12.2026 – Butchies Media Center 3.47.0 und TV-App 5.0.0: Fernseher neu
- **TV-App zeigt die normale Oberfläche** (wie am PC), groß für die Couch. Anzeigegröße in drei Stufen.
- **Fernbedienung:** Pfeiltasten springen mit blauem Rahmen von Element zu Element, OK öffnet, Zurück geht zurück.
- **Anmelden per QR-Code:** am Fernseher scannen, am Handy bestätigen – kein Passwort tippen. Code gilt 3 Minuten und nur einmal.
- **Geräte-Player:** Filme laufen über den Videochip (unverändert, ohne Umwandeln); die Stelle wird für „Weiterschauen“ gespeichert.
- **Laufband abschaltbar:** Menütaste der Fernbedienung oder ⚙ unten links.
- Die App bringt die großen Dateien der Oberfläche selbst mit (schnellerer erster Start, weniger Last auf dem Server).
- Im Browser am PC und Handy ändert sich nichts.
- Im Test am PC geprüft, noch nicht auf einem echten Fernseher.

## 01.12.2026 – Butchies Media Center 3.46.0: sparsame Bilder
- Poster, Hintergründe, Staffel-Cover und eigene Bilder neben den Filmen bekommen auf dem Server eine **sparsame Kopie** (Poster höchstens 600 Pixel breit, Hintergründe höchstens 1920). Die **Originale bleiben unverändert**.
- Neue Bilder werden automatisch verkleinert, vorhandene nach und nach im Hintergrund. Bringt es kaum etwas, bleibt das Original. Durchsichtige Logos bleiben, wie sie sind.
- Eigene Bilder bis 30 MB werden jetzt angezeigt (vorher bei über 5 MB gar nicht).
- Darsteller-Fotos werden nur noch vorübergehend gespeichert (7 Tage ungesehen oder über 50 MB: gelöscht, bei Bedarf neu geladen).
- Noch nicht auf dem NAS geprüft.

## 01.12.2026 – Butchies Media Center 3.45.0: angemeldet bleiben
- Die Oberfläche meldet nicht mehr ab, wenn der Server beim Öffnen kurz nicht antwortet (WLAN weg, NAS startet, Update). Sie versucht es etwa 5 Minuten lang weiter.
- „Angemeldet bleiben“ gilt 1 Jahr und verlängert sich bei jeder Nutzung (vorher fest 30 Tage). Alte Anmeldungen werden mit verlängert.
- Beliebig viele Geräte gleichzeitig; jedes Gerät muss sich einmal anmelden. Abmelden oder Passwort ändern wirkt wie bisher.

## 01.12.2026 – Butchies Media Center 3.44.0: eigene Ansicht für Silk (Echo Show)
- Silk wird automatisch erkannt: feste Kopfleiste, große Tasten und Schrift, fünf Cover pro Zeile, Filmseite mit Cover links und großem „Abspielen“-Knopf, große Player-Tasten.
- Ohne Laufband und Weichzeichner (schneller). Zum Ausprobieren am PC: Adresse mit `?silk=1`, aus mit `?silk=0`, automatisch mit `?silk=auto`.
- Noch nicht auf einem echten Echo Show geprüft.

## 01.12.2026 – Butchies Media Center 3.43.0: nur noch Original-Player, Design in allen Browsern
- Alle zusätzlichen Player sind aus dem Server ausgebaut (Butchies-Player, h265web.js, Gerätetest, Einstellung „Alternativer Player“, Knopf auf der Filmseite). Es spielt wieder nur der Original-Player der Oberfläche (Direct Stream).
- Behoben: In Chrome, Edge, der Android-App und auf dem Echo Show wurde das Abyss-Design nicht geladen (nur Firefox zeigte es richtig). Ursache: `link.disabled` in `bmc-themes.js`.
- Einschränkung: Formate, die ein Gerät selbst nicht kann (z. B. 10-Bit-HEVC am Echo Show, DTS/AC3 im Browser), spielen dort nicht.

## 01.12.2026 – Butchies Media Center 3.42.0: Originaldatei immer zuerst direkt versuchen
- Neu: Menüpunkt **Gerätetest** (auch direkt `http://NAS-IP:8097/test`) (zeigt, welche Testfilme und eigenen Filme der Browser direkt abspielt).
- Bei HEVC, H.264, VP9 und AV1 probiert der Server-Player zuerst den Videoplayer des Geräts, auch wenn der Browser das Format nicht meldet. Bei Fehler, fehlendem Bild/Ton oder ohne Start nach 12 s: Software-Decoder. Nur Direct Stream.

## 01.12.2026 – Butchies Media Center 3.41.0: Server-Player wählt Hardware oder Software
- Butchies-Player (vom Server): Kann der Browser Bild und Ton selbst, läuft sein Videoplayer (Hardware-Decoder, wenn verfügbar); sonst oder bei Fehler der Software-Decoder. Direct Stream.
- Im Browser ist er jetzt Standard (Einstellungen → Wiedergabe → Alternativer Player), auch über die Kachel-Knöpfe.
- Behoben: „Zurück“ aus dem Player öffnet wieder die Filmseite.
- Einschränkung: DTS/TrueHD laufen komplett über Software, auch das Bild.

## 01.12.2026 – Butchies Media Center 3.40.0: neuer App-Player mit VLC-Kern (App 4.2.0)
- Ersetzt den Media3-Player aus 3.39.0: libVLC 3.6.4 (LGPL-2.1), Hardware-Decoder mit Software-Ausweichweg (auch per Knopf), Auswahl von Tonspur und Untertitel, externe Untertiteldateien. Alles Direct Stream.
- Start auch über die Abspielen-Knöpfe der Kacheln. Auf Handys/Tablets zeigt die App die normale statt der TV-Ansicht.

## 01.12.2026 – Butchies Media Center 3.39.0: Hardware-Player in der TV-App (4.1.0)
- TV-App 4.1.0: eigener Player (AndroidX Media3), nutzt die Decoder bzw. den Videochip des Geräts. In der TV-App Standard (Einstellungen → Wiedergabe → Alternativer Player), Start über die Film-/Folgenseite.
- Position wird nach dem Beenden gespeichert. Tonformate wie DTS/TrueHD gehen nur, wenn Gerät oder AV-Receiver sie können. Externe Untertiteldateien werden noch nicht übergeben.

## 01.12.2026 – Butchies Media Center 3.38.1: h265web.js decodiert wirklich selbst
- h265web.js benutzt jetzt den mitgelieferten WASM-Decoder (`core: 'wasm_hevc'`). Vorher wurde der Film an den Videoplayer des Geräts weitergereicht.
- MKV/WebM: klare Fehlermeldung statt schwarzem Bild (im Test nicht abspielbar).

## 01.12.2026 – Butchies Media Center 3.38.0: h265web.js im Server-Player
- h265web.js einschließlich WASM-Decoder ist im WD-Serverpaket enthalten. In Einstellungen → Wiedergabe → Alternativer Player wählbar; Film und Originalstream laufen innerhalb der vorhandenen Player-Seite.
- AAC-Ton wird unterstützt; DTS, AC3, E-AC3 und TrueHD sind für diesen Decoder nicht bestätigt. Echo Show 10 muss mit einer betroffenen Datei geprüft werden.
- Paketbau verarbeitet den lokalen jfweb-Symlink aus dem Git-Checkout und ergänzt die Weboberfläche aus dem Web-Release.

## 30.11.2026 – Butchies Media Center 3.37.0: Trailer-Knopf
- **Neu: Trailer-Knopf** auf Film- und Serienseiten (neben „Play“). Der Trailer-Link kommt von **TMDb** (YouTube; bevorzugt deutscher, sonst englischer Trailer) oder aus einem `<trailer>`-Eintrag in der `.nfo`-Datei. Abgespielt wird im eingebauten YouTube-Player der Oberfläche.
- Bereits geladene Filme/Serien bekommen den Trailer-Link **automatisch nachgeholt** (im Hintergrund, wenn TMDb eingeschaltet ist).
- Einschränkung: Nur YouTube-Trailer; ohne TMDb-Zugang oder ohne `<trailer>` in der NFO bleibt der Knopf weg. Lokale Trailer-Dateien werden noch nicht erkannt.

## 30.11.2026 – Butchies Media Center 3.36.0: Serienseite wie bei Emby
- **Serienseite (Desktop/TV)** neu angeordnet wie bei Emby: Cover groß oben links, rechts untereinander Titel, Infozeile (Jahr, FSK, Bewertung, **Sender, Anzahl Staffeln, Genres**), Knöpfe linksbündig, Slogan fett, Beschreibung – darunter Staffel-Auswahl und Folgen-Reihe. Die Tabelle „Studio/Genres“ entfällt bei Serien (steht jetzt in der Infozeile).
- **Der durchsichtige Balken** hinter Titel und Knöpfen ist auf allen Detailseiten entfernt.
- Gemessen mit Testserie (Desktop 1600 px und Handy 390 px): Titel, Knöpfe und Text überlappen nicht.

## 30.11.2026 – Butchies Media Center 3.35.0: Anzeigegröße nur für Cover, eigene Schriftgröße
- **Anzeigegröße (Cover)** ändert jetzt **nur** die Größe der Cover von Filmen/Serien in Bibliothek und Startseite (Raster und Regalreihen). Schrift, Menüs, Kopfleiste und die **Detailseite** (großes Cover, Besetzung usw.), Player und Dashboard bleiben unverändert.
- **Neu: Schriftgröße** direkt darunter (Einstellungen → Anzeige): Automatisch / Klein / Normal / Groß / Sehr groß / Riesig, getrennt von den Covern – Jellyfin hat keine eigene Einstellung dafür. Pro Gerät gespeichert (`bmcFontSize`).
- Gemessen (Desktop): Cover „Riesig“ → Bibliothek 199 → 399 px, Detailseite 320 px unverändert, Schrift 14,88 px unverändert; Schrift „Groß“ → 17,1 px, Cover unverändert.

## 30.11.2026 – Butchies Media Center 3.34.0: Butchies-Einstellungen, Knöpfe wieder original, Benutzerknopf rechts
- **Neu: Einstellungen → Startseite → „Butchies“** (pro Gerät, wirkt nach Neuladen): Kopfbild an/aus, Anzahl (5/10/15/20), Inhalt (kürzlich veröffentlichte Filme oder zuletzt hinzugefügte Filme und Serien); Start-Animation an/aus, auch beim Öffnen/Aktualisieren, Ton an/aus. Gespeichert in `localStorage 'bmc-opts'` (`bmc-options.js`); das Kopfbild liest die Werte beim Laden (`patch_spotlight`).
- **Knöpfe wieder wie im Original** (transparent, Abyss) – die lesbaren blauen Knöpfe gelten **nur noch auf der Profilseite**.
- **Benutzerknopf** (Profilbild) oben sitzt ganz rechts am Rand (8 px), Desktop und Handy.

## 30.11.2026 – Butchies Media Center 3.33.0: Start-Animation auch beim Aktualisieren
- Wer angemeldet ist und die Seite **öffnet oder aktualisiert (F5)**, sieht sofort die komplette Start-Animation (Logo, „Willkommen im“, Titel, Zeile) – vorher kam sie nur einmal pro Sitzung und die Startseite blitzte kurz davor auf. Ton nur, wenn der Browser ihn erlaubt (nach einem Klick auf der Seite).
- Ungültige/abgelaufene Anmeldung: nach der Animation erscheint die Anmeldeseite. Nicht angemeldet: keine Start-Animation, nur die Anmeldeseite. Dashboard-Seiten ohne Animation wie bisher; abschaltbar im Plugin „Start-Animation“.

## 30.11.2026 – Butchies Media Center 3.32.0: Fließender Übergang Anmeldung → Start-Animation
- Nach dem Anmelden gleitet das Logo samt Schriftzug **ohne Unterbrechung** an genau die Stelle der Start-Animation, das Anmeldefenster blendet dabei nach links aus. Dann kommen „Willkommen im“ und „Filme. Serien. Musik. …“ einfach dazu; der Ton startet mit der Start-Animation.
- Technik: `BmcSplash.prepare()` (Start-Animation vorbereiten und übernehmen), Verschieben/Skalieren per Transform in `bmc-login.js`, `bmc-adopt`-Regeln in `bmc-splash.css`. Ist die Start-Animation ausgeschaltet, blendet die Anmeldeseite einfach aus.

## 30.11.2026 – Butchies Media Center 3.31.0: Profilbild speichern, Profilkopf aufgeräumt
- **Profilbild:** „Bild hinzufügen“ speichert jetzt wirklich (PNG, JPG, GIF, WebP, höchstens 5 MB) und zeigt es auf der Profilseite und oben rechts. „Bild löschen“ geht auch. Gespeichert unter `<Daten>/avatars/`; eigenes Bild, Administrator auch fremde.
- **Profilkopf:** kein Glas-Kasten mehr; rundes Bild mit blauem Ring, Name groß und mittig, Knöpfe darunter (Desktop und Handy).
- Technik: `jf_api.py` (`avatar_*`, `GET /Users/{id}/Images/Primary`, `PrimaryImageTag` im Benutzer), `jf_admin.py` (POST/DELETE), `bmc-brand.css`.

## 30.11.2026 – Butchies Media Center 3.30.0: Neue Anmeldeseite, Registrieren mit Freigabe
- **Anmeldeseite neu:** links Anmeldung, rechts das leicht pulsierende Logo mit Schriftzug „Butchies Media Center“. Handy Hochformat: Logo oben, Anmeldung darunter; Querformat kompakt. Die Anmeldung selbst macht weiter Jellyfin (das Original-Formular wird dahinter ausgefüllt).
- **Angemeldet bleiben** (Häkchen, Standard an): an = 30 Tage, aus = 12 Stunden.
- **Nach der Anmeldung:** Anmeldefenster blendet langsam nach links aus, Logo wandert in die Mitte, danach läuft die bekannte Start-Animation (mit Ton) – nur einmal, nicht doppelt.
- **Registrieren** (Fenster poppt mittig auf): nur Benutzername + Passwort, keine E-Mail. Das Konto wartet auf **Freigabe durch einen Administrator** (max. 20 wartende, 5 Anfragen pro Stunde je Gerät/IP). Wer sich vor der Freigabe anmeldet, sieht „Dein Konto wartet noch auf die Freigabe“.
- **Freigeben:** Profil → Konto → „Wartende Konten“ (nur für Administratoren): Freigeben / Ablehnen.
- Technik: `auth.py` (Tabelle `pending`, `register/approve/reject`), `jf_api.py` (`/bmc/register`, Header `X-Bmc-Remember`), `jf_admin.py` (`/bmc/pending…`), `bmcweb/bmc-login.js/.css`.

## 30.11.2026 – Butchies Media Center 3.29.0: Konto (Anzeigename ≠ Login-Name), lesbare Knöpfe
- **Konto auf der Profilseite:** neuer Bereich „Konto“ mit **Anzeigename** (frei, Leerzeichen/Umlaute erlaubt, ändert den Login nicht) und **Login-Name** (zur Bestätigung mit aktuellem Passwort). Passwort ändern wie bisher darunter. Jedes Feld hat einen eigenen Speichern-Knopf.
- **Technik:** neue Spalte `display` in `users` (wird beim Start automatisch ergänzt), Route `/bmc/account` in `jf_admin.py`, `user_dto` liefert den Anzeigenamen; Oberfläche `bmcweb/bmc-account.js`.
- **Knöpfe lesbar:** dunkelblau mit weißer Schrift und hellem Rand (Kontrast ≥ 7:1 gemessen), Hover-Zustand, deaktiviert klar erkennbar.
- Bild `bmcweb/brand/avatar-butchies-groove.png` (512 px) liegt im Projekt, ist aber **nicht** Standard-Profilbild.

## 30.11.2026 – Butchies Media Center 3.28.0: Kopfbild = 10 neueste Filme, alles deutsch, Hover-Knöpfe, nie Cover als Hintergrund
- **Kopfbild oben (Abyss-Spotlight):** zeigt nur noch die **10 zuletzt veröffentlichten Filme** (nach Erscheinungsdatum, nichts aus der Zukunft), statt Weiterschauen/Als Nächstes/Neu hinzugefügt. Die Abyss-Datei selbst bleibt unverändert; `jf_api.py` passt sie beim Ausliefern an (`patch_spotlight`) – bei einer anderen Abyss-Version greift nichts Falsches.
- **Deutsch im Kopfbild:** „Abspielen“, „Fortsetzen“, „Details anzeigen“, Laufzeit „2 Std. 52 Min.“; die englische Abyss-Update-Meldung entfällt.
- **Neue Liste „Kürzlich veröffentlichte Filme“ (und Episoden, Kollektionen …):** gleicher Aufbau wie die Originalreihen – beim Darüberfahren erscheinen Abspielen, Als gesehen markieren, Favorit und Mehr (⋮); dazu Pfeile rechts, Gesehen-Haken/Zähler, Fortschrittsbalken. Fehlerursache gefunden: Jellyfin aktiviert seine Knöpfe nur, wenn die erste Änderung im Block die Karten sind – jetzt zusätzlich ausdrücklich aktiviert.
- **Erscheinungsdatum:** Sortierung nach „Erscheinungsdatum“ nutzt jetzt das volle Datum (nicht nur das Jahr); neuer Filter `MaxPremiereDate`.
- **Hintergrundbilder überall nur echte:** Ohne eigenes Hintergrundbild wird nichts angezeigt – nicht mehr das Cover und bei Folgen nicht mehr das Cover der Serie als Ersatz (`BackdropImageTags`, `ParentBackdropImageTags`, Bildabruf `/Images/Backdrop`). Das Cover selbst bleibt unverändert. Im Kopfbild erscheinen nur Filme mit echtem Hintergrundbild.
- Getestet im echten jellyfin-web 12.4 (Browser auf Deutsch): 10 Punkte im Kopfbild, deutsche Texte, Film ohne Hintergrund → kein Hintergrund-Eintrag/404, Cover weiter 200; Favorit, Gesehen und Abspielen in der neuen Liste lösen die richtigen Aufrufe aus.

## 30.11.2026 – Butchies Media Center 3.27.0: Anzeigegröße (Cover wachsen mit) und Handy hoch/quer automatisch
- **Neu: Einstellungen → Anzeige → „Anzeigegröße“** mit Automatisch (Standard) / Klein / Normal / Groß / Sehr groß / Riesig. Schrift, Leisten und **Cover** ändern sich gemeinsam: In Rastern (Filme, Serien …) ändert sich die Zahl pro Zeile (z. B. 6 → 4 → 3, keine halben Karten), in den Regalreihen der Startseite die Kartenbreite. Gespeichert wird pro Gerät/Browser. Neues Skript `bmcweb/bmc-uisize.js`; es liest die Kartenbreiten aus den geladenen Jellyfin-Stylesheets, funktioniert also auch nach einem Update der Weboberfläche.
- **Automatisch** erkennt das Gerät und dreht mit: Handy hochkant wie bisher (3 Cover pro Zeile), **Handy quer** kleinere Cover (6 pro Zeile) und etwas kleinere Schrift, sehr große Bildschirme (≥ 2500 px) etwas größer. Beim Drehen passt sich alles sofort an.
- **Handy quer, Startseite (Abyss-Kopfbild):** Der „Play“-Knopf rutschte unten aus dem Bild (Kopfbild war 100vh hoch, beginnt aber unter der Kopfleiste). Jetzt endet es genau am unteren Rand.
- **Start-Animation** (`bmc-splash.css`): im Querformat passen Logo, Titel und Text jetzt ohne Abschneiden in die Höhe; auf schmalen Handys umbricht der Text sauber.
- Getestet im echten jellyfin-web 12.4: Desktop 1280×720 (alle 6 Stufen, Neuladen behält die Wahl), Handy hochkant 360×740 und quer 740×360 (Raster, Startseite, Einstellungen, Start-Animation), Drehen im laufenden Betrieb.
- Hinweis: A–Z-Leiste bleibt bei jeder Größe in Normalgröße, damit sie auf den Bildschirm passt.

## 30.11.2026 – Butchies Media Center 3.26.11: Serienseite wie bei Emby
- Auf der Serienseite gibt es oben links eine Staffel-Auswahl („Staffel 1 ▾“) und darunter alle Folgen als Reihe: Folgenbild (mit blauem Haken für gesehen bzw. Fortschrittsbalken), „S1:E1 - Titel“, Datum und Dauer, Kurzbeschreibung. Klick öffnet die Folge. Vorgewählt wird die Staffel mit der ersten ungesehenen Folge, die Reihe springt zu dieser Folge. Neues Skript `bmc-series.js`.

## 30.11.2026 – Butchies Media Center 3.26.10: Serienfolgen zeigen nie mehr das Plakat
- Folgen ohne eigenes Bild (z. B. „Als Nächstes“, „Mehr von Staffel 1“) bekommen jetzt das Hintergrundbild der Serie (Querformat). Das hochformatige Serien-Plakat wird nicht mehr zurechtgeschnitten angezeigt. Folgenbilder von TMDb bzw. eigene Folgenbilder haben weiterhin Vorrang.

## 30.11.2026 – Butchies Media Center 3.26.9: Startseite sicher unverändert
- Alle Kopfzeilen-Änderungen (drei Symbole, ausgeblendete Leisten) gelten jetzt nur, solange die Filmseite wirklich sichtbar ist (`#itemDetailPage`), nicht mehr allein nach der Adresse. Startseite, Listen und Suche behalten die Original-Kopfzeile.

## 30.11.2026 – Butchies Media Center 3.26.8: Profil-Menü geht direkt unter dem ☰ auf
- Das Profil-Menü (Profil, Einstellungen, Dashboard, Abmelden) öffnet sich jetzt direkt unter dem ☰ oben links statt irgendwo anders auf der Seite (das unsichtbare Profil-Symbol sitzt dafür genau unter dem ☰).

## 30.11.2026 – Butchies Media Center 3.26.7: Filmseite nur mit den drei Symbolen oben links
- Auf der **Filmseite** (Film, Serie, Folge) gibt es oben nur noch **‹ Zurück · ⌂ Startseite · ☰ Menü** – keine weiteren Leisten (Navigation, Suche, Cast, Profil). Startseite, Listen und Suche behalten die normale Kopfzeile. Das ☰ öffnet das Profil-Menü (Profil, Einstellungen, Dashboard, Abmelden).
- Getestet im echten jellyfin-web: Filmseite zeigt nur die Symbole, Menü/Startseite/Zurück funktionieren, Startseite unverändert.

## 30.11.2026 – Butchies Media Center 3.26.6: Drei schlichte Symbole oben links wie bei Emby (Zurück, Startseite, Menü)
- Auf allen Unterseiten oben links: **‹ Zurück**, **⌂ Startseite**, **☰ Menü** (öffnet das Profil-Menü: Profil, Einstellungen, Dashboard, Abmelden …). Schlichte weiße Symbole ohne Hintergrund. Auf der Startseite bleibt das normale Profil-Symbol (`bmcweb/bmc-backarrow.js`).
- Getestet im echten jellyfin-web: Zurück, Startseite und Menü funktionieren, Menü zeigt Einstellungen/Abmelden.

## 30.11.2026 – Butchies Media Center 3.26.5: Zurück-Symbol schlicht wie bei Emby
- Der Zurück-Pfeil oben links ist jetzt ein kleines, schlichtes „‹“ ohne runden Hintergrund (`bmcweb/bmc-backarrow.js`). Profil-Symbol bleibt auf der Startseite.

## 30.11.2026 – Butchies Media Center 3.26.4: Zurück-Pfeil, Profil nur auf der Startseite, kein Schrift-Aufblitzen im Player
- **Neu:** Auf allen Unterseiten (Filmseite, Listen, Suche …) steht oben links ein **Zurück-Pfeil** (wie bei Emby). Das Profil-Symbol ist dort ausgeblendet und nur noch auf der **Startseite** sichtbar (`bmcweb/bmc-backarrow.js`). Einstellungen/Abmelden also über die Startseite.
- **Player:** Beim Filmstart wird die Titel-Schrift nicht mehr kurz vor dem Logo gezeigt. Erst Bild; gibt es ein Logo, erscheint nur das Logo, sonst nach etwa einer Sekunde die Schrift (spätestens nach 6 s). Die Verstecken-Regel hängt jetzt am `<body>` statt am Titel-Element, weil Jellyfin dessen Klassen immer wieder überschreibt.
- Getestet im echten jellyfin-web mit echter Wiedergabe (Film mit Logo: nie Schrift; Film ohne Logo: Schrift nach ~1 s) und Zurück-Pfeil (Klick geht zurück, Profil auf Unterseiten weg).

## 30.11.2026 – Butchies Media Center 3.26.3: Film-Logo wirklich oben im Player (statt Titel-Schrift)
- **Fehler gefunden:** Jellyfin 12.4 zeigt den Titel im Player in einer neuen React-Kopfzeile (`.videoOsd-appBar`, ein `<p>`); mein Skript hat bisher das alte, unsichtbare `.pageTitle` geändert – im Code sah es richtig aus, auf dem Bildschirm nicht. Jetzt wird der sichtbare Titel ausgeblendet und das Logo (aus TMDb oder der eigenen `…-logo.png`) davor eingesetzt (`bmcweb/bmc-logo-title.js`).
- Getestet im echten jellyfin-web 12.4 mit echter Wiedergabe und sichtbarem Test-Logo: Logo steht oben neben dem Zurück-Pfeil, Titel-Schrift ist weg. Ohne Logo bleibt die Schrift.
- Logos holt die App automatisch von TMDb (Sprache der Einstellung). Fehlt eins, kannst du es auf der Filmseite über „Bilder bearbeiten“ → Logo → Suche → Herunterladen holen.

## 30.11.2026 – Butchies Media Center 3.26.2: Bau-Skript repariert
- 3.26.1 hatte im Bau-Skript versehentlich den FFmpeg-Teil überschrieben. Jetzt nur noch der Decoder-Kern wird über die feste Adresse geladen; der Rest wie vorher. Inhalt sonst wie 3.26.0.

## 30.11.2026 – Butchies Media Center 3.26.1: Bau-Skript holt den Decoder-Kern über feste Adresse (kein 403 mehr)
- Inhalt wie 3.26.0 (Butchies-Player wählbar); nur `build.sh` geändert.

## 30.11.2026 – Butchies Media Center 3.26.0: Butchies-Player (im Browser entschlüsselt) wählbar
- **Neu:** Einstellungen → Wiedergabe → „Alternativer Player“ → **„Butchies-Player – entschlüsselt im Browser (x265/HEVC, DTS, AC3, TrueHD)“**. Dann übernimmt der Butchies-Player das Abspielen auf der Filmseite (Knopf „Abspielen/Fortsetzen“ und „Mit Butchies-Player öffnen“). Auf „Standard“ stellen = wieder der Original-Web-Player. Gilt je Gerät.
- Das ist der alte Butchies-Player (bis 3.12, `bmcweb/player/`) mit dem FFmpeg-WebAssembly-Kern (Release `webplayer-core-20261118-2040` aus Butchies/jellyfin; wird beim Bau der .bin automatisch geladen, `build.sh`). Das NAS schickt nur die Originaldatei (Direkt-Stream, `static=true`), **nichts wird umgewandelt**; Bild und Ton werden auf dem PC/Handy entschlüsselt.
- Getestet im echten Chrome mit eigener Testdatei (MKV, x265 **10 Bit**, AC3): läuft bis zum letzten Bild, Seite ist „cross-origin isolated“ (Mehrkern-Kern aktiv).
- Grenzen: 4K-x265 und sehr hohe Bitraten können auf schwachen PCs/Handys ruckeln (Software-Entschlüsselung). Laufzeit-Test mit echten Filmen und Ton auf deinem Gerät steht noch aus.
- Zusätzlich (3.25.x): Playlist-Datei (.m3u) für VLC & Co., Android-/iPhone-Übergabe, Direkt-Link kopieren.

## 30.11.2026 – Butchies Media Center 3.25.1: „Abspielen“ übergibt an den gewählten Zusatz-Player
- Ist unter Einstellungen → Wiedergabe → „Alternativer Player“ etwas anderes als „Standard“ gewählt, übernimmt der normale **Abspielen/Fortsetzen**-Knopf der Filmseite die Wiedergabe über den Zusatz-Player (Direkt-Stream, nichts wird umgewandelt). Auf „Standard“ stellen = wieder Original-Web-Player.
- Getestet: Abspielen löst die .m3u aus und startet keinen Browser-Player; bei „Standard“ startet der Browser-Player wie vorher. Gilt für die Filmseite (nicht für die Mini-Play-Knöpfe auf den Bildern in Listen).
- Ein im Browser selbst entschlüsselnder Player für x265/DTS/AC3 ist **nicht** enthalten (bräuchte eine Fremdbibliothek).

## 30.11.2026 – Butchies Media Center 3.25.0: Wählbarer Zusatz-Player (nur Direkt-Stream)
- **Neu:** Einstellungen → Wiedergabe → **„Alternativer Player (dieses Gerät)“**: Eingebauter Web-Player (Standard) · Playlist-Datei (.m3u) für VLC/PotPlayer/mpv/Kodi am PC · Android: VLC · Android: MX Player · iPhone/iPad: VLC · nur Direkt-Link kopieren. Die Wahl gilt je Gerät (Browser-Speicher).
- Ist ein anderer Player gewählt, erscheint auf der Filmseite neben „Abspielen“ der Knopf **„Mit … öffnen“**. Er übergibt die **Original-Datei unverändert** (`/Videos/<id>/stream?static=true`, mit allen Ton- und Untertitelspuren) – das NAS rechnet nichts um. Bei Versionen (doppelte Filme) wird die gewählte Version übergeben; „Weiterschauen“-Position geht bei der .m3u mit (VLC).
- Damit laufen auch x265/DTS/AC3, die Firefox nicht kann, sobald VLC & Co. installiert sind. Eigener Code: `bmcweb/bmc-extplayer.js`.
- Getestet im echten jellyfin-web: Auswahl erscheint und bleibt gespeichert, Knopf erscheint nur bei gewähltem Zusatz-Player, .m3u wird geladen und der darin stehende Link liefert die Datei (HTTP 206, `video/mp4`). Nicht getestet (kein Gerät hier): die Handy-Übergaben an VLC/MX Player.
- Hinweis: Der Link in der .m3u enthält deine Anmeldung (api_key) – die Datei nicht weitergeben.

## 30.11.2026 – Butchies Media Center 3.24.0: Doppelte Filme zusammenfassen (Versionen)
- **Neu:** Liegt derselbe Film mehrmals vor (gleiche TMDb-Nummer, sonst gleicher Titel + Jahr), erscheint er in Listen, Suche, Zählern, „Ähnliches“ nur **einmal**. Auf der Filmseite gibt es oben die **Version-Auswahl** (z. B. „1080p · H.264 · 2,9 GB · Dateiname“); gespielt wird die gewählte Datei (Film und Untertitel). Haupteintrag = höchste Auflösung/größte Datei. „Weiterschauen“ zeigt den Haupteintrag, auch wenn die zweite Datei geschaut wurde.
- **Schalter** „Doppelte Filme zusammenfassen“ (Dashboard → Plugins → Doppelte-Filme, Standard **an**); wirkt sofort. Die Dateien selbst werden nie verändert oder gelöscht.
- Umsetzung: `_merge_versions()` im Katalog (`jf_api.py`), `dup_of`/`alts` je Film, `pick_version()` für Stream/Untertitel/PlaybackInfo.
- Getestet im echten jellyfin-web mit zwei echten Mini-Videos desselben Films (180p und 90p): Liste zeigt 1 statt 2, Version-Auswahl mit 2 Einträgen, zweite Version spielt tatsächlich die zweite Datei (160×90, 10 s), Schalter aus → 2 Einträge, an → 1.
- Nur **Filme** (nicht Serienfolgen). Zwei verschiedene Filme mit gleichem Titel und gleichem Jahr ohne TMDb-Nummer würden zusammengefasst – dafür den Schalter ausmachen oder TMDb-Nummer korrigieren.

## 30.11.2026 – Butchies Media Center 3.23.10: Neue Startseiten-Bereiche mit Pfeilen statt Rollbalken
- Die neuen Bereiche (Kürzlich veröffentlichte Filme/Episoden, Kollektionen, Wiedergabelisten, Läuft gerade) nutzen jetzt **denselben Aufbau wie „Weiterschauen“**: Pfeile zum Weiterblättern oben rechts, **kein Rollbalken** mehr unten (`bmcweb/bmc-homesections.js`).
- Getestet im echten jellyfin-web: der Bereich bekommt die Jellyfin-Pfeil-Schaltflächen (`emby-scrollbuttons`), Karten wie bei den anderen Reihen. Die Pfeile erscheinen nur, wenn mehr Filme da sind als auf den Bildschirm passen.

## 30.11.2026 – Butchies Media Center 3.23.9: Mehr Startseiten-Bereiche wie bei Emby
- Neu in **Einstellungen → Startseite** (Auswahllisten der Startseitenbereiche 1–10): **Kürzlich veröffentlichte Filme**, **Kürzlich veröffentlichte Episoden** (nach Erscheinungsjahr), **Kollektionen**, **Wiedergabelisten**, **Läuft gerade** (was gerade abgespielt wird). Sie erscheinen auf der Startseite an der gewählten Stelle; **leere Bereiche bleiben unsichtbar**. Neue Datei `bmcweb/bmc-homesections.js` (nutzt die vorhandene Speicherung der Startseiten-Auswahl, kein Server-Umbau).
- **Noch nicht** dabei (aus Emby): „eine Sammlung“, „eine Wiedergabeliste“, „dynamische Medien“ (brauchen eine zusätzliche Auswahl), „Neueste Medien“ entspricht dem vorhandenen „Kürzlich hinzugefügte Medien“.
- Getestet im echten jellyfin-web: Optionen erscheinen, Auswahl wird gespeichert und beim erneuten Öffnen angezeigt, „Kürzlich veröffentlichte Filme“ erscheint mit 7 Testfilmen auf der Startseite. Kollektionen/Wiedergabelisten/Episoden/„Läuft gerade“ nur mit leeren Testdaten geprüft (bleiben dann unsichtbar).

## 30.11.2026 – Butchies Media Center 3.23.8: Logo im Player robuster
- Das Logo statt der Titel-Schrift im Player gibt bei einem einmaligen Fehler nicht mehr dauerhaft auf (bis zu 5 Versuche im Abstand von 4 s) und erkennt den Film zusätzlich **über den Titel**, falls die Film-Adresse im Player nicht lesbar ist (`bmcweb/bmc-logo-title.js`). Auch `Items/<id>`-Adressen werden erkannt.
- Getestet mit **echter Wiedergabe** (Mini-Film mit Logo-Datei, Chrome, jellyfin-web 12.4): Logo erscheint oben im Player – sowohl über die Film-Adresse als auch über den Titel-Weg. Warum es auf dem NAS-Browser des Nutzers nicht erschien, ließ sich nicht nachstellen.

## 30.11.2026 – Butchies Media Center 3.23.7: Links in „Über“ weiß
- Die Links (IMDb, TheMovieDb) im Abschnitt „Über“ sind jetzt **weiß** (unterstrichen) statt blau/violett (`bmcweb/bmc-fileinfo.js`).

## 30.11.2026 – Butchies Media Center 3.23.6: Besetzung/Ähnliches linksbündig
- Auf der Film-Seite (Desktop/TV) laufen **Besetzung & Mitwirkende, Ähnliches usw. unter dem Cover jetzt ganz nach links** (wie bei Emby) statt eingerückt zu bleiben, obwohl das Cover schon weggescrollt ist. Der obere Teil ist mindestens so hoch wie das Cover (Berechnung aus der Cover-Breite, `--bmcW`), damit nichts das Cover überdeckt. `bmcweb/bmc-abyss-fix.css`; Handy unverändert.
- Getestet im echten jellyfin-web mit Abyss (1920×1040, 1366×768): unterer Teil beginnt unterhalb des Covers, linker Abstand 3,3 %.

## 30.11.2026 – Butchies Media Center 3.23.5: Film-Seite wie bei Emby (Cover oben links)
- Korrektur zu 3.23.4: Das Cover saß zu tief. Jetzt beginnt es **oben links auf Höhe des Logos**, Logo, Titel, Infos und Knöpfe stehen direkt rechts daneben, die leere Fläche über dem Titel ist kleiner (Backdrop 20vh → 9vh), und das Cover **scrollt mit dem Text weg**. Nur Desktop/TV (`bmcweb/bmc-abyss-fix.css`); Handy unverändert, Abyss selbst unverändert.
- Getestet im echten jellyfin-web mit Abyss (Beispiel-Cover/-Logo, 1920×1040 und 1280×720): Cover-Oberkante auf Höhe der Logo-Oberkante, scrollt mit.

## 30.11.2026 – Butchies Media Center 3.23.4: Cover scrollt mit
- Auf der Film-/Serienseite (Desktop/TV) scrollt das Cover jetzt **wie bei Emby mit dem Text nach oben weg**, statt (Abyss-Voreinstellung `position: fixed`) an einer Stelle zu bleiben. Ergänzung in `bmcweb/bmc-abyss-fix.css`, Abyss selbst bleibt unverändert. Getestet im echten jellyfin-web: vorher `fixed` (blieb bei 135 px), jetzt `absolute` (scrollt mit).

## 30.11.2026 – Butchies Media Center 3.23.3: Abschnitt „Über“ mit Datei-Infos auf der Filmseite
- **Neu wie bei Emby:** Unten auf der Film-/Folgenseite steht der Abschnitt **„Über“**: Datum der letzten Wiedergabe, Genres, Studios, Links (IMDb, TheMovieDb), Medieninformationen (Pfad, Format, Größe, Hinzugefügt) und je eine **Karte pro Video-, Ton- und Untertitelspur** (Codec, Profil, Level, Auflösung, Bildrate, Bitrate, Bittiefe, Kanäle, Abtastrate, Standard/Erzwungen …). Neue Datei `bmcweb/bmc-fileinfo.js` (liest die schon vorhandenen Daten des Servers, kein Server-Umbau).
- Getestet im echten jellyfin-web (Chrome) mit Testfilm; die Karten zeigen nur, was ffprobe in der Datei gefunden hat (Testdateien ohne echten Inhalt haben wenig Angaben).

## 30.11.2026 – Butchies Media Center 3.23.2: Film-Logo im Player, Dateirechte für neue Bilder
- **Logo statt Titel im Player:** Oben im Player steht jetzt – wie bei Emby – das **Logo des Films** (bzw. der Serie) statt der Schrift. Gibt es kein Logo, bleibt die Schrift. Neue Datei `bmcweb/bmc-logo-title.js` (in `theme_head()` eingebunden).
- **Dateirechte:** Bilder, die die App neben die Filme speichert, bekommen Schreibrechte für alle (`chmod 666`), damit sie sich über Windows (Netzwerk) löschen/ändern lassen. Bereits vorhandene Dateien anderer Programme ändert das nicht (dafür `chmod -R a+rwX` im PuTTY).
- Getestet im echten jellyfin-web (Chrome) mit nachgebautem Player-Zustand; echte Wiedergabe nicht getestet.

## 30.11.2026 – Butchies Media Center 3.23.1: Dashboard-Absicherung („r.map is not a function“)
- Die Liste der Plugin-Seiten (`/web/ConfigurationPages`), die das Dashboard beim Öffnen abfragt, wird jetzt **ganz am Anfang** beantwortet und ist **immer eine Liste** – auch bei Fehlern oder ohne Anmeldung (dann leer). Vorher konnte hier unter ungünstigen Umständen ein Fehlerobjekt oder eine Seite ankommen, woran das Dashboard mit „Unexpected Application Error! r.map is not a function“ abbrach. Die genaue Ursache auf dem NAS ließ sich nicht nachstellen; die Absicherung schließt diesen Weg aus.

## 30.11.2026 – Butchies Media Center 3.23.0: Metadaten-Seite aufgeräumt, weitere (deutsche) Datenquellen
- **Aufgeräumt:** Die Seite „TMDb-Metadaten“ zeigt oben nur noch Kacheln (Erkannt, Nicht gefunden, **Es fehlt etwas**, Fehler, Noch nicht geprüft, Nur eigene Daten). Kacheln mit Pfeil klappen erst **mit einem Klick** die Liste der Filme auf; bei jedem Film steht, was fehlt (Poster, Hintergrund, Beschreibung, Logo), dazu ein Suchfeld für den Titel. Die geöffnete Liste bleibt beim Aktualisieren offen (`overview()` in `jf_meta.py`: `Gaps`, `Lacks`).
- **Mehr Datenquellen, wenn TMDb nichts findet** (Schalter „Weitere Quellen nutzen …“, Standard an, kein Schlüssel nötig): neue Datei `jf_sources.py` – **Deutsche Wikipedia** (Titel, Beschreibung, Bild) und **Wikidata** (IMDb-/TMDb-Nummer). Kennt Wikidata eine TMDb- oder IMDb-Nummer, holt TMDb damit die vollständigen deutschen Daten; sonst werden Titel, Beschreibung und Bild aus der Wikipedia genommen (Vermerk „Quelle“ in den Daten; die Übersicht zeigt „Davon aus Wikipedia/Wikidata“). Ein Wikipedia-Treffer wird nur angenommen, wenn Titel (ähnlich genug), „Film“/„Serie“ im Text und – bei Filmen – das Jahr passen. Wikipedia-Bilder werden **nicht** neben die Filme gespeichert (nicht immer ein Poster).
- **Klügere TMDb-Suche:** Dateinamen mit „ue/ae/oe“ statt Umlauten („30 ueber Nacht“, „praesentiert“, „Maenner“) und Namenszusätze wie „Theatrical/Extended/Uncut“ werden in weiteren Schreibweisen gesucht – nur mit passendem Jahr (±1) angenommen. Serien: Suche auch über IMDb-Nummer.
- **Einmaliger Neuversuch:** Alle bisher „Nicht gefunden“ werden nach diesem Update **einmal** erneut abgefragt (`RETRY_REV`), danach gilt wieder die Wartezeit von 7 Tagen.
- Getestet (nachgebaute TMDb-/Wikipedia-/Wikidata-Antworten, Testbibliothek; Seite im Chrome mit 232+40 Testeinträgen): Umlaut-Variante findet „30 ueber Nacht“, Wikidata→TMDb, nur Wikipedia, falscher Titel/falsches Jahr abgelehnt, Schalter aus, Netzfehler ohne Absturz, Neuversuch genau einmal, Klick auf/zu, Suchfeld, Schalter wird gesendet. **Nicht getestet:** echte Abfragen an die Wikipedia/Wikidata (von der Testumgebung aus nicht erreichbar) und die echte Jellyfin-Oberfläche – das NAS braucht dafür Internet.

## 30.11.2026 – Butchies Media Center 3.22.2: TMDb-Seite speichert wieder
- **Fehler behoben („Speichern fehlgeschlagen – bitte den Schlüssel prüfen“):** Die Seite zeigt den gespeicherten Schlüssel nur als Punkte plus die letzten 4 Zeichen. Blieb im Feld nur dieser Rest (z. B. „cc2e“) stehen, lehnte der Server ihn als zu kurzen Schlüssel ab – und man kam nicht mehr an die Schalter (z. B. „Bilder neben den Filmen speichern“). Jetzt gilt ein solcher Rest als „Schlüssel unverändert“ (`plugin_route` in `jf_api.py`); ein falscher Rest wird weiter abgelehnt.
- Die Fehlermeldung sagt jetzt, was zu tun ist (Seite neu laden oder den ganzen Schlüssel neu einfügen).
- Getestet (lokaler Server): echter Schlüssel, Maske, nur „cc2e“ (speichert, Schlüssel bleibt), falscher Rest „abcd“ (abgelehnt), neuer Schlüssel.

## 30.11.2026 – Butchies Media Center 3.22.1: Oberfläche lädt nicht mehr ewig
- **Fehler behoben (Seiten laden extrem langsam, Rückmeldung nach 3.22.0):** Der Katalog (alle Filme/Serien für die Oberfläche) lief nur 20 Sekunden im Zwischenspeicher, und wenn er abgelaufen war, baute **jede** gleichzeitige Anfrage ihn selbst neu. Eine Seite der Oberfläche schickt viele Anfragen auf einmal – auf dem NAS arbeiteten dann viele Aufbauten gleichzeitig und bremsten sich gegenseitig aus (`catalog()` in `jf_api.py`).
- Jetzt baut **nur eine** Anfrage den Katalog, die anderen warten kurz und nehmen das Ergebnis. Der Katalog wird nur noch bei echten Änderungen neu gebaut (Scan findet Neues, Metadaten, Bearbeiten, Probe, Cover/NFO geändert) und sonst höchstens alle 5 Minuten (`BMC_CATALOG_TTL`, Standard 300 s). Eine Änderung mitten im Aufbau wird nicht mehr als „aktuell“ festgehalten.
- Der Scan meldet jetzt auch ein von Hand neben den Film gelegtes Cover oder geänderte `.nfo` (`scan_dirty`), und das Speichern der Filmangaben (`/api/media/details`) macht den Katalog ungültig.
- Getestet (Testbibliothek mit 2000 Filmen, PC): 8 gleichzeitige Anfragen vorher 3,41 s, jetzt 0,20 s (so schnell wie eine einzelne). Zwischenspeicher wird genutzt, `invalidate()` baut neu, neues Cover wird vom schnellen Scan gemeldet, ohne Änderung keine Meldung. Auf dem echten NAS nicht gemessen.

## 30.11.2026 – Butchies Media Center 3.22.0: Ruhe auf dem NAS – nur noch Neues wird gescannt
- **Fehler behoben (NAS dauernd ausgelastet, lange Ladezeiten):** Seit „Bilder neben den Filmen speichern“ wurde alles doppelt eingelesen. Grund: Die App merkt sich pro Film den Änderungszeitpunkt des Filmordners; durch die neu abgelegten Bilder änderte sich der Ordner, und der nächste Lauf las **alle** Filme und Folgen nochmal ein und baute den Katalog neu auf. Dazu prüfte jeder Lauf (alle 10 Minuten) für jeden Film bis zu etwa 70 Bilddateien auf der Platte.
- **Bilder werden pro Film/Serie nur einmal abgelegt** (Merker in der Datenbank, Tabelle `jf_saved`); danach wird der Fingerabdruck der betroffenen Ordner nachgezogen, damit nichts erneut eingelesen wird (`_save_all_beside` in `jf_meta.py`).
- **Schneller Scan:** Der automatische Scan (alle 5 Minuten) schaut nur noch in Ordner, deren Änderungszeit sich verändert hat (neue, gelöschte oder umbenannte Dateien). Unveränderte Ordner werden übersprungen; Dateien, die gerade kopiert werden, bleiben im Blick, bis sie fertig sind. Ein vollständiger Scan läuft beim Start, bei „Bibliothek scannen“, nach Änderungen an Bibliotheken und alle 6 Stunden (`BMC_FULL_SCAN_SECONDS`) – dabei werden auch an Ort und Stelle geänderte `.nfo`-Dateien bemerkt.
- **Metadaten-Lauf ohne Dauer-Takt:** Er startet nur noch, wenn der Scan etwas Neues, Gelöschtes oder einen Scan von Hand meldet oder Einstellungen geändert werden (sonst alle 6 Stunden als Sicherheitsnetz, z. B. für Wiederholungen nach Netzfehlern). Das Protokoll meldet automatische Scans ohne Änderung nicht mehr.
- Hinweis: Poster, die schon neben den Filmen liegen, bekommen einmalig eine neue Bildadresse (Bilder laden im Browser/der App einmal neu). Danach ist Ruhe.
- Getestet (Testbibliothek, PC): alt = Metadaten-Lauf 2 liest alle 10 Einträge neu ein; neu = 0. Schneller Scan: nichts Neues → 0 Dateien gelesen, neuer Film → nur dieser, gelöschter Film wird entfernt, neue Folge wird gefunden, frisch kopierte Datei wird zurückgestellt und danach aufgenommen. Auf dem echten NAS (ARM) nicht gemessen.

## 29.11.2026 – Butchies Media Center 3.21.0: 4K frei (Direkt-Stream) + neue TV-App
- **4K-Sperre aufgehoben:** Videos bis 4K (3840×2160, Kino-4K 4096×2160) werden jetzt abgespielt – als reiner Direkt-Stream, das NAS gibt die Originaldatei weiter und rechnet nichts um (`blocked()` in `jf_api.py`, `MAX_W/MAX_H`). Gesperrt bleiben nur Videos über 4K oder mit unbekannter Auflösung. Ob ein Gerät HEVC/HDR/Kino-Ton kann, erkennt die App bzw. der Browser selbst; das Media Center meldet dafür Codec, Bit-Tiefe, HDR-Art und Tonformat (ffprobe).
- **Neue TV-App** „Butchies Media Center“ für Android TV / Fire TV (Fire OS): offizielle Jellyfin-App für Android TV **0.19.9** (vorher 0.19.4), nur Name, Paketname (`de.butchies.mediacenter.tv`), Signatur (gleicher Schlüssel → Update über die alte App) und Symbole/Banner/Logo/Platzhalter im Butchies-Look geändert. Gebaut vom Workflow „TV-App bauen“ (`tvapp/`), Release `tv-<Version>-…` mit `ButchiesMediaCenterTV.apk`.
- Getestet: 4K-HEVC-10-Bit-Testfilm wird gefunden, PlaybackInfo liefert die Quelle mit 3840×2160/HEVC/Main 10, Direkt-Stream liefert die ganze Datei. TV-App: Signatur = bisheriger Butchies-Schlüssel, Paketname/Name/Version geprüft; auf einem echten Fire TV ungetestet.

## 29.11.2026 – Butchies Media Center 3.20.1: Seiten bleiben nicht mehr beim Ladekreis hängen
- **Fehler behoben (Rückmeldung vom Handy):** Seiten der Jellyfin-12-Oberfläche blieben mit Ladekreis und leerer Leiste hängen. Ursachen: (1) Für unbekannte Einträge antwortete der Server bei `/Items/{id}/Ancestors` mit einer Fehlermeldung statt einer Liste → Absturz in der Kopfzeile („w.find is not a function“). (2) Genres und Studios gab es nicht als eigene Einträge → die Genre-Seite (z. B. „Drama“ auf der Film-Seite antippen) lud ewig.
- Jetzt: Listen-Anfragen liefern immer eine (ggf. leere) Liste; Genres/Studios sind als Einträge abrufbar (`tag_entities`), Filter `GenreIds`/`StudioIds` funktionieren. Unbekannte Einträge werden im Protokoll als „JF unbekannt“ notiert.
- Getestet: Genre-Seite „Drama“ am Handy und PC (alte Version: Ladekreis für immer, neue: Liste mit dem Film), unbekannte ID ohne Absturz.

## 29.11.2026 – Butchies Media Center 3.20.0: Butchies-Logo, Start-Animation, Bilder neben den Filmen, Metadaten-Übersicht
- **Butchies-Logo statt Jellyfin-Logo:** drei Leuchtringe mit Play-Knopf und Klangwellen (Ocean-Blau) in Kopfzeile, Dashboard, Anmeldeseite (großes Logo über dem Anmeldefeld), Browser-Tab (favicon), Handy-Startbildschirm (touchicon/manifest), Seitentitel „Butchies Media Center“. Dateien in `bmcweb/brand/`, Ersatz der Jellyfin-Bilder in `serve_web` (`brand_file`, `brand_index`, `brand_manifest`), `bmc-brand.css/.js`. Schrift Quicksand (OFL) liegt bei.
- **Start-Animation** (`bmc-splash.css/.js`) im Stil der anderen Butchies-Apps: schwarzer Hintergrund, drehende, pulsierende Ringe, „Willkommen im Butchies Media Center“; Ton selbst erzeugt (Web Audio): zweimal Herzschlag, Anschwellen, Kino-Schlag mit Lichtwellen. Nach dem Anmelden mit Ton, sonst einmal pro Sitzung ohne Ton (Browser erlauben Ton erst nach einem Klick). Ein/aus: Dashboard → Plugins → „Start-Animation“ (Standard an).
- **Bilder neben den Filmen speichern** (wie Emby, Dashboard → Plugins → TMDb-Metadaten, Standard aus): Poster, Hintergrund und Logo als „<Film>-poster.jpg“, „-fanart.jpg“, „-logo.png“ (Serien: „poster.jpg“ usw. im Serienordner). Nur neue Dateien, nie überschreiben (`open(..., 'xb')`), nichts, wenn schon ein eigenes Bild da ist (`save_beside` in `jf_meta.py`).
- **Metadaten-Übersicht** auf der TMDb-Seite: Erkannt / Nicht gefunden / Fehler / Noch nicht geprüft / Nur eigene Daten, Liste der nicht gefundenen Titel mit „Öffnen“ (→ Identifizieren), Anzahl gespeicherter Bilder (`overview()`).
- Getestet (PC + Handy, TMDb-Attrappe): Logo überall, Anmeldeseite, Start-Animation nach Anmelden mit Ton (AudioContext läuft), beim Neuladen nicht erneut, Schalter aus/an; Bilder neben den Filmen (vorhandene eigene Poster/Hintergründe blieben unberührt, nur fehlendes Logo ergänzt), Übersicht mit nicht gefundenem Film und „Öffnen“.

## 29.11.2026 – Butchies Media Center 3.19.0: Abyss-Voreinstellungen
- **Startseite** wie von Abyss empfohlen: Weiterschauen, Als Nächstes, Meine Medien, Zuletzt hinzugefügt (Rest „Keine“). Gilt für alle, die die Startseite noch nicht selbst eingestellt haben; eigene Auswahl unter Einstellungen → Startseite bleibt erhalten (`HOME_SECTIONS` in `jf_api.py`).
- **Hintergründe** (Einstellungen → Anzeige) sind voreingestellt an (`bmcweb/bmc-defaults.js`, wird im Browser gespeichert; nur gesetzt, wenn dort noch nichts eingestellt ist – wer sie ausschaltet, behält „aus“).
- Das offizielle Abyss-Installationsskript wird nicht gebraucht (und soll auf dem NAS nicht laufen: es zielt standardmäßig auf Port 8096 = Emby).

## 29.11.2026 – Butchies Media Center 3.18.0: Dashboard-Seitenleiste repariert, Links bei den IDs
- **Fehler behoben:** Wer per Klick aus der normalen Oberfläche ins Dashboard ging, hatte dort noch Abyss aktiv – die Seitenleiste wurde zum schwebenden Fenster und schloss sich nach der Auswahl nicht. Grund: die Jellyfin-Oberfläche wechselt Seiten per `history.pushState`, das wurde nicht bemerkt. `bmc-themes.js` fängt das jetzt ab (plus Prüfung alle 0,5 s). Getestet: Dashboard per Klick → Standard-Aussehen, schmale Ansicht → Seitenleiste schließt nach der Auswahl, zurück → Abyss wieder an.
- **Neu:** Unter den ID-Feldern (TheMovieDb, IMDb, TheTVDB) in „Identifizieren“ und „Metadaten bearbeiten“ steht ein Link (`bmcweb/bmc-links.js`): leeres Feld → Suche nach dem Namen auf der jeweiligen Seite, ausgefülltes Feld → direkt zur Seite des Films/der Serie. Öffnet in neuem Tab.

## 29.11.2026 – Butchies Media Center 3.17.0: Abyss als wählbares Design
- **Abyss ist jetzt ein Design in der Jellyfin-Auswahl** (Einstellungen → Anzeige → Design), neben Dark, Light, Apple TV, Blue Radiance, Purple Haze und WMC. Jeder Benutzer wählt selbst; Standard für neue Benutzer/Geräte ist Abyss.
- Technik: `bmcweb/bmc-themes.js` (eigener Code) erkennt die Auswahl, stellt bei Abyss das nötige Grunddesign „Dark“ ein und schaltet die Abyss-Dateien bzw. das Spotlight ein oder aus; `config.json` der Oberfläche bekommt den Eintrag „Abyss“ (Design-Liste `EXTRA_THEMES` in `jf_api.py`, weitere Designs lassen sich dort ergänzen). Abyss-Dateien selbst unverändert.
- Abyss sperrt normalerweise die Design-Auswahl; bei Butchies bleibt sie frei, damit man jederzeit wechseln kann (`bmc-abyss-fix.css`).
- Getestet (PC + Handy, Deutsch): Wechsel Abyss → Dark → Abyss → Blue Radiance, auch nach Neuladen; Dashboard bleibt im Standard-Aussehen.

## 29.11.2026 – Butchies Media Center 3.16.0: Film-Daten, Abgleich und Verwaltung zurück
- Unter der originalen Jellyfin-12.4-Oberfläche (mit Abyss) arbeitet wieder der vollständige Server-Teil von 3.12.0 – **ohne** das eigene Butchies-Aussehen, den eigenen Player oder eigene Seiten:
  - **Film-Daten:** Cover, Hintergrundbilder, Logos, Beschreibungen, Altersfreigaben, Bewertungen, Genres, Regie und Schauspieler. Eigene `.nfo`-Dateien und Bilder neben den Filmen haben immer Vorrang; aus dem Internet (themoviedb.org) nur mit eigenem kostenlosem TMDb-Schlüssel (Dashboard → Plugins → TMDb-Metadaten).
  - **Abgleich:** „Identifizieren“ (⋮ auf der Film-Seite) korrigiert falsche Treffer, „Metadaten aktualisieren“ gleicht neu ab, „Metadaten bearbeiten“ zum Ändern von Hand.
  - **Verwaltung im Jellyfin-Dashboard:** Benutzer, Bibliotheken, Scans, Branding, Geräte, Aktivitäten.
  - Untertitel, Wiedergabelisten/Sammlungen, Musik-Künstler, Live-Verbindung (WebSocket).
- Wiedergabe: reiner Direkt-Stream (das NAS gibt die Originaldatei weiter, rechnet nichts um).
- Abyss gestaltet nur die normale Oberfläche, das Dashboard bleibt im Jellyfin-Standard (wie im echten Jellyfin). Kleine eigene Ergänzung `bmcweb/bmc-abyss-fix.css`: auf Handys brechen die Knöpfe der Film-Seite um statt über den Rand zu ragen.
- Getestet (PC + Handy 360/412/768 px, Deutsch, TMDb-Attrappe): Schlüssel eintragen, automatischer Abgleich, Identifizieren, Startseite mit Spotlight, Film-Seite, Bibliothek, Wiedergabe, alle Dashboard-Seiten; Update 3.12.0 → 3.15.0 → 3.16.0 → zurück 3.12.0 mit allen Daten. Echter TMDb-Abruf hier nicht prüfbar (Internet gesperrt).

## 29.11.2026 – Butchies Media Center 3.15.0: Jellyfin-12-Oberfläche
- Die Weboberfläche ist jetzt die originale **Jellyfin 12.4** (vorher 10.11.11), unverändert (GPL). Damit gibt es die neue **„Modern“-Oberfläche** von Jellyfin 12; die alte Ansicht lässt sich unter Einstellungen → Anzeige → Anzeigemodus „Desktop (Legacy)“ weiter wählen.
- Abyss-Theme bleibt eingebaut und gestaltet beide Ansichten.
- Die Oberfläche wird vom neuen Workflow „Jellyfin-Weboberfläche bauen“ aus dem offiziellen Quellcode gebaut (Version steht in `webui/VERSION`), `build.sh` holt sie von dort.
- Getestet in der Testumgebung (PC und Handy 360 px, Deutsch): Anmelden, Startseite, Bibliothek, Film-Seite, Suche, Einstellungen, Wiedergabe bis zum Ende mit Fortschrittsmeldung – keine Fehler vom Server.
- Weiterhin wie in 3.1.0: keine Film-Daten aus dem Internet (Hintergrundbilder, Logos, Beschreibungen), keine Live-Verbindung (WebSocket), keine Verwaltung im Jellyfin-Dashboard.

## 29.11.2026 – Butchies Media Center 3.14.0: Abyss-Theme
- Das Theme **Abyss** (github.com/AumGupta/abyss-jellyfin, MIT-Lizenz, unverändert übernommen, Ordner `app/abyss/`) ist fest eingebaut: neues Aussehen der Jellyfin-Oberfläche plus „Spotlight“-Laufband auf der Startseite.
- Die Symbole (Material Icons Round) liegen jetzt auf dem NAS statt aus dem Internet geladen zu werden. Die Schrift „Google Sans“ kommt weiterhin von Google Fonts (ohne Internet: Ersatzschrift).
- Getestet in der Testumgebung (PC 1440 px und Handy 360 px): Theme aktiv, Spotlight da, Symbole und Bilder laden, keine Fehler.
- Tipp: In Jellyfin unter Einstellungen → Anzeige das Design **Dark** wählen (Abyss baut darauf auf).

## 29.11.2026 – Butchies Media Center 3.13.0: zurück auf den Stand von 3.1.0 (Original-Jellyfin-Oberfläche)
- Auf Wunsch komplett zurückgesetzt auf den Stand von **3.1.0** (18.11.2026, Projekt butchies-raucherstube, Commit 7616a65): eigener Python-Server mit der **originalen Jellyfin-Weboberfläche** (unverändert, GPL; holt der Bau weiterhin aus dem Release von Butchies/jellyfin). Alle Änderungen von 3.2.0 bis 3.12.0 sind damit aus der App entfernt (u. a. eigenes Design, eigener Player, Untertitel, Metadaten/TMDb, Verwaltung im Jellyfin-Dashboard, Einrichtungsassistent). In der Git-Geschichte bleiben sie erhalten.
- Versionsnummer 3.13.0 statt 3.1.0, damit das WD-Dashboard das Paket als Update annimmt.
- **Daten bleiben erhalten** (in der Testumgebung geprüft: 3.12.0 → 3.13.0 → zurück auf 3.12.0): Konten und Passwörter, Bibliotheken, Medienindex, Wiedergabefortschritt; vor dem Update werden die Datenbanken gesichert. Emby und Mediendateien werden nicht verändert.
- Hinweis: Ab diesem Stand gibt es wieder keine Verwaltung im Jellyfin-Dashboard (Benutzer/Bibliotheken anlegen) – das kam erst mit 3.2.0.

## 19.11.2026 – Butchies Media Center 3.12.0: Alles im eigenen Design
- **Neue Oberfläche** nach dem eigenen Designsystem (Farben Mitternachtsblau): Seitenleiste mit Startseite, Bibliotheken, Suche, Einstellungen und Verwaltung; am Handy über ☰.
- **Startseite:** großer Kasten mit dem Titel zum Weiterschauen, „Meine Medien“, „Weiterschauen“, „Nächste Folgen“, „Neu in …“.
- **Bibliotheken:** alle Titel als Kacheln, Sortieren (Name, neu, Jahr, Bewertung, zuletzt gesehen), „Mehr laden“. Die Einstellung „Bildgröße“ gilt auch hier.
- **Detailseiten** wie die eigene Film-Detailseite: Filme und Folgen (Übersicht, Darsteller, Extras, Kapitel, Ähnliche Titel, Medieninformationen), Serien und Staffeln (Reiter „Folgen“ mit Staffelwahl), Alben („Titel“), Sammlungen/Wiedergabelisten („Inhalt“), Personen und Künstler.
- **Neuer Player** nach dem eigenen Player-Paket: Steuerleiste, Wiedergabeeinstellungen (Tempo, Tonspur, Untertitel, **Untertitel-Versatz**, **Autoplay**, Schlaftimer), Wiedergabeliste bzw. Kapitel, Kapitelmarken, Tastenkürzel. Alles, was abgespielt wird, läuft jetzt in diesem Player. Das NAS schickt die Originaldatei; nur mit dem Plugin „Browser-Hilfe“ wird der Ton umgepackt (z. B. Firefox + DTS/AC3, andere Tonspur). Kann der Browser etwas nicht, steht es sofort in Gelb unter dem Bild.
- **Suche** und **Einstellungen** (Profil mit Passwort ändern, Anzeige, Wiedergabe, Untertitel inkl. Schriftgröße, Abmelden) im neuen Design. Die Verwaltung (Dashboard) sieht noch aus wie Jellyfin.
- Sicherheit: Wer sein eigenes Passwort ändert, muss jetzt immer das aktuelle Passwort eingeben – auch Admins.

## 19.11.2026 – Butchies Media Center 3.11.1: Butchies-Designs entfernt
- Die 6 Butchies-Designs (Aurora, Kinosaal Rot, Mitternachtsblau, OLED Schwarz, Smaragd, Sonnenuntergang) wurden wieder entfernt. Unter Einstellungen → Anzeige → Design stehen nur noch die Original-Designs von Jellyfin. Wer eines der Butchies-Designs eingestellt hatte, bekommt automatisch wieder das Standard-Design.

## 19.11.2026 – Butchies Media Center 3.11.0: Player komplett
- **Schlaftimer** im Player (Mond-Symbol neben dem Tempo): 15/30/45/60/90/120 Minuten oder „Ende dieses Titels“ – danach hält die Wiedergabe an.
- **Warteschlange** als Reiter unter dem Player, wenn mehrere Titel nacheinander laufen (Wiedergabeliste, Sammlung, „Alle abspielen“).
- **Kapitel** aus der Datei: Markierungen auf der Zeitleiste, Kapitelname beim Ziehen, Knöpfe „Vorheriges/Nächstes Kapitel“, Reiter „Kapitel“.
- **Ton und Untertitel nach deinen Einstellungen** (Einstellungen → Wiedergabe / Untertitel): bevorzugte Tonsprache, „Standard-Tonspur abspielen“, Untertitel-Modus Standard / Immer / Nur erzwungene / Intelligent / Keine, bevorzugte Untertitelsprache.
- **Aktive Geräte** im Dashboard: wer gerade was schaut (Titel, Position, Pause, Gerät, App). **Geräte**-Seite mit allen Geräten, die sich angemeldet haben (umbenennen, entfernen). Jede Wiedergabe wird im Verlauf gespeichert (nur auf dem NAS).
- Gesperrte Filme (über 1080p bzw. Auflösung noch unbekannt): verständlicher deutscher Hinweis statt nur „nicht erlaubt“.
- Eingebettete Untertitel mit Standard-Markierung werden als solche erkannt.

## 19.11.2026 – Butchies Media Center 3.10.0: Medieninformationen komplett
- **Bilder bearbeiten** (⋮ → „Bilder bearbeiten“): Plakat, Hintergründe (mehrere, Reihenfolge mit ‹ ›), Logo, Vorschaubild, Banner hochladen, löschen oder über 🔍 ein anderes Bild von TMDb wählen. Bilder neben deinen Filmen werden dabei nie gelöscht oder verändert – „Löschen“ blendet sie nur aus. „Metadaten aktualisieren“ mit „Alle Bilder ersetzen“ stellt den Ursprung wieder her.
- **Feldsperren** (Metadaten bearbeiten → „Aktivierte Felder“ bzw. „Dieses Objekt sperren“): gesperrte Felder bleiben, wie sie sind, auch wenn TMDb später etwas anderes liefert. Gespeichert werden nur noch Felder, die du wirklich geändert oder gesperrt hast – alles andere aktualisiert sich weiter automatisch.
- **Herunterladen** (⋮ → „Herunterladen“): Admins immer, andere Benutzer nur mit Haken „Herunterladen von Inhalten erlauben“ (Dashboard → Benutzer → Benutzer anklicken).
- **Technikdaten** über das mitgelieferte ffprobe: HDR10/HDR10+/HLG/Dolby Vision, Bildrate, Bit-Tiefe, Kanäle (5.1/7.1), Tonformat (Dolby Digital, DTS-HD MA, TrueHD …), Sprache, erzwungene und Hörgeschädigten-Untertitel, Gesamt-Bitrate und **Kapitel** aus der Datei (im Player unter „Kapitel“). Alle Dateien werden nach dem Update einmal im Hintergrund neu eingelesen.
- Metadaten: Schlagwörter, Produktionsländer, Sortiertitel und Serienstatus (aus NFO, TMDb oder selbst eingetragen); TheTVDB-ID bei Serien.
- „Ähnlich wie dieses“ zeigt jetzt wirklich Ähnliches (gleiche Genres, Schauspieler, Studios, Schlagwörter, Jahrzehnt) statt Zufall.
- 6 **Butchies-Designs** unter Einstellungen → Anzeige → Design: Aurora, Kinosaal Rot, Mitternachtsblau, OLED Schwarz, Smaragd, Sonnenuntergang.

## 19.11.2026 – Butchies Media Center 3.9.8: Detailseite im gewohnten Aufbau
- Film-/Serien-Detailseite wie gewohnt (eigene Umsetzung nach Bildvorlage): Hintergrundbild über die ganze Seite, Poster links, rechts Logo bzw. Titel, Infozeile „★ 6,1 · Jahr · 1h, 38 Min. · [FSK] · Genres · Endet um“, Video/Audio/Untertitel in einer Zeile, Knöpfe als Pillen („Abspielen“, „Trailer“, „Zufällig“) und Kreise (Gesehen, Herz, ⋮), Beschreibung mit „Mehr“, „Regisseur: …“, darunter „Besetzung & Mitwirkende“ und „Ähnlich wie dieses“ über die volle Breite. Handy: untereinander.

## 19.11.2026 – Butchies Media Center 3.9.7: Bildgröße
- Neue Einstellung **Bildgröße** unter Einstellungen → Anzeige (unter „Anzeigemodus“): Extra klein, Kleiner, Klein, Standard, Groß, Größer, Extra groß. Wird sofort und nur für dieses Gerät gespeichert. Ein Wechsel des Anzeigemodus setzt sie auf Standard zurück.
- Berechnung: Kachelbreite = Fläche / max(Grundzahl + Anpassung, Mindestanzahl); Mindestanzahl Poster 3, Quadrat 2, Querformat/Banner 1. „Standard“ entspricht genau der bisherigen Größe.
- Startseite: Bildformate werden an die Oberfläche gemeldet (Bilder füllen die Kacheln), Kachelformen nach Bildformat (`bmc-artwork`), Designvorschau `preview/index.html`.

## 19.11.2026 – Butchies Media Center 3.9.6: eigenes GitHub-Projekt
- Alle Dateien der App liegen jetzt einzeln in diesem Projekt; GitHub baut die .bin automatisch (Releases).
- Keine automatische Bibliothek „Mediathek“ über den ganzen Public-Ordner mehr (stammte aus der alten App 1.0.35). Welche Ordner freigegeben werden, bestimmt nur der Nutzer selbst (Dashboard → Bibliotheken).

## 18.11.2026 – Butchies Media Center 3.9.5: Player wie Emby, Bibliotheken in Unterordnern
- Player noch näher am gewohnten Emby-Aufbau: ‹-Pfeil, weiße Zeitleiste, Seitenabstand, Symbole Klangwelle (Ton) und Tempo, 10-s-Spulen in beide Richtungen, Reiter „Info“, „Kapitel“, „Besetzung & Mitwirkende“, „Als Nächstes“ unter dem Player, Menü für die Wiedergabegeschwindigkeit.
- Bibliotheken: ein Unterordner (z. B. Public/Serien) darf jetzt eine eigene Bibliothek sein, auch wenn eine andere Bibliothek schon den ganzen Ordner umfasst – die genauere gewinnt (wie bei Jellyfin). Vorher kam „Fehler beim Hinzufügen eines Medienverzeichnisses“.

## 18.11.2026 – Butchies Media Center 3.9.4: neuer Standard-Player-Aufbau
- Player-Aufbau wie gewohnt aus Emby (eigene Umsetzung, Standard für alle, kein Plugin mehr): oben Zurück + Logo links, Lautstärke/Cast/Bild-in-Bild rechts; unten kleine Zeile (Jahr bzw. „S7:E3 - Folgenname“) + großer Titel, rechts Untertitel/Ton/Herz/Einstellungen/Vollbild; Zeitleiste über die ganze Breite, darunter „-Rest / Ende-Uhrzeit“; ganz unten links Vorherige/Zurück/Abspielen/Vor/Nächste.
- Plugins „Browser-Hilfe“ und „Butchies-Player-Aussehen“: ein/aus jetzt über „Einstellungen“ (der Jellyfin-Schalter zeigte nach dem Einschalten fälschlich „aus“); Warnung „Fehler beim Abrufen aus dem Software-Depot“ behoben.
- „Identifizieren“: zusätzlich Suche über die TheTVDB-ID; der Pfad wird wie in Emby ab dem Medienordner angezeigt (z. B. Public/FULL HD CINEMA/x265/Film.mkv).

## 18.11.2026 – Butchies Media Center 3.9.3: reiner Direkt-Stream
- Das NAS gibt jeden Film nur noch unverändert weiter (Direkt-Stream). Kein Umpacken, kein Umrechnen, kein Ersatz-Player.
- Abgespielt wird nur auf dem Gerät (Windows-Programm, Fire TV, Handy, Moonfin, Browser). Kann ein Browser einen Film nicht (z. B. Firefox bei x265/AC3), kommt die normale Jellyfin-Meldung.
- Die bisherige Hilfe (Ton umpacken + Butchies-Web-Player) ist nicht gelöscht: Dashboard → Plugins → „Browser-Hilfe (x265/Kino-Ton)“ (Standard: aus).

## 18.11.2026 – Butchies Media Center 3.9.2: Player wie Jellyfin, Untertitel, Designs
- Butchies-Player sieht jetzt aus wie der Jellyfin-Player (alle Knöpfe unten, keine Knöpfe in der Mitte, „Endet um“, Herz, Ton-/Untertitel-Menü).
- Startet sofort von selbst; der Ton kommt mit dem ersten Tippen/Klicken dazu (Hinweis „Für Ton tippen“), ohne dass der Film anhält.
- Doppelklick (Handy: Doppeltippen) = Vollbild; Einfachklick = Pause/Weiter.
- Untertitel: die in Jellyfin gewählte Untertitel- und Tonspur wird übernommen; Bild-Untertitel (PGS/Blu-ray) werden jetzt angezeigt.
- Dashboard → Branding: eigenes CSS wird gespeichert und angewendet (Jellyfin-Designs/Themes per @import).
- Adresse von unterwegs wird richtig gemeldet (LocalAddress über Port 8920).

## 18.11.2026 – Butchies Media Center 3.9.1: Streamen von unterwegs
- Neu: Zugriff von unterwegs über https://butchies-groove.duckdns.org:8920 (verschlüsselt, mit dem Zertifikat der Website). Einschalten mit einem Befehl, danach Portfreigabe 8920 im Router.
- Login-Sperre erkennt auch über diese Tür die richtige Adresse.
- Plugin umbenannt in „Butchies-Player-Aussehen“ (nur Optik; der x265-Player startet automatisch).

## 18.11.2026 – Butchies Media Center 3.9.0: Butchies-Player im Browser
- Neuer eigener Player im Browser: spielt x265/HEVC (auch 10 Bit), H.264 und Kino-Ton (AC3, DTS, TrueHD) ab – entschlüsselt wird auf deinem PC/Handy, das NAS schickt nur die Originaldatei (Direktstream).
- Startet automatisch, wenn der Browser einen Film nicht selbst abspielen kann.
- Mit Spulen (10 s zurück / 30 s vor), Tonspur- und Untertitelwahl, Vollbild, „Weiterschauen“-Position.

## 18.11.2026 – Butchies Media Center 3.8.1: x265 im Browser
- x265/HEVC-Filme werden jetzt immer versucht (viele Browser können HEVC über die Grafikkarte, melden es aber nicht).
- Kann der Browser es wirklich nicht, kommt keine Endlosschleife mehr, sondern ein klarer Hinweis, womit es klappt (Windows-Player, Edge, Apps).

## 18.11.2026 – Butchies Media Center 3.8.0: Identifizieren, Bearbeiten, Künstler, Wiedergabelisten, Sammlungen
- „Identifizieren“: falsch erkannte Filme/Serien über die TMDB-Suche richtig zuordnen.
- „Metadaten bearbeiten“: Titel, Beschreibung, Genres, Jahr, FSK, Schauspieler selbst ändern (wird separat gespeichert, Dateien bleiben unverändert).
- Musik: Künstler werden aus der Ordnerstruktur erkannt (Künstler/Album), eigener Bereich „Künstler“.
- Wiedergabelisten (pro Benutzer) und Sammlungen (für alle) anlegen, füllen, sortieren, löschen.
- Kleinere Fehler in den Einstellungsseiten behoben.

## 18.11.2026 – Butchies Media Center 3.7.0: Ersteinrichtung & Live-Verbindung
- Neue Installation: Einrichtungsassistent im Browser (Sprache, erstes Admin-Konto, Bibliotheken) – kein PuTTY mehr nötig. Nur aus dem Heimnetz und nur solange noch nicht eingerichtet.
- Live-Verbindung zwischen Server und Geräten: „Gesehen“, Favoriten und Fortschritt erscheinen sofort auf allen Geräten.

## 18.11.2026 – Butchies Media Center 3.6.0: Filmplakate & Beschreibungen
- Liest .nfo-Dateien vollständig (Beschreibung, Genres, Schauspieler, Regie, Altersfreigabe) und Hintergrundbilder (fanart.jpg) neben den Filmen und im Serienordner.
- Neu unter Dashboard → Plugins: „TMDb-Metadaten“ – mit eigenem kostenlosen Schlüssel kommen Plakate, Hintergründe, Logos, Beschreibungen, FSK, Schauspieler mit Foto sowie Folgentitel und -bilder automatisch aus dem Internet.
- Eigene Dateien haben immer Vorrang, nichts an den Filmen wird verändert.
- Menüpunkt „Metadaten aktualisieren“ gleicht einen Film/eine Serie neu ab.

## 18.11.2026 – Butchies Media Center 3.5.1: Original-Aussehen
- Player und Filmseite sehen wieder aus wie im Original-Jellyfin.
- Der Butchies-Player bleibt erhalten und lässt sich unter Dashboard → Plugins → „Butchies-Player“ einschalten.
- Untertitel und die Reparatur am Fortsetzen bleiben.

## 18.11.2026 – Butchies Media Center 3.5.0: Untertitel
- Untertitel-Dateien neben dem Film werden automatisch erkannt (z. B. „Film.de.srt“, „Film.forced.ass“), Sprache aus dem Dateinamen.
- Eingebaute Untertitel in MKV/MP4 (SRT, ASS, Blu-ray-PGS) sind auswählbar.
- Erzwungene Untertitel (nur Fremdsprache) schalten sich automatisch ein.
- Untertitel bleiben nach dem Spulen synchron und rutschen über die Steuerleiste.

## 18.11.2026 – Butchies Media Center 3.4.0: Player-Aussehen
- Player: Logo bzw. Filmname oben links, Jahr + Titel unten links, Restzeit „-Rest / Gesamt“, Knöpfe 10 s zurück / 30 s vor, neuer Stopp-Knopf.
- Filmseite: deutlich beschriftete Knöpfe „Fortsetzen“ und „Von Anfang an“.
- Fast fertig geschaute Filme starteten am Ende und brachen sofort ab – jetzt zählen sie ab 90 % als gesehen und starten von vorne.
- Filmtitel aus Dateinamen werden gesäubert („Allen.2026.German.WEBRip…“ → „Allen“ 2026).

## 18.11.2026 – Butchies Media Center 3.3.1
- Vorspulen bei umgepackten Filmen (MKV, Kino-Ton) repariert: Der Film startete nach dem Spulen wieder am Anfang, während die Leiste eine andere Zeit zeigte.

## 18.11.2026 – Butchies Media Center 3.3.0: x265 und Kino-Ton
- Eigenes kleines FFmpeg für das NAS: MKV-Filme werden für den Browser in MP4 umgepackt (Bild unverändert, auch x265/HEVC), Kino-Ton (AC3/E-AC3/DTS/TrueHD) wird in normalen Ton umgewandelt. x265 im Browser braucht Chrome/Edge (bzw. Firefox ab 134 unter Windows 11) mit passender Grafik.
- Das Media Center antwortet jetzt auch per http:// (für die Jellyfin-Apps auf Handy/TV), Browser weiter per https://.

## 18.11.2026 – Butchies Media Center 3.2.0: Verwaltung
- Jellyfin-Verwaltungsbereich funktioniert: Benutzer anlegen, umbenennen, löschen, Admin-Rechte, Passwort ändern; Bibliotheken anlegen, umbenennen, löschen, Ordner per Ordnerauswahl (nur im Medienordner) hinzufügen/entfernen; „Alle Bibliotheken scannen“. Bibliotheks-Kacheln zeigen ein Bild.

## 18.11.2026 – Butchies Media Center 3.1.0: Jellyfin-Oberfläche
- Die originale Jellyfin-Weboberfläche läuft jetzt auf dem eigenen Python-Server (`jf_api.py`): Anmelden, Bibliotheken, Filme, Serien mit Staffeln, Musik-Alben, Poster, Abspielen im Browser, Weiterschauen, Gesehen, Favoriten, Suche. Laufzeit und Tonspuren werden ohne ffprobe aus den Dateien gelesen. Alte Oberfläche entfernt.

## 18.11.2026 – Media Center 3.0.1
- Knopf „Konfigurieren“ im WD-Dashboard führt jetzt zur Startseite statt zu „NOT_FOUND“.

## 18.11.2026 – Butchies Media Center 3.0.0 (Python, wieder lauffähig)
- Jellyfin (.NET) läuft auf dem WD-NAS nicht (32-KB-Speicherseiten). Das eigene Python-Media-Center (Stand 1.0.35) ist jetzt im Repo (`nas/mediacenter/`) und kommt als 3.0.0 zurück; Grundlage für den Einbau der Jellyfin-Funktionen. Jellyfin-Starter-App nach `nas/wd-app/jellyfin-launcher/` verschoben.

## 18.11.2026 – Media Center: Absturz-Diagnose
- Jellyfin stürzte auf dem NAS mit Exit 139 ohne Ausgabe ab → `start-in-container.sh` testet jetzt mehrere .NET-Einstellungen mit `--version`, schreibt das Ergebnis nach `jellyfin/log/diagnose.txt` und startet mit der ersten funktionierenden (App 2.0.3).

## 18.11.2026 – Media Center 2.0.2
- Beim App-Update wird der Jellyfin-Container nicht mehr gelöscht, nur angehalten (spart die 10–15 Min Neueinrichtung).

## 18.11.2026 – Media Center 2.0.1: passende Web-Oberfläche
- Das Jellyfin-Paketlager lieferte Web 10.11 zum Server 10.10 → jetzt wird die Web-Oberfläche passend zur Server-Version installiert (auch nachträglich im laufenden Container).

## 18.11.2026 – WD-App Butchies Media Center 2.0.0 (Jellyfin)
- Neue Version der WD-App ersetzt den alten Python-Server: startet Jellyfin im Docker-Container auf Port 8097, Start/Stopp über das WD-Dashboard, Dashboard-Seite mit Status. Paket: `nas/wd-app/dist/butchiesmediacenter_2.0.0_EX2Ultra.bin`, Bau mit `nas/wd-app/build.sh`.

## 17.11.2026 – Media Center: Jellyfin per Paketlager
- Download-Adresse für 10.10.7 gab 404 → Jellyfin wird jetzt als Debian-Paket (`jellyfin-server`, `jellyfin-web`) aus repo.jellyfin.org installiert.

## 17.11.2026 – Media Center: Jellyfin 10.10.7
- Eigener 10.11-Build braucht neueres glibc als Debian 11 („GLIBC_2.34 not found“) → vorerst offizielles Jellyfin 10.10.7 (.NET 8); Programmdateien werden bei Versionswechsel automatisch ersetzt, Daten bleiben.

## 17.11.2026 – Media Center: install.sh Reihenfolge
- Alter Container wird jetzt vor der Port-Prüfung entfernt (er belegte selbst Port 8099).

## 17.11.2026 – Media Center: Debian-11-Archiv
- Debian 11 wird nicht mehr gepflegt, manche Pakete fehlen auf deb.debian.org (Fehler 404) → `start-in-container.sh` schaltet dann automatisch auf archive.debian.org um.

## 17.11.2026 – Media Center: Debian 11 statt 12
- Debian 12 startet auf dem WD-NAS nicht (64-KB-Speicherseiten, Fehler „ELF … not page-aligned“) → `install.sh` nutzt `arm32v7/debian:bullseye-slim` wie die Website. FFmpeg kommt jetzt als `jellyfin-ffmpeg` aus dem Jellyfin-Paketlager (Debian-11-ffmpeg 4.3 ist für Jellyfin zu alt).

## 17.11.2026 – Media Center auf Port 8099
- Port 8097 war auf dem NAS schon von einem Python-Programm belegt → `nas/jellyfin/install.sh` nutzt jetzt 8099 und prüft vor dem Start, ob der Port frei ist.

## 17.11.2026 – Butchies Media Center (Jellyfin) für ARMv7
- Eigener Build in `Butchies/jellyfin` (Jellyfin 10.11.11 für 32-Bit-ARM, im Emulator gestartet). `nas/jellyfin/start-in-container.sh` lädt jetzt den neuesten eigenen Build, setzt `DOTNET_EnableWriteXorExecute=0`.

