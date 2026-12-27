// Automatische Fähigkeiten: wirken von selbst, sobald ihre Abklingzeit um ist. Was ein Bündnis zweier Fähigkeiten dazutut
// (daten/buende.js), steht bei der Fähigkeit, die es auslöst: `if (G.bund.name)`.

import { rnd, TAU, pick } from '../core/util.js';
import { FAEHIGKEITEN } from '../daten/ausbau.js';
import { emit, wucht, treffer, flaeche, schuss, zone, spaeter, heile } from './kampf.js';
import { kette } from './angriffe.js';
import { als } from './spieler.js';

const ZONEN_VOLL = 45; // Bündnisse legen keine weiteren Flächen, wenn schon so viele liegen

/** Gegner in Sichtweite, zufällig oder der dichtesten Gruppe nach. */
function ziele(G, r = 13) { const l = []; G.gitter.query(G.p.x, G.p.y, r, (e) => l.push(e)); return l; }
function dichtestes(G, r, umkreis) {
  const l = ziele(G, r);
  let best = null, bn = -1;
  for (let i = 0; i < Math.min(9, l.length); i++) { const e = pick(l); let n = e.boss ? 14 : e.elite ? 5 : 0; G.gitter.query(e.x, e.y, umkreis, () => n++); if (n > bn) { bn = n; best = e; } }
  return best;
}

