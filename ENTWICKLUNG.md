# Entwicklung

Aufbau und Technik von Sonnensplitter. Zum Spielen siehe [README](README.md).

Entwickeln: `npm start` · Tests: `npm test` · Balance mit Spielautomat: `node tools/balance.mjs bram,liss 3 level 1` (Helden, Läufe, Spielart, Level oder Welt ab 0, Käufe je Gabe) · Exe: `npm run build`

## Spielarten
Level (neun, öffnen sich der Reihe nach), Die Reise, Endlose Nacht, Sonnenwacht, Fürstenjagd, Tagesprobe. Werte und Regeln stehen in `game/js/daten/modi.js`, der Ablauf in `game/js/spiel/modi.js`. Eine neue Spielart braucht je einen Eintrag dort.

## Fähigkeiten je Held
Jeder Held hat eigene Fähigkeiten und einen eigenen Fertigkeitenbaum mit getrennten Ästen für Grundangriff, Q und R. Alle Werte stehen in `game/js/daten/baum.js` und `daten/ausbau.js`; `spiel/aufstieg.js` zieht daraus die Karten, `spiel/faehigkeiten.js` und `spiel/held.js` setzen sie um, `ui/baum.js` zeigt den Baum.

## Online spielen
Alle brauchen dieselbe Version. Es gibt keinen Spielserver: Der PC des Gastgebers rechnet, die Gäste schicken Eingaben und bekommen 20-mal je Sekunde den Spielstand. Manche Anschlüsse (z. B. Handynetz, strenge Firmennetze) lassen keine direkte Verbindung zu; ein Umweg über einen Server ist nicht eingebaut.

- `game/js/netz/code.js` Einladungscode · `leitung.js` WebRTC-Verbindung mit Grenzen für Größe und Menge · `nachrichten.js` erlaubte Nachrichten und ihre Prüfung · `abbild.js` Spielstand als Bytes
- `gastgeber.js` und `gast.js` Ablauf beider Rollen · `spiegel.js` Spielbild des Gastes: eigene Figur sofort, alles andere geglättet
- `game/js/online.js` verbindet das mit Menüs und Grafik, `ui/raum.js` zeigt die Bildschirme
- Ändert sich etwas am Datenformat, `FASSUNG` in `nachrichten.js` erhöhen.

## Mehrere Spieler
Alles, was einem Helden gehört, steckt in einem Spieler-Objekt (`game/js/spiel/spieler.js`). `G.ich` ist der gerade handelnde Spieler, `G.p`, `G.stats` usw. zeigen auf ihn; `als(G, spieler, fn)` wechselt ihn. Geschosse, Zonen und geplante Aktionen merken sich ihren Verursacher in `von`. `update()` nimmt eine Eingabe je Spieler; Geräte verwaltet `game/js/core/eingabe.js`.

## Aufbau
- `game/js/spiel/` reine Spiellogik ohne Grafik, meldet Ereignisse über `G.ev`
- `game/js/grafik/` Three.js: Figuren (`modelle.js`), Boden, Partikel, Kamera; `darstellung.js` übersetzt Ereignisse in Effekte
- `game/js/klang/` Geräusche und Musik, im Programm erzeugt · `game/js/ui/` Anzeige und Menüs · `game/js/daten/` alle Werte
- `blender/` Python-Quellen aller 52 Modelle. Neu exportieren: `blender -b -P blender/alles_exportieren.py`. Steckt Brams Hammer im Körper? `python blender/durchdringung.py`

## Herkunft
Figuren, Welten und Musik sind selbst gebaut. Titelbild, Symbole und Bodentexturen stammen aus Google Flow. Three.js (MIT) liegt in `game/vendor/three`.

## Sicherheit
Kein Node-Zugriff der Spielseite (einzige Brücke: Vollbild und Online je an/aus sowie Neustart in ein Update, in `preload.cjs`), Sandbox aktiv, nur Dateien aus `game/` werden ausgeliefert. Spielstände werden beim Laden geprüft.

Updates: Die fertige Exe fragt beim Start und alle sechs Stunden bei GitHub nach einer neuen Version, lädt sie im Hintergrund, prüft Größe und SHA-256 und ersetzt sich beim Beenden selbst (`aktualisierung.js`). Spielstände bleiben erhalten.

Netz: Webanfragen der Spielseite sind immer gesperrt. Direkte Verbindungen (WebRTC, verschlüsselt) sind nur erlaubt, solange eine Online-Gruppe besteht. Um die eigene Internetadresse zu ermitteln, fragt das Spiel dann je einen STUN-Server von Google und Cloudflare. Mitspieler sehen diese Adresse, der Einladungscode enthält sie. Alles, was von Mitspielern kommt, wird auf Form, Größe und Häufigkeit geprüft (`test/netz.test.mjs`, `test/online.test.mjs`).


## Veröffentlichen
Version in `package.json` und `package-lock.json` erhöhen, `NEUES.md` anpassen, committen, `git push origin main`, dann Tag `v<Version>` pushen. GitHub Actions testet, baut die Exe und veröffentlicht sie; installierte Spiele aktualisieren sich von dort.
