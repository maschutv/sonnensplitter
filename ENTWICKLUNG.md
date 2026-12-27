# Entwicklung

Aufbau und Technik von Sonnensplitter. Zum Spielen siehe [README](README.md).

Entwickeln: `npm start` · Tests: `npm test` · Balance mit Spielautomat: `node tools/balance.mjs bram,liss 3 level 1` (Helden, Läufe, Spielart, Level oder Welt ab 0, Käufe je Gabe), alle Level auf einmal: `sh tools/tabelle.sh` · Exe: `npm run build`

## Spielarten
Level (neun, öffnen sich der Reihe nach), Die Reise, Endlose Nacht, Sonnenwacht, Fürstenjagd, Titanenjagd, Tagesprobe. Werte und Regeln stehen in `game/js/daten/modi.js`, der Ablauf in `game/js/spiel/modi.js`. Eine neue Spielart braucht je einen Eintrag dort.

## Titanenjagd und Zugabe
Titanen, Lohn und Prüfungen: `daten/titanen.js`, Ablauf: `spiel/titanenjagd.js` (`G.jagd`), Angriffsmuster: `spiel/titanmuster.js`, Modelle: `blender/titanen.py`. Die Zugabe nach einem Sieg steht in `spiel/zugabe.js` (`G.riss`, `G.zugabe`); für Bestzeiten zählt `G.siegZeit`. Muster, Lohn und Prüfungen reisen online als Nummer mit: nur anhängen und `FASSUNG` erhöhen.

## Waffen und Sternerz
Namen und Preise: `daten/waffen.js`, Verhalten: `spiel/angriffe.js` (je Held drei, gleiche Reihenfolge), Modelle: `blender/waffen.py`. Jede Waffe ergibt ein eigenes Heldenmodell (`bram`, `bram1`, `bram2`). Das Symbolblatt `waffen.jpg` entsteht aus den Modellen: `blender -b -P blender/waffenbilder.py -- <ordner>`, danach `python tools/waffenblatt.py <ordner>`. Balance einer Waffe: letzte Zahl beim Aufruf von `tools/balance.mjs`.

## Aussehen der Welten
Der Boden ist gemalt, ohne Bilddateien: `grafik/boden.js` mischt wenige Farben mit ausgefransten Rändern. Alle Farben einer Welt stehen in `daten/welten.js` (`boden`, `wiese`, `farben`). Laub, Gras und Findlinge (`blender/natur.py`) sind fast weiß und bekommen ihre Farbe erst dort. Wo etwas steht, bestimmt `spiel/gelaende.js` aus der Zufallszahl des Laufs. Online rechnet jeder PC das Gelände selbst aus: Ändert sich dort etwas, `FASSUNG` erhöhen.

Kameraabstand (`ABSTAND` in `grafik/buehne.js`) und Auftauchen der Gegner (`RAND` in `spiel/schwarm.js`) gehören zusammen: Gegner sollen knapp außerhalb des Bildes erscheinen. Leuchtende Teilchen decken den hellen Boden halb ab (`grafik/partikel.js`), rein addiertes Licht wäre darauf kaum zu sehen.

## Karten
`spiel/gelaende.js` baut jede Karte aus einem Startwert: Fluss, Brücken, Orte (Altar oder Schatz), Wegenetz, Felsketten, Haine, Gras. Gastgeber und Gäste rechnen sie selbst aus, über das Netz geht nur der Startwert. Darum bei jeder Änderung `FASSUNG` erhöhen.
- Größe: `RADIUS`. Über das Netz sind Orte bis `ORT_MAX` (`netz/puffer.js`) möglich, der Radius muss mit Abstand darunter bleiben
- Den Fluss beschreibt `FLUSS`; `grafik/boden.js` erzeugt daraus auch den Shader
- Gezeichnet wird nur der Ausschnitt um die Kamera (`Buehne.sichtfeld`, `Flur` in `grafik/boden.js`). Die Bildzeit hängt deshalb kaum von der Kartengröße ab
- `test/erreichbar.test.mjs` läuft jede Karte ab: Altäre, Schätze, Wege, Tore und Truhen müssen erreichbar sein

