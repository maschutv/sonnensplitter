// Aufträge während eines Laufs: Texte für Anzeige und Ansage. Der Ablauf steht in spiel/auftrag.js.
// ziel: Wort am Wegweiser (heim: sobald das Irrlicht folgt). dauer: Sekunden, die man hat (schuetzen: so lange muss der Keim überstehen).

export const AUFTRAEGE = {
  schuetzen: { name: 'Beschütze den Sonnenkeim', text: 'Halte die Gegner fern, bis er aufblüht', wartet: 'Geh zum Sonnenkeim', ziel: 'Sonnenkeim', dauer: 22 },
  pfaehle: { name: 'Reiße die Nachtpfähle nieder', text: 'Drei Pfähle rufen immer neue Gegner', ziel: 'Nachtpfahl', dauer: 55 },
  geleit: { name: 'Bring das Irrlicht heim', text: 'Es folgt seinem Weg nur, solange du nah bist', ziel: 'Irrlicht', heim: 'Heimweg', dauer: 50 },
  dieb: { name: 'Fang den Schatzdieb', text: 'Er ist schnell, also schneide ihm den Weg ab', ziel: 'Schatzdieb', dauer: 32 },
  ei: { name: 'Brüte das Sternenei aus', text: 'Besiege Gegner in seinem Kreis, ihr Licht wärmt es', ziel: 'Sternenei', dauer: 55, kreis: 7 },
};
