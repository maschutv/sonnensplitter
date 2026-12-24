// Die drei Welten: Aussehen, Bewuchs, Wasserlauf und Gegnermischung.
// wellen: [ab Sekunde, { gegner: anteil }, gegner gleichzeitig]

export const STAGE_TIME = 200; // Sekunden bis zum Nachtfürsten

export const WELTEN = [
  {
    id: 'wald', name: 'Glimmerwald', text: 'Hier fiel der erste Splitter. Seitdem leuchten die Pilze, und nachts läuft der Wald.',
    boss: 'grimmwurz', hpMul: 1, dmgMul: 1,
    boden: ['#2b6a4c', '#55a063', '#7d6850'], gras: ['#4fb47a', '#b4ea86'], himmel: '#16324a', nebel: '#1c4256', sonne: '#bcd8ff', licht: 1.5, umgebung: '#6fa8c8',
    fluss: { farbe: ['#0f5a78', '#45d6d8'], tempo: 0.55, schaden: 0 },
    baeume: ['baum_rund', 'baum_hoch', 'baum_rund'], klein: ['busch', 'fels', 'leuchtpilz', 'busch'], bauten: ['huette', 'turmruine', 'bogen', 'huette', 'mauer', 'mauer'], halme: ['grasbueschel', 'blume'],
    schweben: '#ffe27a',
    wellen: [[0, { tintling: 1 }, 24], [18, { tintling: 5, flitterer: 1 }, 58], [45, { tintling: 6, flitterer: 2, dornling: 1 }, 95], [80, { tintling: 6, flitterer: 3, spucker: 1.2, dornling: 1 }, 130],
      [115, { tintling: 6, sprenger: 1.5, dornling: 1.4, spucker: 1 }, 165], [150, { tintling: 8, flitterer: 4, brocken: 0.35, sprenger: 1.5, spucker: 1 }, 205]],
  },
  {
    id: 'asche', name: 'Aschegrund', text: 'Der größte Splitter schlug bis ins Herz der Berge. Es blutet noch.',
    boss: 'schlackmaul', hpMul: 2.1, dmgMul: 1.35,
    boden: ['#6a4f5e', '#94747a', '#6e4c40'], gras: ['#a8583c', '#ff9a4a'], himmel: '#2c1826', nebel: '#4a2430', sonne: '#ffd0a8', licht: 1.45, umgebung: '#a07a90',
    fluss: { farbe: ['#c8380e', '#ffb23a'], tempo: 0.7, schaden: 10, glut: true },
    baeume: ['baum_tot', 'basalt', 'baum_tot'], klein: ['fels', 'basalt', 'lavaschlot', 'rippen'], bauten: ['schmiede', 'schmiede', 'mauer', 'bogen', 'turmruine', 'mauer'], halme: ['grasbueschel'],
    schweben: '#ff8a3a',
    wellen: [[0, { tintling: 4, sprenger: 1 }, 60], [25, { tintling: 5, sprenger: 1.5, dornling: 1.5 }, 110], [60, { dornling: 2, tintling: 6, spucker: 1.6, flitterer: 2 }, 155], [100, { tintling: 6, brocken: 0.6, sprenger: 2, nebler: 0.4 }, 190],
      [140, { tintling: 8, dornling: 3, brocken: 0.6, sprenger: 2.5, nebler: 0.6 }, 230], [175, { tintling: 9, flitterer: 4, dornling: 3, brocken: 0.8, spucker: 1.5 }, 265]],
  },
  {
    id: 'sterne', name: 'Sternenbruch', text: 'Wo die Sonne zerbrach, steht die Zeit still. Hier wartet die Königin.',
    boss: 'vesper', hpMul: 4.6, dmgMul: 1.75,
    boden: ['#2c2a5e', '#4a4488', '#6e659c'], gras: ['#8a6ad8', '#f0a0e8'], himmel: '#141238', nebel: '#2c2660', sonne: '#e0d0ff', licht: 1.25, umgebung: '#8f84d8',
    fluss: { farbe: ['#1c1a5a', '#a07aff'], tempo: 0.5, schaden: 0, sterne: true },
    baeume: ['kristallbaum', 'kristallgruppe', 'kristallbaum'], klein: ['kristallgruppe', 'monolith', 'fels', 'schwebestein'], bauten: ['tempel', 'sternwarte', 'bogen', 'tempel', 'mauer', 'sternwarte'], halme: ['grasbueschel', 'blume'],
    schweben: '#d8a8ff',
    wellen: [[0, { tintling: 4, flitterer: 3 }, 90], [25, { flitterer: 5, tintling: 5, nebler: 0.8 }, 150], [60, { tintling: 6, spucker: 2, nebler: 1, dornling: 2 }, 200], [100, { brocken: 1.2, sprenger: 3, tintling: 7, nebler: 0.8 }, 245],
      [140, { flitterer: 7, dornling: 3, brocken: 1, nebler: 1.4, tintling: 6 }, 285], [175, { tintling: 9, flitterer: 5, brocken: 1.5, sprenger: 3, nebler: 1.4, dornling: 3 }, 320]],
  },
];
