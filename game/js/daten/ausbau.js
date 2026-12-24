// Fähigkeiten, Passive und dauerhafte Verbesserungen. Welcher Held was lernen kann, steht in baum.js.
// Werte je Stufe stehen als Liste [Stufe 1 .. 5]; die Wirkung steht in spiel/faehigkeiten.js.

export const MAX_STUFE = 5;

export const FAEHIGKEITEN = {
  funken: { name: 'Funkenflug', farbe: '#ff9a3c', text: 'Zielsuchende Funken jagen Gegner.', cd: [1.5, 1.4, 1.3, 1.2, 1.1], dmg: [13, 16, 20, 25, 31], n: [2, 3, 3, 4, 5], passiv: 'vielfalt', evo: 'Sternenschwarm', evoText: 'Doppelt so viele Funken, die beim Aufprall zerplatzen.' },
  blitz: { name: 'Kettenblitz', farbe: '#6fdcff', text: 'Ein Blitz springt von Gegner zu Gegner.', cd: [2.2, 2.1, 1.9, 1.8, 1.6], dmg: [22, 27, 34, 42, 52], n: [4, 5, 6, 7, 9], passiv: 'eile', evo: 'Donnerkrone', evoText: 'Jeder Sprung kann sich gabeln, und jeder Treffer lässt Funken schlagen.' },
  klingen: { name: 'Klingenkranz', farbe: '#ffd45a', text: 'Klingen kreisen um dich.', cd: [0, 0, 0, 0, 0], dmg: [12, 15, 19, 24, 30], n: [2, 3, 3, 4, 5], passiv: 'weite', evo: 'Sägesonne', evoText: 'Ein zweiter, weiter Ring kreist gegenläufig.' },
  lanze: { name: 'Sonnenlanze', farbe: '#fff08a', text: 'Ein Lichtstrahl durchbohrt alles in einer Linie.', cd: [2.8, 2.6, 2.4, 2.2, 2.0], dmg: [38, 48, 60, 75, 95], n: [1, 1, 1, 2, 2], passiv: 'kraft', evo: 'Zenitstrahl', evoText: 'Der Strahl bleibt stehen und schwenkt durch die Reihen.' },
  meteor: { name: 'Meteor', farbe: '#ff6a3a', text: 'Brennende Brocken stürzen auf Gegnergruppen.', cd: [3.4, 3.2, 3.0, 2.8, 2.5], dmg: [48, 60, 74, 92, 115], n: [1, 1, 2, 2, 3], passiv: 'dauer', evo: 'Himmelssturz', evoText: 'Jeder Meteor hinterlässt ein Flammenmeer und reißt Splitter los.' },
  frost: { name: 'Kältespule', farbe: '#9fe8ff', text: 'Eisiger Dampf schießt aus allen Ventilen und bremst alles ringsum.', cd: [3.6, 3.4, 3.2, 3.0, 2.7], dmg: [22, 28, 35, 44, 55], n: [1, 1, 1, 1, 1], passiv: 'schild', evo: 'Ewiger Winter', evoText: 'Die Welle friert Gegner ein. Gefrorene zerspringen beim Tod.' },
  dornen: { name: 'Dornensaat', farbe: '#a8f05a', text: 'Dornen brechen in einer Linie aus dem Boden.', cd: [2.6, 2.5, 2.3, 2.2, 2.0], dmg: [26, 33, 41, 51, 64], n: [5, 6, 7, 8, 9], passiv: 'moos', evo: 'Weltwurzel', evoText: 'Die Dornen laufen in vier Richtungen.' },
  sichel: { name: 'Mondsichel', farbe: '#dfe8ff', text: 'Fliegt hinaus und kehrt zurück, trifft beide Male.', cd: [2.4, 2.3, 2.1, 2.0, 1.8], dmg: [20, 25, 32, 40, 50], n: [1, 2, 2, 3, 3], passiv: 'fluss', evo: 'Vollmond', evoText: 'Riesige Sicheln, die auf dem Rückweg doppelt treffen.' },
  sporen: { name: 'Sporenwolke', farbe: '#d0ff5a', text: 'Giftwolken wachsen unter den Gegnern.', cd: [3.2, 3.0, 2.8, 2.6, 2.4], dmg: [9, 11, 14, 18, 23], n: [1, 2, 2, 3, 3], passiv: 'dauer', evo: 'Pestgarten', evoText: 'Wer im Gift stirbt, lässt eine neue Wolke sprießen.' },
  sturm: { name: 'Wirbelsturm', farbe: '#5ff0c8', text: 'Ein Sturm zieht umher und reißt Gegner mit.', cd: [5.0, 4.8, 4.5, 4.2, 3.8], dmg: [11, 14, 17, 22, 28], n: [1, 1, 2, 2, 2], passiv: 'sog', evo: 'Zyklon', evoText: 'Ein riesiger Sturm folgt dir dauerhaft.' },
  minen: { name: 'Splitterminen', farbe: '#ff7ae0', text: 'Kristallminen explodieren bei Berührung.', cd: [2.2, 2.1, 2.0, 1.8, 1.6], dmg: [40, 50, 63, 79, 99], n: [1, 2, 2, 3, 3], passiv: 'gier', evo: 'Kettenreaktion', evoText: 'Jede Explosion schleudert drei Splitter, die weitere Minen legen.' },
  irrlicht: { name: 'Irrlicht', farbe: '#bfe4ff', text: 'Ein Begleiter schießt auf Gegner in der Nähe.', cd: [0.62, 0.58, 0.54, 0.5, 0.45], dmg: [10, 13, 16, 20, 25], n: [1, 1, 2, 2, 3], passiv: 'herz', evo: 'Irrlichtchor', evoText: 'Die Lichter feuern Salven und heilen dich mit jedem zehnten Kill.' },
  spalte: { name: 'Glutspalte', farbe: '#ff7a2a', text: 'Der Boden reißt auf, Lava brennt entlang der Spalte.', cd: [3.4, 3.2, 3.0, 2.8, 2.5], dmg: [26, 33, 41, 51, 64], n: [5, 6, 7, 8, 9], passiv: 'schild', evo: 'Höllenschlund', evoText: 'Drei Spalten reißen auf, und an ihren Enden bricht die Erde aus.' },
  hammer: { name: 'Springhammer', farbe: '#ffb04a', text: 'Ein Wurfhammer springt von Gegner zu Gegner.', cd: [3.0, 2.8, 2.6, 2.4, 2.1], dmg: [28, 35, 44, 55, 68], n: [1, 1, 2, 2, 3], passiv: 'herz', evo: 'Donnerhammer', evoText: 'Springt doppelt so weit, und jeder Aufschlag lässt den Boden beben.' },
  federn: { name: 'Federfächer', farbe: '#7ff7e6', text: 'Klingenfedern fliegen gefächert nach vorn und durchbohren alles.', cd: [1.7, 1.6, 1.5, 1.4, 1.2], dmg: [14, 18, 22, 28, 35], n: [3, 4, 5, 6, 7], passiv: 'glueck', evo: 'Federsturm', evoText: 'Die Federn fliegen in alle Richtungen zugleich.' },
  echo: { name: 'Schattentanz', farbe: '#58c8ff', text: 'Dein Schatten läuft dir nach und zerschneidet, was dich verfolgt.', cd: [1.15, 1.08, 1.0, 0.92, 0.82], dmg: [24, 30, 38, 47, 59], n: [1, 1, 2, 2, 3], passiv: 'eile', evo: 'Schattenreigen', evoText: 'Zwei Schatten mehr, und jeder schleudert eine Klinge.' },
  pilz: { name: 'Lockpilz', farbe: '#ff7a8a', text: 'Ein Pilz lockt Gegner an und platzt.', cd: [4.6, 4.4, 4.1, 3.8, 3.4], dmg: [58, 72, 90, 112, 140], n: [1, 1, 2, 2, 3], passiv: 'weite', evo: 'Mutterpilz', evoText: 'Beim Platzen wachsen drei kleine Pilze nach, die ebenfalls platzen.' },
  ranken: { name: 'Saugranken', farbe: '#7de05a', text: 'Ranken packen die nächsten Gegner und saugen dir Leben zu.', cd: [1.9, 1.8, 1.7, 1.55, 1.4], dmg: [20, 25, 31, 39, 49], n: [2, 3, 4, 5, 6], passiv: 'kraft', evo: 'Würgewald', evoText: 'Die Ranken wachsen weiter zu den Nachbarn und halten alle fest.' },
  turm: { name: 'Geschützturm', farbe: '#ffc86a', text: 'Baut einen kleinen Turm, der selbst schießt.', cd: [7.5, 7.2, 6.8, 6.4, 5.8], dmg: [12, 15, 19, 24, 30], n: [1, 1, 1, 2, 2], passiv: 'vielfalt', evo: 'Bollwerk', evoText: 'Die Türme feuern doppelt so schnell, und ihre Bolzen springen über.' },
  zahnrad: { name: 'Zahnradsäge', farbe: '#ffd98a', text: 'Rollende Zahnräder prallen von Gegner zu Gegner.', cd: [2.6, 2.5, 2.3, 2.1, 1.9], dmg: [21, 26, 33, 41, 51], n: [1, 2, 2, 3, 3], passiv: 'kraft', evo: 'Räderwerk', evoText: 'Beim ersten Aufprall wird aus jedem Zahnrad ein Paar, und keines bleibt stehen.' },
};

