// Was Alphawesen von gewöhnlichen Gegnern unterscheidet. e.alpha ist die Nummer in ALPHAS, e.schirm der Rest des Schildes.

import { rnd, TAU } from '../core/util.js';
import { ALPHAS, istAlpha } from '../daten/alphas.js';
import { emit, zone } from './kampf.js';
import { neuerGegner, schwarmArt, MAX_GEGNER } from './schwarm.js';

const SCHIRM = 2.6;

/** Ein Alphawesen mit der nächsten Eigenschaft; bevor sich eine wiederholt, kommen alle dran. */
export function neuesAlpha(G, typ, x, y, alpha) {
  if (!alpha) { if (!G.alphaTopf?.length) G.alphaTopf = ALPHAS.map((_, i) => i).slice(1); [alpha] = G.alphaTopf.splice((Math.random() * G.alphaTopf.length) | 0, 1); }
  const e = neuerGegner(G, typ, x, y, true); Object.assign(e, { alpha, alphaT: 2, schirm: 0, tempo0: e.speed });
  emit(G, 'ansage', { text: `${ALPHAS[alpha].name}: ${ALPHAS[alpha].rat}`, art: 'gefahr' });
  return e;
}

/** Läuft je Schritt für jedes lebende Alphawesen. */
export function wirkeAlpha(G, e, dt) {
  if (e.frost > 0) return;
  if (istAlpha(e, 'raserei')) e.speed = e.tempo0 * (1 + 0.8 * (1 - Math.max(0, e.hp / e.maxHp)));
  e.schirm = Math.max(0, e.schirm - dt);
  if ((e.alphaT -= dt) > 0) return;
  if (istAlpha(e, 'glut')) { e.alphaT = 0.4; if (G.zonen.length < 60) zone(G, { art: 'feuer', feind: true, x: e.x, y: e.y, r: 1.05, dmg: e.dmg * 0.45, takt: 0.5, dauer: 3.2 }); } else if (istAlpha(e, 'schirm')) { e.alphaT = 4 + SCHIRM; e.schirm = SCHIRM; emit(G, 'platzer', { x: e.x, y: e.y, r: 2.4, farbe: '#5ab8ff' }); } else if (istAlpha(e, 'rufer')) {
    e.alphaT = 5.5; emit(G, 'platzer', { x: e.x, y: e.y, r: 3, farbe: '#d06aff' });
    const a0 = rnd(0, TAU); for (let i = 0; i < 6 && G.gegner.length < MAX_GEGNER - 20; i++) { const a = a0 + (i / 6) * TAU; neuerGegner(G, schwarmArt(G), e.x + Math.cos(a) * 2.2, e.y + Math.sin(a) * 2.2); }
  } else e.alphaT = 1;
}

/** Ein berstendes Alphawesen zerspringt in fünf kleine seiner Art. */
export function zerspringt(G, e) {
  if (!istAlpha(e, 'spalter')) return;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, k = neuerGegner(G, e.typ, e.x + Math.cos(a) * 0.8, e.y + Math.sin(a) * 0.8);
    Object.assign(k, { klein: true, r: k.r * 0.75, s: k.s * 0.75, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, speed: k.speed * 1.35, dmg: k.dmg * 0.7 });
  }
}