const WIRKEN = {
  funken(G, w) {
    const p = G.p, n = (w.n + G.zusatz) * (w.evo ? 2 : 1), a0 = rnd(0, TAU);
    for (let i = 0; i < n; i++) schuss(G, {
      x: p.x, y: p.y, a: a0 + (i / n) * TAU, v: 11.5, sucht: 7, dmg: w.dmg, modell: 'splitter', farbe: '#ff9a3c', dauer: 1.9, src: 'funken', kick: 3,
      beiEnde: w.evo ? (g, s) => { flaeche(g, s.x, s.y, 1.5 * g.stats.area, w.dmg * 0.7, { src: 'funken', farbe: '#ffb86a', kick: 3, weg: true }); emit(g, 'platzer', { x: s.x, y: s.y, r: 1.5, farbe: '#ff9a3c' }); } : null,
    });
  },
  blitz(G, w) {
    const z = G.gitter.nearest(G.p.x, G.p.y, 11); if (!z) return false;
    emit(G, 'blitz', { x0: G.p.x, y0: G.p.y, x1: z.x, y1: z.y, farbe: '#6fdcff', dick: true });
    treffer(G, z, w.dmg, { src: 'blitz', farbe: '#8fe8ff', kick: 3 });
    kette(G, z, w.n + G.zusatz - 1, w.dmg, 'blitz', new Set([z]), w.evo ? 0.5 : 0);
    if (G.bund.ueberspannung) for (const q of G.zonen) {
      if (q.art !== 'turm' || q.von !== G.ich) continue;
      const e = G.gitter.nearest(q.x, q.y, 10); if (!e) continue;
      emit(G, 'blitz', { x0: q.x, y0: q.y, x1: e.x, y1: e.y, farbe: '#ffe08a', dick: true }); treffer(G, e, w.dmg * 1.1, { src: 'blitz', farbe: '#ffe08a', kick: 3 }); kette(G, e, 2, w.dmg * 0.8, 'blitz', new Set([e]));
    }
  },
  lanze(G, w) {
    const p = G.p, z = dichtestes(G, 13, 2) , n = w.n + (G.zusatz >> 1); if (!z) return false;
    const a0 = Math.atan2(z.y - p.y, z.x - p.x), breite = 1.15 * G.stats.area, len = 17;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i * TAU) / n;
      if (w.evo) { // schwenkender Strahl als bewegte Zone
        const dreh = pick([-1, 1]) * 1.1;
        G.strahlen.push({ a, dreh, t: 0, dauer: 1.5 * G.stats.dur, takt: 0, len, breite, dmg: w.dmg * 0.34, farbe: '#fff08a', src: 'lanze' });
      } else strahl(G, p.x, p.y, a, len, breite, w.dmg, '#fff08a', 'lanze');
      if (G.bund.glutbahn && G.zonen.length < ZONEN_VOLL) for (let d = 2.5; d < len; d += 2.9) zone(G, { art: 'feuer', x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, r: 1.35 * G.stats.area, dmg: w.dmg * 0.16, takt: 0.4, dauer: 2.4, src: 'lanze' });
    }
    G.shake = Math.min(0.5, G.shake + 0.1);
  },
  meteor(G, w) {
    const n = w.n + (G.zusatz >> 1), R = 2.5 * G.stats.area * (w.evo ? 1.25 : 1); let los = false;
    for (let i = 0; i < n; i++) {
      const z = dichtestes(G, 13, 3); if (!z) break; los = true;
      const x = z.x + rnd(-0.6, 0.6), y = z.y + rnd(-0.6, 0.6), t = 0.55 + i * 0.14;
      emit(G, 'meteor', { x, y, r: R, dauer: t });
      spaeter(G, t, (g) => {
        flaeche(g, x, y, R, w.dmg, { src: 'meteor', farbe: '#ff8a4a', kick: 13, weg: true, brennt: { t: 2, dps: w.dmg * 0.12 } });
        emit(g, 'beben', { x, y, r: R, farbe: '#ff6a2a' }); wucht(g, 0.03, 0.22);
        if (g.bund.vulkan) reisseAuf(g, x, y, R, w.dmg);
        if (w.evo) { zone(g, { art: 'feuer', x, y, r: R * 0.85, dmg: w.dmg * 0.13, takt: 0.35, dauer: 3.5, src: 'meteor' }); for (let k = 0; k < 5; k++) schuss(g, { x, y, a: rnd(0, TAU), v: 13, dmg: w.dmg * 0.35, farbe: '#ff8a4a', durch: 2, dauer: 0.5, src: 'meteor' }); }
      });
    }
    return los;
  },
  frost(G, w) {
    const p = G.p, R = (3.6 + w.stufe * 0.35) * G.stats.area;
    if (!G.gitter.nearest(p.x, p.y, R)) return false;
    flaeche(G, p.x, p.y, R, w.dmg, { src: 'frost', farbe: '#9fe8ff', kick: 5, weg: true, langsam: { t: 2.4 * G.stats.dur, f: 0.5 }, frost: w.evo ? 1.7 * G.stats.dur : 0 });
    emit(G, 'frost', { x: p.x, y: p.y, r: R });
  },
  dornen(G, w) {
    const p = G.p, z = dichtestes(G, 11, 2.5); if (!z) return false;
    const a0 = Math.atan2(z.y - p.y, z.x - p.x), arme = w.evo ? 4 : 1;
    for (let k = 0; k < arme; k++) for (let i = 0; i < w.n + G.zusatz; i++) {
      const a = a0 + (k * TAU) / arme, d = 1.6 + i * 1.35, x = p.x + Math.cos(a) * d + rnd(-0.25, 0.25), y = p.y + Math.sin(a) * d + rnd(-0.25, 0.25);
      spaeter(G, i * 0.05, (g) => { emit(g, 'dorn', { x, y, s: g.stats.area }); flaeche(g, x, y, 1.15 * g.stats.area, w.dmg, { src: 'dornen', farbe: '#b8f06a', kick: 6, weg: true }); });
    }
  },
  sichel(G, w) {
    const p = G.p, n = w.n + G.zusatz, z = G.gitter.nearest(p.x, p.y, 11), a0 = z ? Math.atan2(z.y - p.y, z.x - p.x) : p.face;
    for (let i = 0; i < n; i++) schuss(G, { x: p.x, y: p.y, a: a0 + (i * TAU) / n, v: 15, kehrt: 0.55, doppelt: w.evo, dauer: 3, durch: 999, r: 0.75 * G.stats.area * (w.evo ? 1.8 : 1), s: 1.25 * G.stats.area * (w.evo ? 1.8 : 1), dmg: w.dmg, modell: 'sichel', farbe: '#dfe8ff', spin: 16, liegt: true, src: 'sichel', kick: 4,
      beiEnde: G.bund.mondfang ? (g, s) => { if (!s.zurueck) return; const q = g.p, r = 2.5 * g.stats.area; flaeche(g, q.x, q.y, r, w.dmg * 0.55, { src: 'sichel', farbe: '#dfe8ff', kick: 7, weg: true }); emit(g, 'hieb', { x: q.x, y: q.y, a: s.t * 9, r, richtung: 1, farbe: '#dfe8ff', breit: TAU }); } : null });
  },
  sporen(G, w) {
    let los = false;
    for (let i = 0; i < w.n + (G.zusatz >> 1); i++) { const z = dichtestes(G, 11, 2.5); if (!z) break; los = true; zone(G, { art: 'gift', x: z.x, y: z.y, r: 2.1 * G.stats.area, dmg: w.dmg, takt: 0.4, dauer: 3.6, src: 'sporen', farbe: '#d0ff5a', langsam: { t: 0.5, f: 0.7 } }); }
    if (los) emit(G, 'gift', {});
    return los;
  },
  sturm(G, w) {
    if (w.evo && G.zonen.some((z) => z.art === 'sturm' && z.von === G.ich)) return false;
    for (let i = 0; i < (w.evo ? 1 : w.n); i++) {
      let a = rnd(0, TAU);
      zone(G, { art: 'sturm', x: G.p.x, y: G.p.y, r: (w.evo ? 3.6 : 1.9) * G.stats.area, dmg: w.dmg, takt: 0.28, dauer: w.evo ? 12 : 4.2, src: 'sturm', farbe: '#5ff0c8', tick: (g, z, dt) => {
        const e = g.gitter.nearest(z.x, z.y, 12), zx = w.evo ? g.p.x + Math.cos(z.t * 1.3) * 3.4 : e ? e.x : z.x + Math.cos(a), zy = w.evo ? g.p.y + Math.sin(z.t * 1.3) * 3.4 : e ? e.y : z.y + Math.sin(a);
        const l = Math.hypot(zx - z.x, zy - z.y) || 1, v = Math.min(l * 3, w.evo ? 9 : 4.6);
        z.x += ((zx - z.x) / l) * v * dt; z.y += ((zy - z.y) / l) * v * dt; a += rnd(-1, 1) * dt;
        g.gitter.query(z.x, z.y, z.r * 1.35, (q) => { if (q.masse > 20) return; const dx = z.x - q.x, dy = z.y - q.y, d = Math.hypot(dx, dy) || 1, k = 7 / Math.sqrt(q.masse) * dt; q.x += (dx / d) * k - (dy / d) * k * 1.1; q.y += (dy / d) * k + (dx / d) * k * 1.1; });
      } });
    }
  },
  // ---------------------------------------------------------------- Bram
  spalte(G, w) {
    const p = G.p, z = dichtestes(G, 11, 2.5); if (!z) return false;
    const a0 = Math.atan2(z.y - p.y, z.x - p.x), r = 1.15 * G.stats.area, n = w.n + G.zusatz;
    for (const versatz of w.evo ? [-0.55, 0, 0.55] : [0]) for (let i = 0; i < n; i++) {
      const a = a0 + versatz + Math.sin(i * 2.1) * 0.12, d = 1.5 + i * 1.3, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, letzte = w.evo && i === n - 1;
      spaeter(G, i * 0.05, (g) => {
        flaeche(g, x, y, r, w.dmg, { src: 'spalte', farbe: '#ff8a3a', kick: 5, weg: true }); emit(g, 'platzer', { x, y, r, farbe: '#ff7a2a' });
        zone(g, { art: 'feuer', x, y, r, dmg: w.dmg * 0.16, takt: 0.4, dauer: 2.2, src: 'spalte' });
        if (letzte) { flaeche(g, x, y, 3 * g.stats.area, w.dmg * 1.6, { src: 'spalte', farbe: '#ffb04a', kick: 14, weg: true }); emit(g, 'beben', { x, y, r: 3 * g.stats.area, farbe: '#ff6a2a', gross: true }); wucht(g, 0.02, 0.2); }
      });
    }
  },
  hammer(G, w) {
    const p = G.p, z = G.gitter.nearest(p.x, p.y, 11); if (!z) return false;
    const a0 = Math.atan2(z.y - p.y, z.x - p.x), n = w.n + (G.zusatz >> 1), R = (w.evo ? 2 : 1.3) * G.stats.area;
    for (let i = 0; i < n; i++) schuss(G, {
      x: p.x, y: p.y, a: a0 + (i * TAU) / n, v: 15, sucht: 14, dmg: w.dmg, r: 0.6, durch: (w.evo ? 8 : 4) + w.stufe, dauer: w.evo ? 4 : 2.6, modell: 'wurfhammer', spin: 15, liegt: true, s: 1.1 * G.stats.area, farbe: '#ffb04a', src: 'hammer', kick: 9,
      beiTreffer: (g, s, e) => { s.ziel = null; flaeche(g, e.x, e.y, R, w.dmg * (w.evo ? 0.45 : 0.35), { src: 'hammer', farbe: '#ffb04a', kick: 5, weg: true }); emit(g, w.evo ? 'beben' : 'platzer', { x: e.x, y: e.y, r: R, farbe: '#ff9a3a' });
        if (g.bund.schmiede) for (let k = 0; k < 2; k++) schuss(g, { x: e.x, y: e.y, a: rnd(0, TAU), v: 12, sucht: 8, dmg: w.dmg * 0.8, modell: 'splitter', s: 0.8, farbe: '#ffcf5a', dauer: 1.1, src: 'funken', kick: 2 }).getroffen.add(e); },
    });
  },
  // ---------------------------------------------------------------- Liss
  federn(G, w) {
    const p = G.p, z = G.gitter.nearest(p.x, p.y, 9); if (!z) return false;
    const n = (w.n + G.zusatz) * (w.evo ? 3 : 1), a0 = Math.atan2(z.y - p.y, z.x - p.x), weite = w.evo ? TAU : 0.16 * n, teil = w.evo ? n : Math.max(1, n - 1);
    for (let i = 0; i < n; i++) schuss(G, { x: p.x, y: p.y, a: a0 - weite / 2 + (i / teil) * weite, v: 20, dmg: w.dmg, r: 0.4, durch: w.evo ? 6 : 1 + w.stufe, dauer: 0.55, modell: 'feder', farbe: '#7ff7e6', s: 1.1, src: 'federn', kick: 3 });
  },
  echo(G, w) { // schneidet dort, wo Liss eben noch war
    const n = w.n + (w.evo ? 2 : 0), r = 2.3 * G.stats.area; let los = false;
    for (let i = 0; i < n; i++) {
      const o = G.spur.find((q) => q.t >= G.zeit - 0.55 * (i + 1)) ?? G.p, { x, y } = o, z = G.gitter.nearest(x, y, r + 0.5); if (!z) continue; los = true;
      const a = Math.atan2(z.y - y, z.x - x);
      flaeche(G, x, y, r, w.dmg, { src: 'echo', farbe: '#8fdcff', kick: 5, weg: true }); emit(G, 'hieb', { x, y, a, r, richtung: i % 2 ? -1 : 1, farbe: '#58c8ff', breit: TAU }); emit(G, 'spur', { x, y, farbe: '#58c8ff' });
      if (G.bund.schattensturm && i < 2 && G.zonen.length < ZONEN_VOLL) zone(G, { art: 'sturm', x, y, r: 1.3 * G.stats.area, dmg: werte(G, 'sturm').dmg * 0.45, takt: 0.3, dauer: 1.5, src: 'sturm', farbe: '#58c8ff' });
      if (w.evo) schuss(G, { x, y, a, v: 18, dmg: w.dmg * 0.7, r: 0.55, durch: 5, dauer: 0.5, modell: 'sichel', liegt: true, farbe: '#8fdcff', src: 'echo', s: 0.9 });
    }
    return los;
  },
  // ---------------------------------------------------------------- Oona
  pilz(G, w) {
    let los = false;
    for (let i = 0; i < w.n + (G.zusatz >> 1); i++) { const z = dichtestes(G, 10, 3); if (!z) break; los = true; legePilz(G, z.x + rnd(-1, 1), z.y + rnd(-1, 1), w.dmg, 1, w.evo); }
    return los;
  },
  ranken(G, w) {
    const p = G.p, nah = ziele(G, 7 * G.stats.area).sort((a, b) => (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - (b.x - p.x) ** 2 - (b.y - p.y) ** 2).slice(0, w.n + G.zusatz); if (!nah.length) return false;
    const halt = w.evo ? { t: 1.6, f: 0.1 } : { t: 0.8, f: 0.5 }, gepackt = new Set(nah); let n = 0;
    const packe = (e, von, dmg) => { n++; emit(G, 'blitz', { x0: von.x, y0: von.y, x1: e.x, y1: e.y, farbe: '#7de05a', dick: true }); treffer(G, e, dmg, { src: 'ranken', farbe: '#a8f07a', langsam: halt, kx: p.x - e.x, ky: p.y - e.y, kick: 4 });
      if (G.bund.dornranken) { emit(G, 'dorn', { x: e.x, y: e.y, s: 1.15 * G.stats.area }); flaeche(G, e.x, e.y, 1.5 * G.stats.area, dmg * 0.35, { src: 'dornen', farbe: '#b8f06a', kick: 4, weg: true }); }
    };
    for (const e of nah) { packe(e, p, w.dmg); if (w.evo) { const q = G.gitter.nearest(e.x, e.y, 4.5, gepackt); if (q) { gepackt.add(q); packe(q, e, w.dmg * 0.7); } } }
    heile(G, n * (0.5 + w.stufe * 0.12));
  },
  // ---------------------------------------------------------------- Tikk
  turm(G, w) {
    for (let i = 0; i < w.n + (G.zusatz >> 1); i++) {
      let takt = 0.3; const x = G.p.x + rnd(-1.6, 1.6), y = G.p.y + rnd(-1.6, 1.6);
      zone(G, { art: 'turm', x, y, a: 0, r: 0.7, dmg: 0, takt: 9, dauer: 7, src: 'turm', tick: (g, z, dt) => {
        if ((takt -= dt) > 0) return;
        const e = g.gitter.nearest(z.x, z.y, 10.5); if (!e) { takt = 0.15; return; }
        takt = (w.evo ? 0.19 : 0.38) * g.stats.cd; z.a = Math.atan2(e.y - z.y, e.x - z.x);
        schuss(g, { x: z.x + Math.cos(z.a) * 0.8, y: z.y + Math.sin(z.a) * 0.8, a: z.a, v: 21, dmg: w.dmg, dauer: 0.55, modell: 'splitter', farbe: '#ffd98a', src: 'turm', kick: 2, beiTreffer: w.evo ? (h, s, q) => { if (Math.random() < 0.4) kette(h, q, 3, w.dmg * 0.6, 'turm', new Set([q])); } : null });
      } });
      emit(G, 'platzer', { x, y, r: 1, farbe: '#ffd98a' });
    }
  },
  zahnrad(G, w) {
    const p = G.p, z = G.gitter.nearest(p.x, p.y, 11); if (!z) return false;
    const n = w.n + G.zusatz, a0 = Math.atan2(z.y - p.y, z.x - p.x);
    for (let i = 0; i < n; i++) rolleZahnrad(G, p.x, p.y, a0 + (i - (n - 1) / 2) * 0.5, w, w.evo);
  },
  minen(G, w) {
    for (let i = 0; i < w.n + G.zusatz; i++) legeMine(G, G.p.x + rnd(-2.6, 2.6), G.p.y + rnd(-2.6, 2.6), w);
  },
};