## Gegner je Level
Jedes der neun Level hat eigene Arten: `SCHAREN` in `daten/gegner.js` nennt sie, ab Level 4 kommt als Gast eine Art aus einem früheren Level dazu. Werte und Name stehen in `GEGNER`, Bewegung und Angriffe in `spiel/verhalten.js`, die Modelle in `blender/gegner*.py`. Den Schwierigkeitsausgleich je Level macht `FEIN` in `daten/modi.js`.

## Aufträge und Relikte
Alle 22 Sekunden wechseln sich Aufträge und Sonnenaltäre ab, bis der Nachtfürst kommt. Texte und Zeiten: `daten/auftraege.js`, Ablauf: `spiel/auftrag.js` (je Art `beginne` und `schritt`). Lohn ist ein Relikt aus `daten/relikte.js`; was von selbst wirkt, steht in `spiel/relikte.js`, Schutz und Schaden in `spiel/kampf.js`. Ein neues Relikt braucht ein Feld auf dem Symbolblatt `relikte.jpg` in gleicher Reihenfolge.

## Sternschnuppen, Alphawesen, Wegweiser
- Sternenkräfte: Werte in `daten/kraefte.js`, Ablauf in `spiel/sterne.js`. Der Spieler trägt sie in `s.kraft`
- Alphawesen: Namen in `daten/alphas.js`, Wirkung in `spiel/alphas.js`
- Beide Listen reisen online als Nummer mit: neue Einträge nur anhängen und `FASSUNG` erhöhen
- `spiel/ziele.js` nennt die Ziele; `ui/wegweiser.js` (Bildschirm), `grafik/darstellung.js` (Boden) und die Karte zeigen sie

## Nachtpakte
`daten/pakte.js` nennt Wirkung und Lohn, `stand.wahl.pakte` die Auswahl, `modus.pakte` reist mit. `G.schwer` gehört der Spielart und wird je Welle neu gesetzt; deshalb stehen die Faktoren der Pakte getrennt in `G.pakt`, und `haerte(G, 'hp')` in `spiel/kampf.js` rechnet beides zusammen. Wer die Stärke von Gegnern braucht, fragt immer `haerte`.

## Bündnisse und Glanzkarten
Paare und Texte: `daten/buende.js`. Die Wirkung steht in `spiel/faehigkeiten.js` bei der Fähigkeit, die sie auslöst (`if (G.bund.name)`). Glanzkarten zieht `spiel/aufstieg.js`; `a.glanz` sagt, wie viele Stufen eine Karte zusätzlich bringt.

## Begleiter
Der erste Auftrag ist das Sternenei (`spiel/auftrag.js`, Art `ei`). Daten in `daten/begleiter.js`, Verhalten in `spiel/begleiter.js`, Modelle in `blender/begleiter.py` (je Gestalt eines), Symbole auf `tiere.jpg` (eine Zeile je Begleiter, drei Gestalten und das Ei).

## Geisterform
`bewegeGeist` und `wirkeGeist` in `spiel/held.js`; aufgeholfen wird in `rette` (`spiel/spiel.js`), nach jedem Sturz dauert es länger. Der Gast rechnet die Bewegung seines Geistes selbst voraus (`netz/spiegel.js`).

## Erfolge
Liste in `daten/erfolge.js`, Zähler und Vergabe in `core/taten.js`, Anzeige in `ui/erfolge.js`. Ein neuer Erfolg braucht dort einen Eintrag mit `wert(stand)`; neue Zähler kommen in `pruefeTaten` (`core/speicher.js`) dazu.

## Sonnenschrein
Staub und Käufe gehören je einem Helden (`stand.schrein[held]`, `core/speicher.js`). Spielstände bis Version 1.2 gehen an den zuletzt gespielten Helden.

## Fähigkeiten je Held
Jeder Held hat eigene Fähigkeiten und einen eigenen Fertigkeitenbaum mit getrennten Ästen für Grundangriff, Q und R. Alle Werte stehen in `game/js/daten/baum.js` und `daten/ausbau.js`; `spiel/aufstieg.js` zieht daraus die Karten, `spiel/faehigkeiten.js` und `spiel/held.js` setzen sie um, `ui/baum.js` zeigt den Baum.

