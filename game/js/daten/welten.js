// Die drei Welten: Aussehen, Bewuchs, Wasserlauf und wie viele Gegner zugleich kommen (zahlen, je Eintrag aus TAKTE).
// Welche Gegner das sind, steht je Level in daten/gegner.js.

export const STAGE_TIME = 200; // Sekunden bis zum Nachtfürsten
export const TAKTE = [0, 20, 45, 80, 115, 150]; // Sekunden, ab denen mehr Gegner und neue Arten kommen

export const WELTEN = [
  {
    id: 'wald', name: 'Glimmerwald', text: 'Hier fiel der erste Splitter. Seitdem leuchten die Pilze, und nachts läuft der Wald.',
    boss: 'grimmwurz', hpMul: 0.7, dmgMul: 0.9,
    boden: ['#2b6a4c', '#55a063', '#7d6850'], gras: ['#4fb47a', '#b4ea86'], himmel: '#16324a', nebel: '#1c4256', sonne: '#bcd8ff', licht: 1.5, umgebung: '#6fa8c8',
    fluss: { farbe: ['#0f5a78', '#45d6d8'], tempo: 0.55, schaden: 0 },
    baeume: ['baum_rund', 'baum_hoch', 'baum_rund'], klein: ['busch', 'fels', 'leuchtpilz', 'busch'], bauten: ['huette', 'turmruine', 'bogen', 'huette', 'mauer', 'mauer'], halme: ['grasbueschel', 'blume'],
    schweben: '#ffe27a',
    zahlen: [24, 58, 95, 130, 165, 205],
  },
  {
    id: 'asche', name: 'Aschegrund', text: 'Der größte Splitter schlug bis ins Herz der Berge. Es blutet noch.',
    boss: 'schlackmaul', hpMul: 1.05, dmgMul: 1,
    boden: ['#6a4f5e', '#94747a', '#6e4c40'], gras: ['#a8583c', '#ff9a4a'], himmel: '#2c1826', nebel: '#4a2430', sonne: '#ffd0a8', licht: 1.45, umgebung: '#a07a90',
    fluss: { farbe: ['#c8380e', '#ffb23a'], tempo: 0.7, schaden: 10, glut: true },
    baeume: ['baum_tot', 'basalt', 'baum_tot'], klein: ['fels', 'basalt', 'lavaschlot', 'rippen'], bauten: ['schmiede', 'schmiede', 'mauer', 'bogen', 'turmruine', 'mauer'], halme: ['grasbueschel'],
    schweben: '#ff8a3a',
    zahlen: [60, 110, 155, 190, 230, 265],
  },
  {
    id: 'sterne', name: 'Sternenbruch', text: 'Wo die Sonne zerbrach, steht die Zeit still. Hier wartet die Königin.',
    boss: 'vesper', hpMul: 1.6, dmgMul: 1.15,
    boden: ['#2c2a5e', '#4a4488', '#6e659c'], gras: ['#8a6ad8', '#f0a0e8'], himmel: '#141238', nebel: '#2c2660', sonne: '#e0d0ff', licht: 1.25, umgebung: '#8f84d8',
    fluss: { farbe: ['#1c1a5a', '#a07aff'], tempo: 0.5, schaden: 0, sterne: true },
    baeume: ['kristallbaum', 'kristallgruppe', 'kristallbaum'], klein: ['kristallgruppe', 'monolith', 'fels', 'schwebestein'], bauten: ['tempel', 'sternwarte', 'bogen', 'tempel', 'mauer', 'sternwarte'], halme: ['grasbueschel', 'blume'],
    schweben: '#d8a8ff',
    zahlen: [90, 150, 200, 245, 285, 320],
  },
];