/** Bündnis Vulkanschlag: Vom Einschlag laufen drei Spalten nach außen. */
function reisseAuf(G, x, y, R, dmg) {
  const a0 = rnd(0, TAU), r = 1.05 * G.stats.area;
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) {
    const a = a0 + (k * TAU) / 3 + (i - 1) * 0.1, d = R * 0.7 + i * 1.35, sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d;
    spaeter(G, 0.05 + i * 0.07, (g) => { flaeche(g, sx, sy, r, dmg * 0.4, { src: 'spalte', farbe: '#ff8a3a', kick: 4, weg: true }); emit(g, 'platzer', { x: sx, y: sy, r, farbe: '#ff7a2a' }); if (i === 2 && g.zonen.length < ZONEN_VOLL) zone(g, { art: 'feuer', x: sx, y: sy, r, dmg: dmg * 0.08, takt: 0.4, dauer: 1.8, src: 'spalte' }); });
  }
}
/** Bündnis Geisterlicht: Wer vergiftet ist, zerplatzt im Licht. */
function entzuende(G, s, e) {
  if (!e.gift) return;
  flaeche(G, e.x, e.y, 1.6 * G.stats.area, s.dmg * 0.9, { src: 'irrlicht', farbe: '#d0ff5a', kick: 3, weg: true }); emit(G, 'platzer', { x: e.x, y: e.y, r: 1.6, farbe: '#d0ff5a' });
}

