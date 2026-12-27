// Die Spieler eines Laufs.
//
// Alles, was einem einzelnen Helden gehört (Figur, Werte, Fähigkeiten, offene Karten), steckt in einem Spieler-Objekt.
// `G.ich` ist der Spieler, der gerade handelt; G.p, G.stats, G.faehigkeiten usw. zeigen immer auf ihn. So bleiben die
// Fähigkeiten einfach geschrieben, egal ob einer oder vier spielen. Was verzögert wirkt (Geschosse, Zonen, geplante
// Aktionen), merkt sich seinen Verursacher in `von` und läuft später wieder in dessen Namen.

import { HELDEN } from '../daten/helden.js';
import { mitWaffe, MAX_SCHAERFE } from '../daten/waffen.js';
import { werteFuer } from './aufstieg.js';
import { neuerHeld } from './held.js';

const EIGENES = ['p', 'held', 'stats', 'faehigkeiten', 'wege', 'passive', 'evo', 'cds', 'zusatz', 'klingenWinkel', 'klingen', 'strahlen', 'lichter', 'spur', 'bluete', 'bund', 'bundTakt', 'chorKills', 'stufenOffen', 'segenOffen', 'startkarten', 'neuMischen', 'merken', 'verbannen', 'gemerkt', 'verbannt'];
export const MAX_SPIELER = 4;
/** So oft darf jeder in einem Lauf eine Karte merken und eine verbannen. */
const KARTENGUNST = 3;

export function verbindeSpieler(G) {
  for (const k of EIGENES) Object.defineProperty(G, k, { get() { return this.ich[k]; }, set(v) { this.ich[k] = v; } });
}

/** wer: { name, gekauft } überschreibt online den Namen und die Ausrüstung aus dem Sonnenschrein (Käufe, dazu waffe und schaerfe). */
export function neuerSpieler(G, heldId, nr, wer = {}) {
  const gekauft = wer.gekauft || [G.gekauft].flat()[nr] || [G.gekauft].flat()[0], held = mitWaffe(HELDEN.find((h) => h.id === heldId), gekauft.waffe);
  const s = { nr, held, name: wer.name || held.name.split(' ')[0], gekauft, schaerfe: Math.min(MAX_SCHAERFE, gekauft.schaerfe || 0), merken: KARTENGUNST, verbannen: KARTENGUNST, gemerkt: null, verbannt: {}, weg: false, waehlt: false, faehigkeiten: { held: 1, q: 1, r: 1 }, wege: { q: null, r: null }, passive: {}, evo: {}, bund: {}, bundTakt: 0, relikte: {}, reliktOffen: 0, begleiter: null, eiOffen: 0, schildIn: 0, donnerIn: 2, sternIn: 0, blut: 0, sonneWeg: false, kraft: null, cds: {}, zusatz: 0, klingenWinkel: 0, klingen: [], strahlen: [], lichter: [], spur: [], bluete: null, chorKills: 0, stufenOffen: 0, segenOffen: 0, startkarten: 0, schaden: 0, gerettet: 0 };
  s.stats = werteFuer(G, s); s.neuMischen = s.stats.reroll;
  s.p = neuerHeld(s.stats); s.p.von = s;
  return s;
}

/** Führt fn im Namen eines Spielers aus. */
export function als(G, s, fn) {
  const vorher = G.ich; G.ich = s;
  try { return fn(s); } finally { G.ich = vorher; }
}

/**
 * Um wen herum passiert gerade etwas? Am gemeinsamen Bildschirm um die Mitte der Gruppe,
 * online (G.frei) darf jeder für sich laufen: Dann ist es irgendein lebender Spieler.
 */
export function anker(G) {
  if (!G.frei) return G.mitte;
  const l = kaempfende(G), { p } = l.length ? l[(Math.random() * l.length) | 0] : G.spieler[0];
  return { x: p.x, y: p.y, weit: 0 };
}
/** Worauf Kamera, Karte und Pfeile dieses Bildschirms schauen. */
export const blick = (G) => (G.frei ? { x: G.ich.p.x, y: G.ich.p.y, wx: 0, wy: 0, weit: 0 } : G.mitte);

export const lebende = (G) => G.spieler.filter((s) => s.p.hp > 0);
/** Alle, die gerade mitspielen. Wer online Karten wählt (s.waehlt), steht geschützt daneben und zählt nur, wenn sonst niemand da ist. */
export const kaempfende = (G) => { const l = lebende(G), k = l.filter((s) => !s.waehlt); return k.length ? k : l; };

/** Nächste Figur, die gerade mitspielt; lebt keine mehr, die erste. */
export function naechsteFigur(G, x, y) {
  let best = null, bd = Infinity;
  for (const { p } of kaempfende(G)) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p; } }
  return best || G.spieler[0].p;
}

/** Mittelpunkt der Gruppe und halbe Ausdehnung; danach richten sich Kamera und Auftauchen der Gegner. */
export function berechneMitte(G) {
  let l = G.spieler.filter((s) => s.p.hp > 0 || s.p.unten); if (!l.length) l = [G.spieler[0]];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const { p } of l) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  return (G.mitte = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, wx: (x1 - x0) / 2, wy: (y1 - y0) / 2, weit: Math.hypot(x1 - x0, y1 - y0) / 2 });
}

// Alle spielen auf einem Bildschirm: Niemand läuft weiter von der Mitte weg, als die Kamera zeigen kann.
const LEINE_X = 13, LEINE_Y = 8.5;
export function halteZusammen(G) {
  const m = berechneMitte(G);
  if (G.spieler.length === 1 || G.frei) return;
  for (const { p } of G.spieler) { p.x = Math.min(m.x + LEINE_X, Math.max(m.x - LEINE_X, p.x)); p.y = Math.min(m.y + LEINE_Y, Math.max(m.y - LEINE_Y, p.y)); }
}
