// Die drei Welten: Aussehen, Bewuchs, Wasserlauf und wie viele Gegner zugleich kommen (zahlen, je Eintrag aus TAKTE).
// Welche Gegner das sind, steht je Level in daten/gegner.js.
//
// boden: [Grund, zweite Fläche, Sand und Wege] · wiese: Grasfelder [unten, Spitzen] · farben: Ton je Modell, eine Farbe oder mehrere zur Auswahl.
// Regel für neue Farben: Boden ruhig und mittelhell, Laub und Gras leuchtend in einer anderen Farbe, damit Figuren und Effekte klar davor stehen.

export const STAGE_TIME = 200; // Sekunden bis zum Nachtfürsten
export const TAKTE = [0, 20, 45, 80, 115, 150]; // Sekunden, ab denen mehr Gegner und neue Arten kommen

export const WELTEN = [
  {
    id: 'wald', name: 'Glimmerwald', text: 'Hier fiel der erste Splitter. Seitdem leuchten die Pilze, und nachts läuft der Wald.',
    boss: 'grimmwurz', hpMul: 0.7, dmgMul: 0.9,
    boden: ['#3f7468', '#74b183', '#e8bd8c'], wiese: ['#c8683e', '#ff8f58', '#ffbe7c'], himmel: '#7a6a90', nebel: '#5b7f8c', sonne: '#fff0d2', licht: 1, umgebung: '#cfe2f2',
    farben: { laubbaum: ['#f2705a', '#ff8d5c', '#e85a68'], laubbaum2: ['#ff9a55', '#ffb566'], strauch: ['#d63f5c', '#f0605a', '#3f8f7c'], findling: ['#7a5a78', '#6a5272'], findling2: ['#7a5a78', '#866283'], stachelkraut: ['#ff6f8c', '#ffa04e'] }, moos: '#4f8a72',
    fluss: { farbe: ['#2a9fc0', '#7fe6e2'], tempo: 0.55, schaden: 0 },
    baeume: ['laubbaum', 'laubbaum', 'laubbaum2'], klein: ['strauch', 'strauch', 'leuchtpilz', 'stachelkraut'], bauten: ['huette', 'turmruine', 'bogen', 'huette', 'mauer', 'mauer'], blumen: true,
    schweben: '#ffd27a', blatt: '#ff8d6a',
    zahlen: [30, 72, 118, 162, 205, 255],
  },
  {
    id: 'asche', name: 'Aschegrund', text: 'Der größte Splitter schlug bis ins Herz der Berge. Es blutet noch.',
    boss: 'schlackmaul', hpMul: 1.05, dmgMul: 1,
    boden: ['#594a5e', '#86697a', '#c4957f'], wiese: ['#96283a', '#ee4a34', '#ff8a4a'], himmel: '#6a3a52', nebel: '#6e4658', sonne: '#ffe0c0', licht: 0.98, umgebung: '#e6cfe0',
    farben: { laubbaum: ['#c22f3e', '#e0492f'], laubbaum2: ['#8f2a48', '#b8323c'], strauch: ['#e0492f', '#a02a48', '#ff7a3a'], findling: ['#4a3c50', '#574459'], findling2: ['#4a3c50', '#3e3346'], stachelkraut: ['#ff5a3a', '#ffb04a'] }, moos: '#9a7684',
    fluss: { farbe: ['#b8300e', '#ff9a30'], tempo: 0.7, schaden: 10, glut: true },
    baeume: ['laubbaum', 'baum_tot', 'laubbaum2', 'baum_tot'], klein: ['strauch', 'stachelkraut', 'basalt', 'lavaschlot', 'rippen'], bauten: ['schmiede', 'schmiede', 'mauer', 'bogen', 'turmruine', 'mauer'],
    schweben: '#ff8a3a', blatt: '#ff6a3a',
    zahlen: [75, 136, 192, 236, 286, 330],
  },
  {
    id: 'sterne', name: 'Sternenbruch', text: 'Wo die Sonne zerbrach, steht die Zeit still. Hier wartet die Königin.',
    boss: 'vesper', hpMul: 1.6, dmgMul: 1.15,
    boden: ['#5356a4', '#7b74cc', '#bfa8e0'], wiese: ['#3492b8', '#48d4e2', '#a8fff0'], himmel: '#4a3a86', nebel: '#5a54a0', sonne: '#fbeaff', licht: 0.95, umgebung: '#d2d0ff',
    farben: { laubbaum: ['#e05ac0', '#f27ad0'], laubbaum2: ['#ff8ac8', '#c04ad0'], strauch: ['#ff7ac0', '#8a4ae0', '#3fc0d8'], findling: ['#4c4688', '#5a4f98'], findling2: ['#4c4688', '#3f3a78'], stachelkraut: ['#3fe0e8', '#ff9ae0'] }, moos: '#8a80d0', wesen: 1.4, // die dunklen Nachtwesen aufhellen, damit sie vor dem Blau zu sehen sind
    fluss: { farbe: ['#5a3cc8', '#b49aff'], tempo: 0.5, schaden: 0, sterne: true },
    baeume: ['laubbaum', 'kristallbaum', 'laubbaum2', 'kristallbaum'], klein: ['strauch', 'kristallgruppe', 'stachelkraut', 'monolith', 'schwebestein'], bauten: ['tempel', 'sternwarte', 'bogen', 'tempel', 'mauer', 'sternwarte'], blumen: true,
    schweben: '#d8a8ff', blatt: '#ff9ae0',
    zahlen: [112, 186, 248, 304, 352, 392],
  },
];