/** Lockpilz: zieht Gegner an, platzt am Ende. Aus einem Mutterpilz wachsen kleine nach. */
function legePilz(G, x, y, dmg, s, mutter) {
  const dauer = 1.5, r = 3.3 * s * G.stats.area;
  zone(G, { art: 'pilz', x, y, r, dmg: 0, takt: 9, dauer, dauerFest: true, src: 'pilz', tick: (g, z, dt) => g.gitter.query(z.x, z.y, z.r, (e) => { const dx = z.x - e.x, dy = z.y - e.y, l = Math.hypot(dx, dy); if (l > 0.7) { const f = (4.5 / Math.sqrt(e.masse)) * dt / l; e.x += dx * f; e.y += dy * f; } }) });
  spaeter(G, dauer, (g) => {
    flaeche(g, x, y, r * 0.85, dmg, { src: 'pilz', farbe: '#ff9aa8', kick: 12, weg: true, brennt: { t: 3, dps: dmg * 0.1, gift: true } }); emit(g, 'beben', { x, y, r: r * 0.85, farbe: '#ff7a8a' }); wucht(g, 0, 0.12 * s);
    if (g.bund.faulbluete && g.zonen.length < ZONEN_VOLL) zone(g, { art: 'gift', x, y, r: r * 0.75, dmg: werte(g, 'sporen').dmg * 0.9, takt: 0.4, dauer: 3, src: 'sporen', farbe: '#d0ff5a', langsam: { t: 0.5, f: 0.7 } });
    if (mutter) for (let i = 0; i < 3; i++) { const a = rnd(0, TAU); legePilz(g, x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, dmg * 0.5, 0.65, false); }
  });
}

