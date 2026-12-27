// Nachtgeschöpfe und Nachtfürsten. Längen in Metern, Tempo in m/s.

// name: Einzahl und Mehrzahl für die Levelauswahl. schwarm: die kleine, häufige Art eines Levels. mauer: läuft in Wänden mit.
// verhalten: siehe spiel/verhalten.js. nachlass: was beim Tod geschieht. wende: dreht sich nur so schnell (Bogenmaß je Sekunde).
export const GEGNER = {
  tintling: { name: 'Tintlinge', hp: 15, speed: 3.3, dmg: 8, r: 0.36, xp: 1, masse: 1, farbe: '#7ef0ff', schwarm: true },
  flitterer: { name: 'Nachtfalter', hp: 11, speed: 5.0, dmg: 7, r: 0.38, xp: 1, masse: 0.7, farbe: '#ff6fd0', fliegt: true, verhalten: 'bogen' },
  dornling: { name: 'Dornenkeiler', hp: 62, speed: 2.9, dmg: 16, r: 0.55, xp: 3, masse: 2.4, farbe: '#ffa03d', verhalten: 'sturm', mauer: true },
  spucker: { name: 'Giftkannen', hp: 38, speed: 2.3, dmg: 11, r: 0.45, xp: 2, masse: 1.4, farbe: '#d6ff4a', verhalten: 'schuetze' },
  sprenger: { name: 'Sprengkäfer', hp: 26, speed: 4.5, dmg: 24, r: 0.42, xp: 2, masse: 1, farbe: '#ff7a2a', verhalten: 'sprengen' },
  brocken: { name: 'Steinriesen', hp: 280, speed: 1.75, dmg: 28, r: 0.95, xp: 10, masse: 8, farbe: '#59e6ff', verhalten: 'stampfer' },
  nebler: { name: 'Nebelmönche', hp: 95, speed: 2.1, dmg: 11, r: 0.5, xp: 5, masse: 1.6, farbe: '#b68cff', fliegt: true, verhalten: 'ringe' },
  // Glimmerwald, zweite und dritte Nacht
  pilzling: { name: 'Giftpilze', hp: 18, speed: 3.0, dmg: 8, r: 0.38, xp: 1, masse: 1.1, farbe: '#c6ff4d', schwarm: true, nachlass: 'sporen' },
  springspinne: { name: 'Springspinnen', hp: 48, speed: 2.8, dmg: 17, r: 0.5, xp: 3, masse: 1.6, farbe: '#5dffb0', verhalten: 'springt', mauer: true },
  kraehe: { name: 'Nachtkrähen', hp: 13, speed: 4.4, dmg: 8, r: 0.4, xp: 1, masse: 0.8, farbe: '#ff5548', fliegt: true, schwarm: true, verhalten: 'stoesst' },
  wurzler: { name: 'Wurzelwühler', hp: 70, speed: 2.7, dmg: 20, r: 0.5, xp: 4, masse: 2.2, farbe: '#ffd84d', verhalten: 'graebt' },
  moosriese: { name: 'Moosriesen', hp: 320, speed: 1.8, dmg: 28, r: 0.95, xp: 11, masse: 8, farbe: '#7dffa0', verhalten: 'heilt', mauer: true },
  // Aschegrund
  russling: { name: 'Rußkobolde', hp: 15, speed: 3.1, dmg: 8, r: 0.35, xp: 1, masse: 1, farbe: '#ffb13d', schwarm: true, verhalten: 'schub' },
  glutechse: { name: 'Glutechsen', hp: 42, speed: 3.9, dmg: 12, r: 0.48, xp: 3, masse: 1.5, farbe: '#ff5a24', verhalten: 'spur', mauer: true },
  knochenhund: { name: 'Knochenhunde', hp: 17, speed: 4.3, dmg: 9, r: 0.42, xp: 1, masse: 1.1, farbe: '#ff3b30', schwarm: true, verhalten: 'kreist' },
  schlackling: { name: 'Schlackentropfen', hp: 66, speed: 2.5, dmg: 14, r: 0.52, xp: 2, masse: 2.4, farbe: '#ff9c1e', nachlass: 'teilt', mauer: true },
  moerser: { name: 'Mörserkröten', hp: 90, speed: 1.8, dmg: 20, r: 0.62, xp: 5, masse: 4, farbe: '#ff8a2a', verhalten: 'moerser' },
  flammgeist: { name: 'Flammgeister', hp: 52, speed: 3.0, dmg: 18, r: 0.45, xp: 3, masse: 1.3, farbe: '#ff4f1c', fliegt: true, verhalten: 'speit' },
  eisenwicht: { name: 'Eisenwichte', hp: 24, speed: 2.75, dmg: 10, r: 0.4, xp: 1, masse: 1.8, farbe: '#ff7a33', schwarm: true },
  schmiedegolem: { name: 'Schmiedegolems', hp: 310, speed: 1.75, dmg: 28, r: 0.95, xp: 11, masse: 9, farbe: '#ff6a1a', verhalten: 'furcht', mauer: true },
  // Sternenbruch
  sternling: { name: 'Sternlinge', hp: 14, speed: 3.4, dmg: 8, r: 0.38, xp: 1, masse: 0.9, farbe: '#fff3a0', schwarm: true, verhalten: 'bogen' },
  blinzler: { name: 'Blinzelkatzen', hp: 44, speed: 3.2, dmg: 16, r: 0.42, xp: 3, masse: 1.3, farbe: '#52ffd6', verhalten: 'blinzelt' },
  qualle: { name: 'Himmelsquallen', hp: 15, speed: 3.6, dmg: 8, r: 0.4, xp: 1, masse: 0.8, farbe: '#6ff0ff', fliegt: true, schwarm: true, verhalten: 'treibt' },
  strahlauge: { name: 'Strahlaugen', hp: 70, speed: 2.3, dmg: 19, r: 0.5, xp: 4, masse: 1.6, farbe: '#ff4fa3', fliegt: true, verhalten: 'strahlt' },
  spiegelwacht: { name: 'Spiegelwachen', hp: 110, speed: 2.2, dmg: 20, r: 0.55, xp: 6, masse: 5, farbe: '#8affea', verhalten: 'schildet', schild: true, wende: 1.7, mauer: true },
  leerling: { name: 'Leerlinge', hp: 17, speed: 3.7, dmg: 9, r: 0.36, xp: 1, masse: 0.9, farbe: '#ff9cf0', schwarm: true, verhalten: 'bogen' },
  sternweber: { name: 'Sternweberinnen', hp: 130, speed: 2.0, dmg: 14, r: 0.62, xp: 7, masse: 3, farbe: '#7fffe0', verhalten: 'bruetet', brut: 'leerling' },
  mondsense: { name: 'Mondsensen', hp: 120, speed: 3.1, dmg: 24, r: 0.55, xp: 6, masse: 2.4, farbe: '#9cc8ff', fliegt: true, verhalten: 'maeht' },
  // Nur in Aufträgen. fest: rührt sich nicht vom Fleck
  nachtpfahl: { name: 'Nachtpfähle', hp: 230, speed: 0, dmg: 6, r: 0.6, xp: 8, masse: 1e4, farbe: '#d25aff', verhalten: 'ruft', fest: true },
  // Kein Feind, sondern Beute: steht still, wehrt sich nicht und gibt Sternerz her
  erzader: { name: 'Erzadern', hp: 130, speed: 0, dmg: 0, r: 0.8, xp: 0, masse: 1e4, farbe: '#7fe4ff', verhalten: 'ruht', fest: true },
  dieb: { name: 'Schatzdieb', hp: 210, speed: 5.1, dmg: 0, r: 0.45, xp: 10, masse: 2, farbe: '#ffd23a', verhalten: 'flieht' },
};

