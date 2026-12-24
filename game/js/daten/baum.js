// Der Fertigkeitenbaum jedes Helden. Äste: Grundangriff ('held'), Q, R und fünf eigene Fähigkeiten.
//
// Q und R steigen wie Fähigkeiten auf. Ab Stufe WEG_AB gabelt sich ihr Ast: Der Spieler wählt für den Rest des
// Laufs einen von zwei Wegen, danach geht es bis zur Höchststufe weiter. Die Wirkung steht in spiel/held.js.
// Eine Fähigkeit gehört genau einem Helden; Passive dürfen sich überschneiden.

export const WEG_AB = 3;

export const BAUM = {
  bram: {
    faehigkeiten: ['meteor', 'spalte', 'hammer', 'funken', 'lanze'], passive: ['kraft', 'dauer', 'schild', 'herz', 'vielfalt', 'weite', 'sog'],
    q: { a: { name: 'Nachbeben', text: 'Zwei weitere Beben folgen dem Aufprall, jedes größer als das davor.' }, b: { name: 'Doppelsprung', text: 'Nach der Landung darfst du sofort ein zweites Mal springen.' } },
    r: { a: { name: 'Hammerkaiser', text: 'Solange die Esse brennt, bebt der Boden bei jedem Schlag.' }, b: { name: 'Schmelzfluss', text: 'Breitere, heißere Feuerspur. Am Ende stürzt ein Ring aus Meteoren herab.' } },
  },
  liss: {
    faehigkeiten: ['klingen', 'sichel', 'federn', 'echo', 'sturm'], passive: ['weite', 'fluss', 'glueck', 'eile', 'sog', 'kraft', 'herz'],
    q: { a: { name: 'Windspur', text: 'Auf deiner Flugbahn bleiben schneidende Wirbel zurück.' }, b: { name: 'Schwalbenschwarm', text: 'Jeder Getroffene lässt eine suchende Klingenfeder los. Kills verkürzen die Abklingzeit doppelt.' } },
    r: { a: { name: 'Sturmauge', text: 'Jeder Schnitt zieht Gegner heran, der letzte zerreißt alles ringsum.' }, b: { name: 'Blutmond', text: 'Jeder Kill verlängert den Tanz, bis zur doppelten Dauer.' } },
  },
  oona: {
    faehigkeiten: ['sporen', 'dornen', 'pilz', 'ranken', 'irrlicht'], passive: ['dauer', 'moos', 'weite', 'kraft', 'herz', 'gier', 'sog'],
    q: { a: { name: 'Dornenkäfig', text: 'Aus den Wurzeln wachsen Giftdornen und stechen drei Sekunden lang zu.' }, b: { name: 'Mutterwurzel', text: 'Jeder gepackte Gegner heilt dich und alle Mitspieler in deiner Nähe.' } },
    r: { a: { name: 'Doppelblüte', text: 'Das Waldherz schleudert doppelt so viele Dornen.' }, b: { name: 'Wanderblüte', text: 'Das Waldherz läuft dir nach und bleibt länger.' } },
  },
  tikk: {
    faehigkeiten: ['blitz', 'turm', 'zahnrad', 'minen', 'frost'], passive: ['eile', 'vielfalt', 'kraft', 'gier', 'schild', 'glueck', 'sog'],
    q: { a: { name: 'Implosion', text: 'Eine zweite, größere Entladung folgt und schlägt Blitze in alle Richtungen.' }, b: { name: 'Kältefalle', text: 'Was in der Falle hängt, gefriert und nimmt mehr Schaden.' } },
    r: { a: { name: 'Gewitterfront', text: 'Doppelt so viele Blitze, und sie suchen sich die dichtesten Gruppen.' }, b: { name: 'Überdrehzahl', text: 'Deine Spulenkanone feuert doppelt so schnell und du läufst schneller.' } },
  },
};

/** Zu welchem Helden gehört eine Fähigkeit? */
export const besitzer = (id) => Object.keys(BAUM).find((h) => BAUM[h].faehigkeiten.includes(id));