/** Prallt von jedem Getroffenen in eine neue Richtung ab; `paar`: teilt sich beim ersten Aufprall. */
function rolleZahnrad(G, x, y, a, w, paar) {
  schuss(G, { x, y, a, v: 11, dmg: w.dmg, r: 0.6 * G.stats.area, s: 1.2 * G.stats.area, durch: w.evo ? 25 : 5 + w.stufe * 2, dauer: w.evo ? 4 : 2.8, modell: 'zahnrad', spin: 17, liegt: true, h: 0.45, farbe: '#ffd98a', src: 'zahnrad', kick: 5,
    beiTreffer: (g, s, e) => {
      const n = Math.atan2(s.y - e.y, s.x - e.x) + rnd(-0.9, 0.9); s.vx = Math.cos(n) * s.v; s.vy = Math.sin(n) * s.v;
      if (g.bund.stromrad && Math.random() < 0.6) kette(g, e, 2, w.dmg * 0.55, 'blitz', new Set([e]));
      if (paar) { paar = false; rolleZahnrad(g, s.x, s.y, n + 2.1, w, false); }
    } });
}

function legeMine(G, x, y, w) {
  if (G.minen.length > 60) return;
  G.minen.push({ x, y, t: 0, dmg: w.dmg, evo: w.evo, w, von: G.ich });
}

