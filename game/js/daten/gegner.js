// Nachtgeschöpfe und Nachtfürsten. Längen in Metern, Tempo in m/s.

export const GEGNER = {
  tintling: { hp: 15, speed: 3.3, dmg: 8, r: 0.36, xp: 1, masse: 1, farbe: '#7ef0ff' },
  flitterer: { hp: 11, speed: 5.0, dmg: 7, r: 0.38, xp: 1, masse: 0.7, farbe: '#ff6fd0', fliegt: true, verhalten: 'bogen' },
  dornling: { hp: 62, speed: 2.9, dmg: 16, r: 0.55, xp: 3, masse: 2.4, farbe: '#ffa03d', verhalten: 'sturm' },
  spucker: { hp: 38, speed: 2.3, dmg: 11, r: 0.45, xp: 2, masse: 1.4, farbe: '#d6ff4a', verhalten: 'schuetze' },
  sprenger: { hp: 26, speed: 4.5, dmg: 24, r: 0.42, xp: 2, masse: 1, farbe: '#ff7a2a', verhalten: 'sprengen' },
  brocken: { hp: 280, speed: 1.75, dmg: 28, r: 0.95, xp: 10, masse: 8, farbe: '#59e6ff', verhalten: 'stampfer' },
  nebler: { hp: 95, speed: 2.1, dmg: 11, r: 0.5, xp: 5, masse: 1.6, farbe: '#b68cff', fliegt: true, verhalten: 'ringe' },
};

export const BOSSE = {
  grimmwurz: { name: 'Grimmwurz', titel: 'Der Wald, der nicht mehr schläft', hp: 5200, speed: 2.3, dmg: 24, r: 1.5, xp: 60, masse: 60, farbe: '#a6ff5e', muster: ['stampf', 'wurzeln', 'brut', 'ring'] },
  schlackmaul: { name: 'Schlackmaul', titel: 'Bauch voller Vulkane', hp: 13500, speed: 2.8, dmg: 30, r: 1.7, xp: 90, masse: 80, farbe: '#ff8126', muster: ['sprung', 'regen', 'faecher', 'sprung'] },
  vesper: { name: 'Vesper', titel: 'Königin der letzten Nacht', hp: 30000, speed: 3.4, dmg: 32, r: 1.1, xp: 0, masse: 50, farbe: '#ff86e0', muster: ['spirale', 'schwingen', 'ring', 'brut', 'strahlen'] },
};
