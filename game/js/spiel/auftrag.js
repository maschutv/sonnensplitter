// Aufträge im laufenden Spiel: beschützen, erobern, geleiten, jagen. Lohn ist ein Relikt für jeden Spieler.
//
// G.auftrag: { art, x, y, r, an, rest, stand (0 bis 1), zx, zy } und beim Sonnenkeim { hp, maxHp, blitz, keim }.
// x/y ist die Stelle, auf die der Pfeil zeigt. Gegner, die zum Auftrag gehören, tragen e.auftrag.

import { rnd, TAU, clamp } from '../core/util.js';
import { AUFTRAEGE } from '../daten/auftraege.js';
import { flussMitte, RADIUS } from './gelaende.js';
import { emit, freierPlatz, wucht } from './kampf.js';
import { anker, lebende } from './spieler.js';
import { neuerGegner, schwarmArt, MAX_GEGNER } from './schwarm.js';

const nah = (G, x, y, d) => lebende(G).some(({ p }) => Math.hypot(p.x - x, p.y - y) < d);
const eigene = (G) => G.gegner.filter((e) => e.auftrag && !e.dead);

/** Freie Stelle `weit` Meter vom Punkt m entfernt, auf derselben Seite des Flusses. */
function stelle(G, m, weit, r = 1) {
  const ufer = m.y < flussMitte(G.T, m.x) ? -1 : 1; let best = null, bd = Infinity;
  for (let i = 0; i < 24; i++) {
    const a = rnd(0, TAU), p = freierPlatz(G, m.x + Math.cos(a) * weit, m.y + Math.sin(a) * weit, r), zuWeit = Math.max(0, Math.hypot(p.x, p.y) - (RADIUS - 6));
    const fehler = zuWeit * 5 + (Math.sign(p.y - flussMitte(G.T, p.x)) === ufer ? 0 : 20) + Math.abs(Math.hypot(p.x - m.x, p.y - m.y) - weit);
    if (fehler < bd) { bd = fehler; best = p; if (fehler < 1) break; }
  }
  return best;
}

/** Je Art: beginne(G, A, m) richtet ein; schritt(G, A, dt) liefert true (geschafft), false (verfehlt) oder nichts. */
const ARTEN = {
  schuetzen: {
    beginne(G, A, m) { const p = stelle(G, m, 13, 1.6); Object.assign(A, { x: p.x, y: p.y, r: 0.75, hp: 100, maxHp: 100, blitz: 0, keim: true, rest: 45, takt: 0 }); },
    schritt(G, A, dt) {
      A.blitz = Math.max(0, A.blitz - dt * 4);
      if (!A.an) { if (nah(G, A.x, A.y, 6)) { A.an = true; A.rest = AUFTRAEGE.schuetzen.dauer; } else return A.rest > 0 ? undefined : false; }
      A.stand = 1 - Math.max(0, A.rest) / AUFTRAEGE.schuetzen.dauer;
      if (A.hp <= 0) return false;
      if (A.rest <= 0) return true;
      if ((A.takt -= dt) <= 0) {
        A.takt = 3.2; const a0 = rnd(0, TAU), n = Math.round(5 * G.gruppe.zahl);
        for (let i = 0; i < n && G.gegner.length < MAX_GEGNER - 10; i++) { const a = a0 + (i - n / 2) * 0.16; neuerGegner(G, schwarmArt(G), A.x + Math.cos(a) * 12, A.y + Math.sin(a) * 12).wille = 'keim'; }
      }
    },
  },
  pfaehle: {
    beginne(G, A, m) { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + rnd(-0.4, 0.4), p = freierPlatz(G, m.x + Math.cos(a) * 12, m.y + Math.sin(a) * 12, 1), l = Math.max(1, Math.hypot(p.x, p.y) / (RADIUS - 4)); neuerGegner(G, 'nachtpfahl', p.x / l, p.y / l).auftrag = true; } const [e] = eigene(G); A.an = true; A.x = e.x; A.y = e.y; },
    schritt(G, A) {
      const l = eigene(G); A.stand = 1 - l.length / 3; if (!l.length) return true;
      const m = anker(G), n = l.reduce((a, b) => (Math.hypot(a.x - m.x, a.y - m.y) < Math.hypot(b.x - m.x, b.y - m.y) ? a : b)); A.x = n.x; A.y = n.y;
      return A.rest > 0 ? undefined : false;
    },
  },
  geleit: {
    beginne(G, A, m) { const p = stelle(G, m, 9), z = stelle(G, p, 25, 1.6); Object.assign(A, { x: p.x, y: p.y, zx: z.x, zy: z.y, weg: Math.hypot(z.x - p.x, z.y - p.y) }); },
    schritt(G, A, dt) {
      const dx = A.zx - A.x, dy = A.zy - A.y, d = Math.hypot(dx, dy); A.stand = 1 - d / A.weg; A.an = nah(G, A.x, A.y, 4.6);
      if (d < 0.5) return true;
      if (A.an) { const v = Math.min(d, 2.5 * dt); A.x += (dx / d) * v; A.y += (dy / d) * v; }
      return A.rest > 0 ? undefined : false;
    },
  },
  dieb: {
    beginne(G, A, m) { const p = stelle(G, m, 10), e = neuerGegner(G, 'dieb', p.x, p.y); e.auftrag = true; A.an = true; A.x = e.x; A.y = e.y; },
    schritt(G, A) {
      const [e] = eigene(G); if (!e) return true;
      A.x = e.x; A.y = e.y; A.stand = clamp(1 - e.hp / e.maxHp, 0, 1);
      return A.rest > 0 ? undefined : false;
    },
  },
};

