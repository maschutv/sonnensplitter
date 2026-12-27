// Erfolge: Ziele über alle Läufe hinweg. wert(stand) liefert den Fortschritt, ab `ziel` ist der Erfolg geschafft.
// lohn: Sonnenstaub für jeden Helden. symbol: [Art, Kennung] wie in ui/symbole.js.

import { HELDEN } from './helden.js';
import { LEVEL } from './modi.js';
import { KRAEFTE } from './kraefte.js';
import { BEGLEITER } from './begleiter.js';

/** Anzahl gesetzter Bits: gemerkt wird, welche Helden gesiegt haben und welche Kräfte schon da waren. */
const anzahl = (bits) => { let n = 0; for (; bits; bits >>= 1) n += bits & 1; return n; };

/** Je Held: wie viele Waffen er dazugeschmiedet hat. */
const geschmiedet = (s) => Object.values(s.schrein).map(({ waffen }) => waffen.slice(1).filter(Boolean).length);

export const ERFOLGE = [
  { id: 'erstes', name: 'Erster Sonnenstrahl', text: 'Schaffe ein Level', ziel: 1, lohn: 30, wert: (s) => s.level, symbol: ['relikt', 'zweitesonne'] },
  { id: 'alleLevel', name: 'Sonnenaufgang', text: 'Schaffe alle neun Level', ziel: LEVEL.length, lohn: 150, wert: (s) => s.level, symbol: ['faehigkeit', 'lanze'] },
  { id: 'alleHelden', name: 'Vier für die Sonne', text: 'Gewinne mit jedem Helden', ziel: HELDEN.length, lohn: 100, wert: (s) => anzahl(s.taten.sieger), symbol: ['passiv', 'herz'] },
  { id: 'fuersten', name: 'Fürstenfall', text: 'Besiege 10 Nachtfürsten', ziel: 10, lohn: 80, wert: (s) => s.taten.fuersten, symbol: ['relikt', 'donnerherz'] },
  { id: 'tausend', name: 'Nachtputz', text: 'Besiege 1.000 Gegner', ziel: 1000, lohn: 30, wert: (s) => s.taten.kills, symbol: ['faehigkeit', 'klingen'] },
  { id: 'zehntausend', name: 'Lichtermeer', text: 'Besiege 10.000 Gegner', ziel: 10000, lohn: 80, wert: (s) => s.taten.kills, symbol: ['faehigkeit', 'meteor'] },
  { id: 'fuenfzigtausend', name: 'Ende der Finsternis', text: 'Besiege 50.000 Gegner', ziel: 50000, lohn: 150, wert: (s) => s.taten.kills, symbol: ['faehigkeit', 'sturm'] },
  { id: 'rausch', name: 'Nicht zu bremsen', text: 'Besiege 400 Gegner in Folge', ziel: 400, lohn: 60, wert: (s) => s.taten.rausch, symbol: ['relikt', 'siegesrausch'] },
  { id: 'alphas', name: 'Alphajäger', text: 'Besiege 25 Alphawesen', ziel: 25, lohn: 60, wert: (s) => s.taten.alphas, symbol: ['relikt', 'blutmond'] },
  { id: 'sterne', name: 'Sternenfänger', text: 'Fange 15 Sternschnuppen', ziel: 15, lohn: 60, wert: (s) => s.taten.sterne, symbol: ['relikt', 'sternfreund'] },
  { id: 'kraefte', name: 'Himmelsläufer', text: 'Erlebe alle vier Sternenkräfte', ziel: KRAEFTE.length - 1, lohn: 40, wert: (s) => anzahl(s.taten.kraefte), symbol: ['faehigkeit', 'funken'] },
  { id: 'auftraege', name: 'Treue Seele', text: 'Erfülle 15 Aufträge', ziel: 15, lohn: 60, wert: (s) => s.taten.auftraege, symbol: ['faehigkeit', 'irrlicht'] },
  { id: 'stufe', name: 'Über sich hinaus', text: 'Erreiche in einem Lauf Stufe 25', ziel: 25, lohn: 80, wert: (s) => s.taten.stufe, symbol: ['passiv', 'gier'] },
  { id: 'endlos', name: 'Lange Nacht', text: 'Erreiche in der Endlosen Nacht Welle 15', ziel: 15, lohn: 80, wert: (s) => Math.max(...s.beste.endlos), symbol: ['faehigkeit', 'sichel'] },
  { id: 'wacht', name: 'Makelloser Kristall', text: 'Gewinne die Sonnenwacht mit 80 % Kristall', ziel: 80, lohn: 100, wert: (s) => Math.max(...s.beste.wacht), symbol: ['passiv', 'schild'] },
  { id: 'jagd', name: 'Jagdmeister', text: 'Gewinne die Fürstenjagd', ziel: 1, lohn: 100, wert: (s) => (s.beste.jagd || s.beste.jagdAlt ? 1 : 0), symbol: ['faehigkeit', 'hammer'] },
  { id: 'zucht', name: 'Großgezogen', text: 'Bringe einen Begleiter bis zur dritten Gestalt', ziel: 1, lohn: 60, wert: (s) => anzahl(s.taten.tiere), symbol: ['begleiter', 'glutfuchs.3'] },
  { id: 'alleTiere', name: 'Bunte Schar', text: 'Ziehe alle drei Begleiter groß', ziel: BEGLEITER.length - 1, lohn: 100, wert: (s) => anzahl(s.taten.tiere), symbol: ['ei', ''] },
  { id: 'buende', name: 'Vereinte Kräfte', text: 'Schließe 10 Bündnisse', ziel: 10, lohn: 60, wert: (s) => s.taten.buende, symbol: ['faehigkeit', 'blitz'] },
  { id: 'pakte', name: 'Freund der Finsternis', text: 'Gewinne mit vier Nachtpakten zugleich', ziel: 4, lohn: 150, wert: (s) => s.taten.pakte, symbol: ['faehigkeit', 'echo'] },
  { id: 'schmied', name: 'Neues Eisen', text: 'Schmiede eine Waffe', ziel: 1, lohn: 30, wert: (s) => Math.max(...geschmiedet(s)), symbol: ['waffe', 'bram.1'] },
  { id: 'arsenal', name: 'Volle Waffenkammer', text: 'Schmiede mit jedem Helden eine Waffe', ziel: HELDEN.length, lohn: 120, wert: (s) => geschmiedet(s).filter((n) => n > 0).length, symbol: ['waffe', 'liss.1'] },
  { id: 'titanen', name: 'Riesentöter', text: 'Gewinne die Titanenjagd', ziel: 1, lohn: 120, wert: (s) => (s.beste.titan ? 1 : 0), symbol: ['waffe', 'bram.2'] },
  { id: 'zugabe', name: 'Noch nicht genug', text: 'Halte drei Minuten Zugabe durch', ziel: 180, lohn: 80, wert: (s) => s.beste.zugabe, symbol: ['waffe', 'tikk.2'] },
];