/**
 * Wer in welchem der neun Level lauert. Zuerst die Schwarmart, dann die besonderen Arten; keine Art gehört zu zwei Leveln.
 * In der zweiten und dritten Nacht mischt sich gegen Ende ein Gast aus der Nacht davor darunter.
 */
export const SCHAREN = [
  ['tintling', 'flitterer', 'dornling', 'brocken'], ['russling', 'sprenger', 'glutechse'], ['sternling', 'blinzler', 'nebler'],
  ['pilzling', 'springspinne', 'spucker'], ['knochenhund', 'schlackling', 'moerser'], ['qualle', 'strahlauge', 'spiegelwacht'],
  ['kraehe', 'wurzler', 'moosriese'], ['eisenwicht', 'flammgeist', 'schmiedegolem'], ['leerling', 'mondsense', 'sternweber'],
].map((arten, nr, alle) => [arten, nr > 2 ? alle[nr - 3][2] : null]);

/** Anteil an einer Mischung: starke Arten sind selten. */
export const haeufig = (typ) => { const d = GEGNER[typ]; return d.schwarm ? 6 : Math.min(3, 7 / (d.xp + 0.6)); };

export const BOSSE = {
  grimmwurz: { name: 'Grimmwurz', titel: 'Der Wald, der nicht mehr schläft', hp: 5200, speed: 2.3, dmg: 24, r: 1.5, xp: 60, masse: 60, farbe: '#a6ff5e', muster: ['stampf', 'wurzeln', 'brut', 'ring'] },
  schlackmaul: { name: 'Schlackmaul', titel: 'Bauch voller Vulkane', hp: 13500, speed: 2.8, dmg: 30, r: 1.7, xp: 90, masse: 80, farbe: '#ff8126', muster: ['sprung', 'regen', 'faecher', 'sprung'] },
  vesper: { name: 'Vesper', titel: 'Königin der letzten Nacht', hp: 30000, speed: 3.4, dmg: 32, r: 1.1, xp: 0, masse: 50, farbe: '#ff86e0', fliegt: true, muster: ['spirale', 'schwingen', 'ring', 'brut', 'strahlen'] },
  // Nur in der Titanenjagd und in der Zugabe
  karrak: { name: 'Karrak', titel: 'Der Berg, der aufstand', titan: true, hp: 7600, speed: 2.1, dmg: 27, r: 1.75, xp: 60, masse: 90, farbe: '#5ff0ff', muster: ['felswurf', 'bebenkreuz', 'stampf', 'splitterpanzer'] },
  ysmir: { name: 'Ysmir', titel: 'Die Schlange unter den Sternen', titan: true, hp: 6400, speed: 3.6, dmg: 25, r: 1.35, xp: 60, masse: 70, farbe: '#8dff9a', muster: ['durchbruch', 'giftatem', 'umschlingen', 'spirale'] },
  korvath: { name: 'Korvath', titel: 'Schwingen des Gewitters', titan: true, hp: 6000, speed: 3.9, dmg: 25, r: 1.2, xp: 60, masse: 50, farbe: '#ffe14d', fliegt: true, muster: ['sturzflug', 'blitzgitter', 'faecher', 'wirbelstuerme'] },
};