## Online spielen
Alle brauchen dieselbe Version. Es gibt keinen Spielserver: Der PC des Gastgebers rechnet, die Gäste schicken Eingaben und bekommen 20-mal je Sekunde den Spielstand. Manche Anschlüsse (z. B. Handynetz, strenge Firmennetze) lassen keine direkte Verbindung zu; ein Umweg über einen Server ist nicht eingebaut.

- `game/js/netz/code.js` Einladungscode · `leitung.js` WebRTC-Verbindung mit Grenzen für Größe und Menge · `nachrichten.js` erlaubte Nachrichten und ihre Prüfung · `abbild.js` Spielstand als Bytes
- `gastgeber.js` und `gast.js` Ablauf beider Rollen · `spiegel.js` Spielbild des Gastes: eigene Figur sofort, alles andere geglättet
- `game/js/online.js` verbindet das mit Menüs und Grafik, `ui/raum.js` zeigt die Bildschirme
- Karten wählt jeder für sich: Die Figur steht mit `s.waehlt` geschützt da, alle anderen spielen weiter. Still steht die Welt nur vor dem Aufbruch oder wenn alle Lebenden wählen (`pruefeWahl` in `gastgeber.js`)
- Ändert sich etwas am Datenformat, `FASSUNG` in `nachrichten.js` erhöhen.

## Mehrere Spieler
Alles, was einem Helden gehört, steckt in einem Spieler-Objekt (`game/js/spiel/spieler.js`). `G.ich` ist der gerade handelnde Spieler, `G.p`, `G.stats` usw. zeigen auf ihn; `als(G, spieler, fn)` wechselt ihn. Geschosse, Zonen und geplante Aktionen merken sich ihren Verursacher in `von`. `update()` nimmt eine Eingabe je Spieler; Geräte verwaltet `game/js/core/eingabe.js`.

## Aufbau
- `game/js/spiel/` reine Spiellogik ohne Grafik, meldet Ereignisse über `G.ev`
- `game/js/grafik/` Three.js: Figuren (`modelle.js`), Boden, Partikel, Kamera; `darstellung.js` übersetzt Ereignisse in Effekte
- `game/js/klang/` Geräusche und Musik, im Programm erzeugt · `game/js/ui/` Anzeige und Menüs · `game/js/daten/` alle Werte
- `blender/` Python-Quellen aller 109 Modelle. Neu exportieren: `blender -b -P blender/alles_exportieren.py`. Steckt Brams Hammer im Körper? `python blender/durchdringung.py`

## Herkunft
Figuren, Welten und Musik sind selbst gebaut. Titelbild und Symbole stammen aus Google Flow. Three.js (MIT) liegt in `game/vendor/three`.

## Sicherheit
Kein Node-Zugriff der Spielseite (einzige Brücke: Vollbild und Online je an/aus sowie nach Updates suchen und in ein fertiges neu starten, in `preload.cjs`), Sandbox aktiv, nur Dateien aus `game/` werden ausgeliefert. Spielstände werden beim Laden geprüft.

Updates: Die fertige Exe fragt beim Start und alle sechs Stunden bei GitHub nach einer neuen Version, lädt sie im Hintergrund, prüft Größe und SHA-256 und ersetzt sich beim Beenden selbst (`aktualisierung.js`). Unten links im Titelbild stehen Version, Ladestand und der Update-Knopf (`game/js/ui/update.js`). Spielstände bleiben erhalten.

Netz: Webanfragen der Spielseite sind immer gesperrt. Direkte Verbindungen (WebRTC, verschlüsselt) sind nur erlaubt, solange eine Online-Gruppe besteht. Um die eigene Internetadresse zu ermitteln, fragt das Spiel dann je einen STUN-Server von Google und Cloudflare. Mitspieler sehen diese Adresse, der Einladungscode enthält sie. Alles, was von Mitspielern kommt, wird auf Form, Größe und Häufigkeit geprüft (`test/netz.test.mjs`, `test/online.test.mjs`).


## Veröffentlichen
Version in `package.json` und `package-lock.json` erhöhen, `NEUES.md` anpassen, committen, `git push origin main`, dann Tag `v<Version>` pushen. GitHub Actions testet, baut die Exe und veröffentlicht sie; installierte Spiele aktualisieren sich von dort.