/** Sofortiger Strahl: trifft alles entlang der Linie. */
function strahl(G, x, y, a, len, breite, dmg, farbe, src, still) {
  const c = Math.cos(a), s = Math.sin(a), l = [];
  G.gitter.query(x + (c * len) / 2, y + (s * len) / 2, len / 2 + 1, (e) => { const dx = e.x - x, dy = e.y - y, t = dx * c + dy * s; if (t > 0 && t < len && Math.abs(-dx * s + dy * c) < breite / 2 + e.r) l.push(e); });
  for (const e of l) treffer(G, e, dmg, { src, farbe, kick: 4, kx: c, ky: s });
  if (!still) emit(G, 'strahl', { x, y, a, len, breite, farbe });
}

/** Werte einer Fähigkeit für ihre aktuelle Stufe. */
export function werte(G, id) {
  const F = FAEHIGKEITEN[id], stufe = G.faehigkeiten[id], evo = !!G.evo[id];
  return { stufe, evo, cd: F.cd[stufe - 1], dmg: F.dmg[stufe - 1] * (evo ? 1.45 : 1), n: F.n[stufe - 1] };
}

export function wirkeFaehigkeiten(G, dt) {
  G.zusatz = Math.floor(G.stats.count);
  if (G.faehigkeiten.echo) { G.spur.push({ x: G.p.x, y: G.p.y, t: G.zeit }); while (G.spur[0].t < G.zeit - 3) G.spur.shift(); }
  for (const id in G.faehigkeiten) {
    if (!WIRKEN[id]) continue; // Grundangriff, Q, R und alles, was dauernd läuft
    G.cds[id] = (G.cds[id] ?? 0.4) - dt;
    if (G.cds[id] > 0) continue;
    const w = werte(G, id);
    G.cds[id] = WIRKEN[id](G, w) === false ? 0.25 : w.cd * G.stats.cd; // ohne Ziel gleich noch einmal versuchen
  }
  klingen(G, dt); lichter(G, dt); schwenkstrahlen(G, dt);
}

