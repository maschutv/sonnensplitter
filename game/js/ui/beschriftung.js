// Name, Text, Farbe und Symbol zu allem, was im Fertigkeitenbaum steht. Karten, Baumansicht und Bilanz nutzen dieselben Angaben.

import { FAEHIGKEITEN, PASSIVE } from '../daten/ausbau.js';
import { BAUM } from '../daten/baum.js';
import { BUENDE } from '../daten/buende.js';
import { WAFFEN } from '../daten/waffen.js';

/** Äste, die jeder Held hat: Grundangriff, Q und R. */
export const STAMM = ['held', 'q', 'r'];
const ZUWACHS = { held: 'Deutlich mehr Schaden.', q: '20 % mehr Schaden, 7 % kürzere Abklingzeit.', r: '12 % mehr Schaden, 8 % längere Dauer.' };

/** Symbol des Grundangriffs: Die erste Waffe hat ihr gemaltes Bild, die geschmiedeten ihr eigenes. */
export const angriffssymbol = (held) => (held.waffe ? ['waffe', `${held.id}.${held.waffe}`] : ['angriff', held.id]);

/** { name, text, farbe, symbol: [art, id], taste?, zuwachs? } */
export function beschrifte(held, id) {
  if (STAMM.includes(id)) { const d = id === 'held' ? held.angriff : held[id]; return { name: d.name, text: d.text, farbe: held.farbe, symbol: id === 'held' ? angriffssymbol(held) : [id, held.id], taste: { q: 'Q', r: 'R' }[id], zuwachs: ZUWACHS[id] }; }
  const f = FAEHIGKEITEN[id]; if (f) return { name: f.name, text: f.text, farbe: f.farbe, symbol: ['faehigkeit', id] };
  const p = PASSIVE[id]; return { name: p.name, text: p.text, farbe: p.farbe, symbol: ['passiv', id] };
}
export const beschrifteWeg = (held, ast, weg) => ({ ...BAUM[held.id][ast][weg], farbe: held.farbe, symbol: ['weg', `${held.id}.${ast}.${weg}`] });
export const beschrifteBund = (id) => ({ ...BUENDE[id], farbe: '#6fe0ff', symbol: ['bund', id] });
export function beschrifteEvo(held, id) {
  const f = FAEHIGKEITEN[id]; return f ? { name: f.evo, text: f.evoText } : { name: `${held.angriff.name}: Meister`, text: WAFFEN[held.id][held.waffe || 0].meister ?? 'Dein Grundangriff erreicht seine höchste Form.' };
}
