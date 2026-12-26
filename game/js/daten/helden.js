// Die vier Helden: Werte, Grundangriff und eigene Fähigkeiten.
// Die Wirkung der Angriffe steht in spiel/held.js unter derselben Kennung.

export const HELDEN = [
  {
    id: 'bram', name: 'Bram Kohlenfaust', rolle: 'Glutschmied', farbe: '#ff8a2e',
    text: 'Trägt die letzte Esse in der Brust. Schlägt weite Kreise und steckt viel ein.',
    hp: 150, speed: 5.7, armor: 3, sterne: { Wucht: 5, Tempo: 2, Zähigkeit: 5 },
    angriff: { name: 'Hammerschwung', text: 'Weite Rundschläge. Jeder dritte Schlag lässt den Boden beben.' },
    q: { name: 'Glutsturz', text: 'Springt in Laufrichtung, im Stand zum Mauszeiger, und schlägt einen brennenden Krater.', cd: 7 },
    r: { name: 'Esse der Sonne', text: '7 Sekunden lang Riesenhammer, Feuerspur und halber Schaden.' },
  },
  {
    id: 'liss', name: 'Liss Windspiel', rolle: 'Klingentänzerin', farbe: '#4ff2e0',
    text: 'Schneller als ihr eigener Schatten. Wer stehen bleibt, ist längst zerschnitten.',
    hp: 95, speed: 7.0, armor: 0, crit: 0.1, sterne: { Wucht: 3, Tempo: 5, Zähigkeit: 2 },
    angriff: { name: 'Doppelsichel', text: 'Schnelle Schnitte, die Windklingen nach vorn schleudern.' },
    q: { name: 'Schwalbenflug', text: 'Schießt durch die Gegner und schneidet alles auf dem Weg. Kills verkürzen die Abklingzeit.', cd: 5 },
    r: { name: 'Tausend Schnitte', text: 'Springt unverwundbar von Gegner zu Gegner.' },
  },
  {
    id: 'oona', name: 'Oona Moosmantel', rolle: 'Kräuterhexe', farbe: '#b8f04a',
    text: 'Pflanzt Gärten auf dem Schlachtfeld. Ihre Sporen wachsen, wo Feinde fallen.',
    hp: 110, speed: 5.9, armor: 1, regen: 0.6, sterne: { Wucht: 3, Tempo: 3, Zähigkeit: 4 },
    angriff: { name: 'Sporenwurf', text: 'Platzende Sporenkapseln, die Gegner vergiften.' },
    q: { name: 'Wurzelgriff', text: 'Wurzeln brechen am Ziel hervor und halten alles fest.', cd: 8 },
    r: { name: 'Waldherz', text: 'Eine Riesenblüte wächst, heilt dich und schleudert Dornen.' },
  },
  {
    id: 'tikk', name: 'Tikk', rolle: 'Uhrwerk-Automat', farbe: '#58d8ff',
    text: 'Wird jeden Morgen aufgezogen. Niemand weiß mehr, von wem.',
    hp: 115, speed: 6.1, armor: 2, sterne: { Wucht: 4, Tempo: 4, Zähigkeit: 3 },
    angriff: { name: 'Spulenkanone', text: 'Schnellfeuer aus Blitzbolzen, die einen Gegner durchschlagen und auf Nachbarn überspringen.' },
    q: { name: 'Magnetfalle', text: 'Zieht Gegner in einen Punkt und entlädt sich.', cd: 8 },
    r: { name: 'Überladung', text: '7 Sekunden lang schlagen ringsum Blitze ein.' },
  },
];