function klingen(G, dt) {
  G.klingen.length = 0;
  if (!G.faehigkeiten.klingen) return;
  const w = werte(G, 'klingen'), p = G.p;
  G.klingenWinkel += dt * 3.3;
  if (G.bund.klingenregen && (G.bundTakt -= dt) <= 0) {
    G.bundTakt = 2 * G.stats.cd; const n = w.n + G.zusatz + 5, r = 1.2;
    for (let i = 0; i < n; i++) { const a = G.klingenWinkel + (i * TAU) / n; schuss(G, { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, a, v: 19, dmg: w.dmg * 2.6, r: 0.4, durch: 3, dauer: 0.5, modell: 'feder', farbe: '#ffe08a', s: 1.1, src: 'klingen', kick: 3 }); }
  }
  const ringe = w.evo ? [[2.5, 1], [4.3, -0.8]] : [[2.5, 1]];
  for (const [R, dreh] of ringe) {
    const n = w.n + G.zusatz + (R > 3 ? 2 : 0), r = R * G.stats.area;
    for (let i = 0; i < n; i++) {
      const a = G.klingenWinkel * dreh + (i * TAU) / n, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      G.klingen.push({ x, y, a: a + (dreh > 0 ? Math.PI / 2 : -Math.PI / 2) });
      G.gitter.query(x, y, 0.6 * G.stats.area, (e) => { if ((e.klingenZeit || 0) > G.zeit) return; e.klingenZeit = G.zeit + 0.32; treffer(G, e, w.dmg, { src: 'klingen', farbe: '#ffe08a', kick: 5 }); });
    }
  }
}