/** Startet den nächsten Auftrag; bevor sich einer wiederholt, kommen alle einmal dran. */
export function starteAuftrag(G, art) {
  if (!art) { if (!G.auftragTopf?.length) G.auftragTopf = Object.keys(ARTEN); [art] = G.auftragTopf.splice((Math.random() * G.auftragTopf.length) | 0, 1); }
  const A = (G.auftrag = { art, x: 0, y: 0, r: 1, zx: 0, zy: 0, an: false, stand: 0, rest: AUFTRAEGE[art].dauer });
  ARTEN[art].beginne(G, A, anker(G));
  emit(G, 'ansage', { text: AUFTRAEGE[art].name, art: 'altar' }); emit(G, 'altar', { x: A.x, y: A.y });
}

/** Räumt den Auftrag ab. Was dazu gehörte, vergeht. */
export function beendeAuftrag(G) {
  G.auftrag = null;
  for (const e of eigene(G)) { e.dead = true; e.still = true; emit(G, 'tod', { typ: e.typ, x: e.x, y: e.y, h: 0, vx: 0, vy: 0, r: e.r, s: e.s, face: e.face, farbe: e.farbe, zeit: e.clipT, clip: e.clip }); }
}

/** Ein Schritt des laufenden Auftrags. Liefert true, sobald er vorbei ist. */
export function schrittAuftrag(G, dt) {
  const A = G.auftrag; A.rest -= dt;
  const ergebnis = ARTEN[A.art].schritt(G, A, dt);
  if (ergebnis === undefined) return false;
  const { x, y } = A; beendeAuftrag(G);
  if (!ergebnis) { emit(G, 'ansage', { text: 'Auftrag verfehlt', art: 'gefahr' }); return true; }
  emit(G, 'ansage', { text: 'Auftrag erfüllt', art: 'altar' }); emit(G, 'beben', { x, y, r: 6, farbe: '#ffd45a', gross: true }); wucht(G, 0.05, 0.4);
  G.staub += 12; for (const s of G.spieler) if (!s.weg) s.reliktOffen++;
  return true;
}
