// Spielarten, Level und Sonderregeln. Der Ablauf jeder Spielart steht in spiel/modi.js unter derselben Kennung.

import { seeded } from '../core/util.js';
import { GEGNER, SCHAREN, haeufig } from './gegner.js';

export const MODI = [
  { id: 'level', name: 'Level', text: 'Neun Level, jedes schwerer als das davor. Besiege den Nachtfürsten und das nächste Level öffnet sich.' },
  { id: 'reise', name: 'Die Reise', text: 'Alle drei Welten am Stück. Deine Fähigkeiten wachsen von Welt zu Welt mit.' },
  { id: 'endlos', name: 'Endlose Nacht', text: 'Welle um Welle, ohne Ende. Jede fünfte bringt einen Nachtfürsten. Wie weit kommst du?' },
  { id: 'wacht', name: 'Sonnenwacht', text: 'Beschütze den Sonnenkristall zehn Wellen lang. Fällt er, ist es vorbei.' },
  { id: 'jagd', name: 'Fürstenjagd', text: 'Nur die drei Nachtfürsten, stärker als sonst und gegen die Uhr. Jeder erbt Angriffe der schon Gefallenen.' },
  { id: 'titan', name: 'Titanenjagd', text: 'Wähle deine Beute, wecke sie mit Prüfungen und erlege drei Titanen. Jeder bringt einen anderen Lohn.' },
  { id: 'tag', name: 'Tagesprobe', text: 'Jeden Tag ein anderer Ort mit zwei Sonderregeln. Morgen ist die Chance vorbei.' },
];

// ------------------------------------------------------------------ Level: drei Welten in drei Nächten
// hp/dmg/boss: Faktoren auf die Grundwerte der Gegner, zahl: wie viele zugleich, start: Karten zu Beginn
const WELTSTUFE = [{ hp: 1, dmg: 1, boss: 0.82, zahl: 1, start: 0 }, { hp: 1, dmg: 0.78, boss: 0.5, zahl: 0.74, start: 4 }, { hp: 1.3, dmg: 0.88, boss: 0.33, zahl: 0.78, start: 6 }];
const NACHT = [{ name: 'Erste Nacht', start: 0, hp: 0.88, dmg: 1, boss: 1, zahl: 1, elite: 48 }, { name: 'Zweite Nacht', start: 3, hp: 1.12, dmg: 1.12, boss: 1.4, zahl: 1.05, elite: 34 }, { name: 'Dritte Nacht', start: 5, hp: 1.3, dmg: 1.22, boss: 1.7, zahl: 1.1, elite: 26 }];
export const NAECHTE = NACHT.map((n) => n.name);
/** Feinabgleich je Level, mit tools/tabelle.sh gemessen: Die Arten sind unterschiedlich gefährlich. */
const FEIN = [0.85, 1.9, 1.5, 0.95, 1.6, 0.48, 0.62, 0.78, 2];
export const LEVEL = NACHT.flatMap((n, nacht) => WELTSTUFE.map((w, welt) => ({
  nr: nacht * 3 + welt, nacht, welt, start: w.start + n.start,
  schwer: { hp: w.hp * n.hp * FEIN[nacht * 3 + welt], dmg: w.dmg * n.dmg * Math.sqrt(FEIN[nacht * 3 + welt]), boss: w.boss * n.boss, zahl: w.zahl * n.zahl, elite: n.elite },
})));

// ------------------------------------------------------------------ Tagesprobe
/** werte(S) ändert die Werte jedes Helden, schwer die Gegner (Faktoren), hagel: Meteore fallen auf alles. */
export const REGELN = {
  glas: { name: 'Aus Glas', text: 'Doppelter Schaden, halbes Leben', werte: (S) => { S.dmg *= 2; S.hp = Math.round(S.hp / 2); } },
  hetze: { name: 'Hetzjagd', text: 'Gegner sind schneller, geben aber mehr Erfahrung', schwer: { tempo: 1.22, xp: 1.35 } },
  riesen: { name: 'Riesen', text: 'Wenige, dafür gewaltige Gegner', schwer: { groesse: 1.35, hp: 1.9, zahl: 0.6, xp: 1.8 } },
  flut: { name: 'Flut', text: 'Viel mehr Gegner, die weniger aushalten', schwer: { zahl: 1.4, hp: 0.6 } },
  rudel: { name: 'Rudelführer', text: 'Alphawesen erscheinen dreimal so oft', schwer: { elite: 1 / 3 } },
  hagel: { name: 'Sternhagel', text: 'Meteore treffen Freund und Feind', hagel: true },
  eile: { name: 'Zeitraffer', text: 'Fähigkeiten laden viel schneller, Treffer schmerzen mehr', werte: (S) => { S.cd *= 0.65; }, schwer: { dmg: 1.3 } },
  stiefel: { name: 'Schwere Stiefel', text: 'Langsamer, aber gut gepanzert', werte: (S) => { S.speed *= 0.86; S.armor += 5; } },
};

/** Datum in Ortszeit als 'JJJJ-MM-TT'. */
export const heute = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Ort, Regeln und Karte eines Tages: überall gleich, weil nur das Datum zählt. */
export function tagesprobe(datum) {
  const seed = [...datum].reduce((s, c) => (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0, 7), r = seeded(seed), ids = Object.keys(REGELN);
  const a = ids.splice((r() * ids.length) | 0, 1)[0], b = ids[(r() * ids.length) | 0];
  return { art: 'tag', datum, welt: (r() * 3) | 0, regeln: [a, b], seed };
}

// ------------------------------------------------------------------ Mischungen
/** Gegnermischung eines Levels nach Fortschritt 0 bis 5: erst der Schwarm, dann nach und nach die besonderen Arten, zuletzt der Gast. */
export function mischungFuer(nr, stand) {
  const [arten, gast] = SCHAREN[nr], mix = { [arten[0]]: 6 };
  arten.slice(1).forEach((typ, i) => { if (stand > i) mix[typ] = haeufig(typ) * (stand === i + 1 ? 0.6 : 1); });
  if (gast && stand >= 4) mix[gast] = haeufig(gast) * 0.4;
  return mix;
}

/** Wellen für Endlose Nacht und Sonnenwacht: alle Arten einer Welt, [Gegner, ab welcher Welle, Anteil, Menge in einer Welle nur aus dieser Art]. */
export const wellenarten = (welt) => [0, 3, 6].flatMap((n) => SCHAREN[welt + n][0].map((typ, i) => [typ, 1 + n + i * 2, haeufig(typ), GEGNER[typ].schwarm ? 1.2 : Math.max(0.18, 1.1 / GEGNER[typ].xp)]));