function lichter(G, dt) {
  if (!G.faehigkeiten.irrlicht) return;
  const w = werte(G, 'irrlicht'), p = G.p, n = w.n + (w.evo ? 1 : 0);
  while (G.lichter.length < n) G.lichter.push({ x: p.x, y: p.y, cd: rnd(0, 0.5), a: 0 });
  G.lichter.forEach((l, i) => {
    const a = G.zeit * 0.9 + (i * TAU) / n, zx = p.x + Math.cos(a) * 1.9, zy = p.y + Math.sin(a) * 1.9, k = 1 - Math.exp(-5 * dt);
    l.x += (zx - l.x) * k; l.y += (zy - l.y) * k; l.cd -= dt;
    if (l.cd > 0) return;
    const z = G.gitter.nearest(l.x, l.y, 10); if (!z) { l.cd = 0.2; return; }
    l.cd = w.cd * G.stats.cd; l.a = Math.atan2(z.y - l.y, z.x - l.x);
    for (let j = 0; j < (w.evo ? 3 : 1); j++) schuss(G, { x: l.x, y: l.y, h: 1.4, a: l.a + (w.evo ? (j - 1) * 0.16 : 0), v: 17, dmg: w.dmg, modell: 'kugel', s: 0.5, farbe: '#bfe4ff', dauer: 0.8, src: 'irrlicht', sucht: 2, beiTreffer: G.bund.geisterlicht ? entzuende : null });
  });
  if (w.evo && G.kills - (G.chorKills || 0) >= 10) { G.chorKills = G.kills; heile(G, 2.5); }
}

export function bewegeMinen(G, dt) {
  for (const m of G.minen) als(G, m.von, () => {
    m.t += dt;
    if (m.t > 14) { m.tot = true; return; }
    if (m.t < 0.45 || !G.gitter.nearest(m.x, m.y, 0.75)) return;
    m.tot = true;
    const R = 2.2 * G.stats.area;
    flaeche(G, m.x, m.y, R, m.dmg * (G.bund.frostminen ? 1.35 : 1), { src: 'minen', farbe: '#ff9ae8', kick: 10, weg: true, ...(G.bund.frostminen && { frost: 1.1 * G.stats.dur, langsam: { t: 2.5, f: 0.45 } }) });
    if (G.bund.frostminen) emit(G, 'frost', { x: m.x, y: m.y, r: R });
    emit(G, 'beben', { x: m.x, y: m.y, r: R, farbe: '#ff7ae0' }); wucht(G, 0, 0.09);
    if (m.evo) for (let i = 0; i < 3; i++) schuss(G, { x: m.x, y: m.y, a: rnd(0, TAU), v: 12, dmg: m.dmg * 0.4, farbe: '#ff9ae8', dauer: 0.45, durch: 1, src: 'minen', beiEnde: (g, s) => { if (Math.random() < 0.3) legeMine(g, s.x, s.y, m.w); } });
  });
  G.minen = G.minen.filter((m) => !m.tot);
}

function schwenkstrahlen(G, dt) {
  for (const s of G.strahlen) {
    s.t += dt; s.a += s.dreh * dt; s.takt -= dt;
    if (s.takt <= 0) { s.takt = 0.12; strahl(G, G.p.x, G.p.y, s.a, s.len, s.breite, s.dmg, s.farbe, s.src, true); }
  }
  G.strahlen = G.strahlen.filter((s) => s.t < s.dauer);
}

export const FAEHIGKEIT_IDS = Object.keys(FAEHIGKEITEN);
