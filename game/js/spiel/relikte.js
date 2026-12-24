// Relikte, die von selbst wirken. Was beim Treffen und Getroffenwerden geschieht, steht in kampf.js.

import { TAU } from '../core/util.js';
import { emit, flaeche, schuss, wucht } from './kampf.js';

/** Wo der Sternfreund gerade schwebt; folgt allein aus Held und Zeit und muss online nicht übertragen werden. */
export const sternOrt = (p, zeit) => ({ x: p.x + Math.cos(zeit * 1.3) * 1.5, y: p.y + Math.sin(zeit * 1.3) * 1.5 });

/** Läuft je Schritt im Namen des Spielers G.ich. */
export function wirkeRelikte(G, dt) {
  const s = G.ich, R = s.relikte, p = s.p, kraft = 1 + p.stufe * 0.09;
  if (R.lichtschild) s.schildIn = Math.max(0, s.schildIn - dt);
  if (R.funkensohle) {
    if (p.roll > 0) s.rollte = true;
    else if (s.rollte) { s.rollte = false; flaeche(G, p.x, p.y, 3, 34 * kraft, { src: 'relikt', farbe: '#ffb04a', kick: 9, weg: true }); emit(G, 'beben', { x: p.x, y: p.y, r: 3, farbe: '#ff9a3a' }); }
  }
  if (R.sternfreund) {
    s.sternIn -= dt; const o = sternOrt(p, G.zeit), z = s.sternIn <= 0 && G.gitter.nearest(o.x, o.y, 10);
    if (z) { s.sternIn = 0.75 * G.stats.cd; schuss(G, { x: o.x, y: o.y, h: 1.6, a: Math.atan2(z.y - o.y, z.x - o.x), v: 18, dmg: 17 * kraft, modell: 'splitter', s: 0.8, farbe: '#ffe27a', dauer: 0.8, durch: 1, src: 'relikt', sucht: 3 }); }
  }
  if (R.donnerherz && (s.donnerIn -= dt) <= 0) {
    let z = null; G.gitter.query(p.x, p.y, 11, (e) => { if (!z || e.hp > z.hp) z = e; });
    s.donnerIn = z ? 4 * G.stats.cd : 0.3;
    if (z) { emit(G, 'einschlag', { x: z.x, y: z.y, farbe: '#8fdcff' }); flaeche(G, z.x, z.y, 1.7, 75 * kraft, { src: 'relikt', farbe: '#8fdcff', kick: 6, weg: true }); }
  }
}

/** Das Lichtschild fängt den Treffer ab. */
export function faengtAb(G, p) {
  const s = p.von; if (!s.relikte.lichtschild || s.schildIn > 0) return false;
  s.schildIn = 12; p.schutz = 0.7; emit(G, 'platzer', { x: p.x, y: p.y, r: 2.2, farbe: '#ffe27a' });
  return true;
}

/** Zweite Sonne: einmal wieder aufstehen. */
export function stehtAuf(G, p) {
  const s = p.von; if (!s.relikte.zweitesonne || s.sonneWeg) return false;
  s.sonneWeg = true; p.hp = s.stats.hp * 0.5; p.schutz = 2.5;
  emit(G, 'gerettet', { x: p.x, y: p.y, nr: s.nr }); emit(G, 'beben', { x: p.x, y: p.y, r: 6, farbe: '#ffd45a', gross: true }); wucht(G, 0.1, 0.8);
  G.gitter.query(p.x, p.y, 7, (e) => { if (!e.boss) { const l = Math.hypot(e.x - p.x, e.y - p.y) || 1; e.vx += ((e.x - p.x) / l) * 22 / e.masse; e.vy += ((e.y - p.y) / l) * 22 / e.masse; } });
  return true;
}

/** Dornenstoß nach einem Treffer. */
export function stichtZurueck(G, p) {
  if (!p.von.relikte.dornenkleid) return;
  for (let i = 0; i < 8; i++) emit(G, 'dorn', { x: p.x + Math.cos((i / 8) * TAU) * 1.9, y: p.y + Math.sin((i / 8) * TAU) * 1.9, s: 1 });
  flaeche(G, p.x, p.y, 3.4, 60 * (1 + p.stufe * 0.09), { src: 'relikt', farbe: '#b8f06a', kick: 12, weg: true });
}