export const PASSIVE = {
  kraft: { name: 'Steinfaust', farbe: '#ff9a5a', text: '+12 % Schaden', stat: 'dmg', wert: 0.12 },
  eile: { name: 'Sandglas', farbe: '#ffd45a', text: '−7 % Abklingzeit', stat: 'cd', wert: 0.07 },
  weite: { name: 'Wellenschlag', farbe: '#7ae0ff', text: '+12 % Flächengröße', stat: 'area', wert: 0.12 },
  vielfalt: { name: 'Dreisaat', farbe: '#ffe08a', text: '+1 Geschoss je 2 Stufen, +5 % Schaden', stat: 'count', wert: 0.5, zusatz: ['dmg', 0.05] },
  fluss: { name: 'Windschuh', farbe: '#a8f0ff', text: '+8 % Lauftempo', stat: 'speed', wert: 0.08 },
  herz: { name: 'Kristallherz', farbe: '#ff6a80', text: '+20 % Leben', stat: 'hp', wert: 0.2 },
  moos: { name: 'Tautropfen', farbe: '#9af07a', text: '+0,7 Leben je Sekunde', stat: 'regen', wert: 0.7 },
  glueck: { name: 'Lichtklee', farbe: '#d8ff7a', text: '+6 % kritische Treffer', stat: 'crit', wert: 0.06 },
  sog: { name: 'Mahlstrom', farbe: '#8aa8ff', text: '+35 % Sammelreichweite', stat: 'magnet', wert: 0.35 },
  schild: { name: 'Sonnenschild', farbe: '#e8b06a', text: '+2 Rüstung', stat: 'armor', wert: 2 },
  dauer: { name: 'Ewige Kerze', farbe: '#ffc87a', text: '+15 % Wirkdauer', stat: 'dur', wert: 0.15 },
  gier: { name: 'Sternkunde', farbe: '#c8a8ff', text: '+10 % Erfahrung', stat: 'xp', wert: 0.1 },
};

// Zwischen den Läufen mit Sonnenstaub gekauft.
export const DAUERHAFT = {
  kraft: { name: 'Glut', text: '+4 % Schaden', stat: 'dmg', wert: 0.04, max: 6, preis: 60 },
  leben: { name: 'Kern', text: '+6 % Leben', stat: 'hp', wert: 0.06, max: 6, preis: 50 },
  eile: { name: 'Takt', text: '−2 % Abklingzeit', stat: 'cd', wert: 0.02, max: 5, preis: 80 },
  tempo: { name: 'Schritt', text: '+2 % Lauftempo', stat: 'speed', wert: 0.02, max: 4, preis: 70 },
  panzer: { name: 'Schale', text: '+1 Rüstung', stat: 'armor', wert: 1, max: 4, preis: 90 },
  lehre: { name: 'Lehre', text: '+4 % Erfahrung', stat: 'xp', wert: 0.04, max: 5, preis: 70 },
  sprung: { name: 'Atem', text: '+1 Ausweichrolle', stat: 'dash', wert: 1, max: 1, preis: 300 },
  wahl: { name: 'Blick', text: '+1 neu mischen pro Lauf', stat: 'reroll', wert: 1, max: 4, preis: 60 },
};
