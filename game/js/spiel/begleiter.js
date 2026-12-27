// Begleiter im Lauf. s.begleiter: { art, stufe, satt (besiegte Gegner), kills, x, y, face, cd, an (Rest des Angriffs), n }
// art ist die Nummer in BEGLEITER. Er bleibt auch bei einem Gefallenen und kämpft für ihn weiter.

import { turnTo, TAU } from '../core/util.js';
import { BEGLEITER, TIER_MAX, WUCHS } from '../daten/begleiter.js';
import { emit, flaeche, heile, schuss, treffer } from './kampf.js';
import { als, lebende } from './spieler.js';

const ANGRIFF = 0.34; // so lange dauert die Angriffsbewegung
const LEINE = 14; // weiter weg springt er zu seinem Helden zurück

/** Läuft oder fliegt zum Punkt; liefert den Abstand danach. */
function gehe(b, x, y, tempo, dt) {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (d < 0.05) return d;
  const v = Math.min(tempo, d * 5) * dt; b.x += (dx / d) * v; b.y += (dy / d) * v; if (d > 0.3) b.face = turnTo(b.face, Math.atan2(dy, dx), 12 * dt);
  return d - v;
}
/** Platz neben dem Helden, schräg hinter ihm. */
const platz = (p, weit) => [p.x + Math.cos(p.face + 2.4) * weit, p.y + Math.sin(p.face + 2.4) * weit];

const WIRKEN = {
  glutfuchs(G, b, dt, kraft) {
    const { p } = G, z = G.gitter.nearest(p.x, p.y, 8); if (!z) { gehe(b, ...platz(p, 1.5), 9, dt); return; }
    const d = gehe(b, z.x, z.y, 12.5, dt); if (d > z.r + 0.7 || b.cd > 0) return;
    b.cd = [0.75, 0.5, 0.42][b.stufe - 1]; b.an = ANGRIFF; b.n++; const dmg = [38, 58, 82][b.stufe - 1] * kraft;
    treffer(G, z, dmg, { src: 'begleiter', farbe: '#ffa04a', kick: 5, kx: z.x - p.x, ky: z.y - p.y, brennt: { t: 2, dps: dmg * 0.2 } });
    flaeche(G, z.x, z.y, 1.7, dmg * 0.6, { src: 'begleiter', farbe: '#ff8a3a', still: true, brennt: { t: 2, dps: dmg * 0.2 } });
    if (b.stufe >= 3 && b.n % 4 === 0) { flaeche(G, b.x, b.y, 2.4, dmg * 1.3, { src: 'begleiter', farbe: '#ff8a3a', kick: 9, weg: true }); emit(G, 'beben', { x: b.x, y: b.y, r: 2.4, farbe: '#ff8a3a' }); }
  },
  sternkauz(G, b, dt, kraft) {
    const { p } = G; gehe(b, ...platz(p, 1.7), 13, dt); if (b.cd > 0) return;
    const z = G.gitter.nearest(b.x, b.y, 11); if (!z) return;
    b.cd = [0.85, 0.8, 0.7][b.stufe - 1]; b.an = ANGRIFF; b.n++; b.face = Math.atan2(z.y - b.y, z.x - b.x); const n = b.stufe >= 2 ? 2 : 1, dmg = [19, 19, 23][b.stufe - 1] * kraft;
    const stern = (a, mehr) => schuss(G, { x: b.x, y: b.y, h: 1.7, a, v: 17, dmg, modell: 'splitter', s: 0.9, farbe: '#bcd4ff', dauer: 0.9, durch: 1, src: 'begleiter', kick: 3, ...mehr });
    for (let i = 0; i < n; i++) stern(b.face + (i - (n - 1) / 2) * 0.35, { sucht: 5 });
    if (b.stufe < 3 || b.n % 9) return;
    for (let i = 0; i < 12; i++) stern((i / 12) * TAU, { durch: 3 });
    for (const q of G.beute) if (q.art === 'xp' && !q.zieht && Math.hypot(q.x - p.x, q.y - p.y) < 10) q.zieht = 0.01;
    emit(G, 'platzer', { x: b.x, y: b.y, r: 2.2, farbe: '#9fc0ff' });
  },
  moosling(G, b, dt, kraft) {
    const { p, stats: S } = G; gehe(b, ...platz(p, 1.6), 7.5, dt); if (b.cd > 0) return;
    const feind = b.stufe >= 2 && G.gitter.nearest(b.x, b.y, 3.4); if (p.hp >= S.hp && !feind) return;
    b.cd = 6; b.an = ANGRIFF; b.n++; const r = 3.6;
    for (const s of b.stufe >= 3 ? lebende(G).filter((q) => Math.hypot(q.p.x - b.x, q.p.y - b.y) < 9) : [G.ich]) if (s.p.hp > 0) als(G, s, () => heile(G, s.stats.hp * [0.04, 0.045, 0.05][b.stufe - 1]));
    emit(G, 'platzer', { x: b.x, y: b.y, r, farbe: '#9be05a' });
    if (b.stufe >= 2) flaeche(G, b.x, b.y, r, 38 * kraft, { src: 'begleiter', farbe: '#b8f06a', kick: 13, weg: true, langsam: { t: 1.5, f: 0.6 } });
    if (b.stufe >= 3) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, x = b.x + Math.cos(a) * 2.4, y = b.y + Math.sin(a) * 2.4; emit(G, 'dorn', { x, y, s: 1.1 }); flaeche(G, x, y, 1.3, 40 * kraft, { src: 'begleiter', farbe: '#b8f06a' }); }
  },
};

/** Der Spieler G.ich bekommt den Begleiter mit der Kennung `id`. */
export function gibBegleiter(G, art) {
  const { p } = G, [x, y] = platz(p, 1.5); G.ich.begleiter = { art, stufe: 1, satt: 0, kills: G.kills, x, y, face: p.face, cd: 0.8, an: 0, n: 0 };
  melde(G, G.ich.begleiter);
}
const melde = (G, b) => emit(G, 'waechst', { x: b.x, y: b.y, art: b.art, stufe: b.stufe, farbe: BEGLEITER[b.art].farbe });

/** Läuft je Schritt im Namen des Spielers G.ich. */
export function bewegeBegleiter(G, dt) {
  const b = G.ich.begleiter; if (!b) return;
  const { p } = G; b.cd = Math.max(0, b.cd - dt * (1 / G.stats.cd)); b.an = Math.max(0, b.an - dt);
  b.satt += G.kills - b.kills; b.kills = G.kills;
  if (b.stufe < TIER_MAX && b.satt >= WUCHS[b.stufe]) { b.stufe++; b.cd = 0; melde(G, b); }
  if (Math.hypot(p.x - b.x, p.y - b.y) > LEINE) [b.x, b.y] = platz(p, 1.5);
  if (!G.ich.waehlt) WIRKEN[BEGLEITER[b.art].id](G, b, dt, 1 + p.stufe * 0.09);
}
/** Nach einem Ortswechsel wieder neben den Helden. */
export function stelleBegleiter(s) { const b = s.begleiter; if (b) [b.x, b.y] = platz(s.p, 1.5); }
