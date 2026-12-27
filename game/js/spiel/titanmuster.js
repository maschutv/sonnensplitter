// Angriffe der drei Titanen. Aufbau wie die Muster der Fürsten in bosse.js: startet den Angriff und liefert seine Dauer.

import { rnd, TAU } from '../core/util.js';
import { emit, feindschuss, spaeter, warnung, wucht, zone } from './kampf.js';
import { spiele, opfer, zuHeld } from './bosse.js';

const kranz = (G, x, y, n, v, dmg, farbe, a0 = 0) => { for (let k = 0; k < n; k++) feindschuss(G, x, y, a0 + (k / n) * TAU, v, dmg, farbe); };

export const TITANMUSTER = {
  // ---------------------------------------------------------------- Karrak
  felswurf(G, b) { // Brocken folgen dem Laufweg und zerspringen
    spiele(b, 'cast'); const n = b.wut ? 8 : 5;
    for (let i = 0; i < n; i++) spaeter(G, 0.5 + i * 0.34, (g) => {
      if (b.dead) return; const p = opfer(g, b), x = p.x + p.mx * 0.55 + rnd(-1.2, 1.2), y = p.y + p.my * 0.55 + rnd(-1.2, 1.2); b.face = zuHeld(g, b);
      emit(g, 'meteor', { x, y, r: 2.7, dauer: 1.05, feind: true });
      warnung(g, { form: 'kreis', x, y, r: 2.7, dauer: 1.05, dmg: b.dmg * 1.1, quelle: b, danach: (h) => { emit(h, 'beben', { x, y, r: 2.7, farbe: b.farbe }); wucht(h, 0.02, 0.25); kranz(h, x, y, 6, 6.5, b.dmg * 0.45, b.farbe, i * 0.5); } });
    });
    return 0.9 + n * 0.34;
  },
  bebenkreuz(G, b) { // Risse in alle Richtungen, dann versetzt noch einmal
    spiele(b, 'slam'); const n = b.wut ? 8 : 5, a0 = zuHeld(G, b);
    for (let k = 0; k < (b.wut ? 3 : 2); k++) spaeter(G, k * 0.85, (g) => {
      if (b.dead) return; if (k) spiele(b, 'slam');
      for (let i = 0; i < n; i++) warnung(g, { form: 'linie', x: b.x, y: b.y, a: a0 + ((i + (k % 2) * 0.5) / n) * TAU, laenge: 20, breite: 2, dauer: 1, dmg: b.dmg * 1.15, quelle: b, danach: (h, w) => { for (let j = 1; j < 9; j++) emit(h, 'dorn', { x: w.x + Math.cos(w.a) * j * 2.3, y: w.y + Math.sin(w.a) * j * 2.3, s: 1.5 }); if (!i) { emit(h, 'beben', { x: b.x, y: b.y, r: 5, farbe: b.farbe, gross: true }); wucht(h, 0.05, 0.6); } } });
    });
    return b.wut ? 3 : 2.2;
  },
  splitterpanzer(G, b) { // Kristallschale: kaum zu verletzen, sprüht Splitter und platzt
    const dauer = 2.6; spiele(b, 'cast'); b.schirm = dauer; emit(G, 'platzer', { x: b.x, y: b.y, r: 4, farbe: b.farbe });
    for (let k = 0; k < (b.wut ? 6 : 4); k++) spaeter(G, 0.4 + k * (b.wut ? 0.36 : 0.55), (g) => { if (!b.dead) { kranz(g, b.x, b.y, 14, 5.6, b.dmg * 0.5, b.farbe, k * 0.22); emit(g, 'ring', { x: b.x, y: b.y }); } });
    spaeter(G, dauer - 1, (g) => { if (!b.dead) warnung(g, { form: 'kreis', x: b.x, y: b.y, r: 6.5, dauer: 1, dmg: b.dmg * 1.4, quelle: b, folgt: (_h, w) => { w.x = b.x; w.y = b.y; }, danach: (h, w) => { emit(h, 'beben', { x: w.x, y: w.y, r: w.r, farbe: b.farbe, gross: true }); wucht(h, 0.06, 0.7); } }); });
    return dauer + 0.5;
  },

  // ---------------------------------------------------------------- Ysmir
  durchbruch(G, b) { // taucht ab und bricht unter dem Helden hervor; unter der Erde trifft ihn nichts
    const n = b.wut ? 3 : 2;
    for (let i = 0; i < n; i++) spaeter(G, i * 1.55, (g) => {
      if (b.dead) return; spiele(b, 'slam'); const x0 = b.x, y0 = b.y, p = opfer(g, b), x1 = p.x + p.mx * 0.4, y1 = p.y + p.my * 0.4;
      warnung(g, { form: 'kreis', x: x1, y: y1, r: 4, dauer: 1.08, dmg: b.dmg * 1.35, farbe: b.farbe, folgt: (_h, w) => { b.tief = w.t > 0.3 && w.t < 1; const k = Math.min(1, Math.max(0, (w.t - 0.35) / 0.5)); b.x = x0 + (x1 - x0) * k; b.y = y0 + (y1 - y0) * k; },
        danach: (h, w) => { b.tief = false; emit(h, 'beben', { x: w.x, y: w.y, r: 4, farbe: b.farbe, gross: true }); wucht(h, 0.05, 0.6); kranz(h, w.x, w.y, b.wut ? 14 : 10, 6.2, b.dmg * 0.5, b.farbe, i * 0.3); } });
    });
    return n * 1.55 + 0.3;
  },
  giftatem(G, b) { // breiter Kegel, danach steht dort Gift
    spiele(b, 'cast'); b.face = zuHeld(G, b); const a = b.face, r = 11;
    warnung(G, { form: 'kegel', x: b.x, y: b.y, a, r, winkel: 1.15, dauer: 1, dmg: b.dmg * 1.1, quelle: b, danach: (g, w) => {
      emit(g, 'hieb', { x: w.x, y: w.y, a, r, richtung: 1, farbe: b.farbe, breit: 1.15 });
      for (const [d, q] of [[3.5, 0], [6.5, -0.35], [6.5, 0.35], [9.3, -0.42], [9.3, 0], [9.3, 0.42]]) zone(g, { art: 'gift', feind: true, x: w.x + Math.cos(a + q) * d, y: w.y + Math.sin(a + q) * d, r: 1.7, dmg: b.dmg * 0.4, takt: 0.5, dauer: b.wut ? 6 : 4 });
    } });
    return 1.8;
  },
  umschlingen(G, b) { // Ring um den Helden mit einer Lücke, dann schnappt die Mitte zu
    spiele(b, 'cast'); const p = opfer(G, b), { x, y } = p, luecke = rnd(0, TAU), n = 12;
    for (let i = 1; i < n - 1; i++) { const a = luecke + (i / n) * TAU; warnung(G, { form: 'kreis', x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 5, r: 1.55, dauer: 0.75, dmg: b.dmg * 0.9, farbe: b.farbe, quelle: b, danach: (g, w) => { emit(g, 'dorn', { x: w.x, y: w.y, s: 1.4 }); zone(g, { art: 'gift', feind: true, x: w.x, y: w.y, r: 1.3, dmg: b.dmg * 0.4, takt: 0.5, dauer: 1.6 }); } }); }
    spaeter(G, 0.75, (g) => { if (!b.dead) warnung(g, { form: 'kreis', x, y, r: 4.4, dauer: 1.15, dmg: b.dmg * 1.5, quelle: b, danach: (h) => { emit(h, 'beben', { x, y, r: 4.4, farbe: b.farbe, gross: true }); wucht(h, 0.05, 0.6); } }); });
    return 2.4;
  },

  // ---------------------------------------------------------------- Korvath
  sturzflug(G, b) { // schießt mehrmals quer durchs Feld
    const n = b.wut ? 4 : 3;
    for (let i = 0; i < n; i++) spaeter(G, i * 1.05, (g) => {
      if (b.dead) return; spiele(b, 'slam'); const p = opfer(g, b), a = Math.atan2(p.y - b.y, p.x - b.x), l = Math.min(24, Math.hypot(p.x - b.x, p.y - b.y) + 8); b.face = a;
      warnung(g, { form: 'linie', x: b.x, y: b.y, a, laenge: l, breite: 3, dauer: 0.7, dmg: b.dmg * 1.25, quelle: b, danach: (h, w) => { b.flug = { x0: b.x, y0: b.y, x1: w.x + Math.cos(a) * l, y1: w.y + Math.sin(a) * l, t: 0 }; emit(h, 'schnitt', { x0: w.x, y0: w.y, x1: b.flug.x1, y1: b.flug.y1, farbe: b.farbe }); wucht(h, 0.02, 0.3); } });
    });
    return n * 1.05 + 0.4;
  },
  blitzgitter(G, b) { // erst Bahnen in die eine, dann in die andere Richtung
    spiele(b, 'cast'); const { x, y } = opfer(G, b), n = b.wut ? 6 : 5, weit = b.wut ? 3.9 : 4.6, dreh = rnd(0, TAU);
    for (let k = 0; k < 2; k++) spaeter(G, k * 0.9, (g) => {
      if (b.dead) return; const a = dreh + (k * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * weit; warnung(g, { form: 'linie', x: x - c * 14 - s * q, y: y - s * 14 + c * q, a, laenge: 28, breite: 1.5, dauer: 0.95, dmg: b.dmg, farbe: b.farbe, quelle: b, danach: (h, w) => { emit(h, 'strahl', { x: w.x, y: w.y, a, len: 28, breite: 1.5, farbe: b.farbe }); if (!i) wucht(h, 0, 0.35); } }); }
    });
    return 2.4;
  },
  wirbelstuerme(G, b) { // Windhosen, die dem Helden langsam nachziehen
    spiele(b, 'cast'); const n = b.wut ? 5 : 3, a0 = rnd(0, TAU);
    spaeter(G, 0.6, (g) => { if (!b.dead) for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, ziel = opfer(g, b); zone(g, { art: 'sturm', feind: true, x: b.x + Math.cos(a) * 3, y: b.y + Math.sin(a) * 3, r: 1.7, dmg: b.dmg * 0.55, takt: 0.4, dauer: 6.5, tick: (_h, z, dt) => { const p = ziel.hp > 0 ? ziel : b, w = Math.atan2(p.y - z.y, p.x - z.x) + Math.sin(z.t * 1.7 + i * 2) * 0.9; z.x += Math.cos(w) * 3.3 * dt; z.y += Math.sin(w) * 3.3 * dt; } }); } });
    return 1.7;
  },
};
