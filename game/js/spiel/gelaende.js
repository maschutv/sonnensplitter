// Aufbau einer Welt: runde Karte mit Fluss, zwei Brücken, Wegen, Gebäuden, Felsketten, Hainen, Grasfeldern und Altären.
// Großes steht in Gruppen beisammen, dazwischen bleibt freie Fläche zum Kämpfen.
// Reine Rechnung ohne Grafik; gleicher Startwert ergibt die gleiche Karte.

import { seeded, clamp, TAU } from '../core/util.js';

export const RADIUS = 62;           // begehbarer Bereich
export const FLUSS_BREITE = 7.5;
export const BRUECKE = { breite: 4.9, laenge: 11.5 };
const TIEFE = 0.55;

// Kollisionskreise je Modell: [dx, dy, radius] vor der Drehung
const wand = (n, len, r) => Array.from({ length: n }, (_, i) => [-len / 2 + (len * (i + 0.5)) / n, 0, r]);
const KOLLISION = {
  laubbaum: [[0, 0, 0.5]], laubbaum2: [[0, 0, 0.45]], strauch: [], stachelkraut: [], findling: [[0, 0, 1.2], [1.15, 0.5, 0.5]], findling2: [[0, 0, 0.95], [-0.95, -0.25, 0.7]],
  leuchtpilz: [[0, 0, 0.7]],
  baum_tot: [[0, 0, 0.45]], basalt: [[0, 0, 1.05]], lavaschlot: [[0, 0, 1.1]], rippen: [[0, -0.8, 0.8], [0, 0.8, 0.8]],
  kristallbaum: [[0, 0, 0.4]], kristallgruppe: [[0, 0, 0.75]], monolith: [[0, 0, 0.65]], schwebestein: [],
  huette: [[0, 0, 1.85]], turmruine: [[0, 0, 1.95]], sternwarte: [[0, 0, 1.95]],
  schmiede: [...wand(4, 3.8, 0.7).map(([x, , r]) => [x, -0.8, r]), [-1.75, 0.3, 0.45], [1.75, 0.3, 0.45]],
  bogen: [[-1.7, 0, 0.6], [1.7, 0, 0.6]], mauer: wand(5, 4, 0.42),
  tempel: [[-1.85, -1.15, 0.45], [-0.62, -1.15, 0.45], [0.62, -1.15, 0.45], [1.85, -1.15, 0.45], [-1.85, 1.15, 0.45], [-0.62, 1.15, 0.45], [0.62, 1.15, 0.45], [1.85, 1.15, 0.45], [0, -0.2, 0.6]],
};
const PLATZ = { huette: 4, turmruine: 3.8, sternwarte: 3.8, schmiede: 4.4, bogen: 3.8, mauer: 3.3, tempel: 5 };

export function baueGelaende(welt, seed) {
  const r = seeded(seed);
  const T = { welt, teile: [], halme: [], felder: [], wege: [], bruecken: [], altaere: [], hindernisse: new Map(), phase: r() * TAU, phase2: r() * TAU };
  const frei = (x, y, abstand, rand = 0.5) => {
    if (Math.hypot(x, y) < 7 + abstand) return false;
    if (Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + abstand + rand) return false;
    for (const b of T.bruecken) if (Math.abs(x - b.x) < 3.5 + abstand && Math.abs(y - b.y) < 10 + abstand) return false;
    for (const a of T.altaere) if (Math.hypot(x - a.x, y - a.y) < 6 + abstand) return false;
    return true;
  };
  const naheTeil = (x, y, d) => T.teile.some((t) => Math.hypot(t.x - x, t.y - y) < d + (t.platz || 1));
  const setze = (id, x, y, s, a, platz) => {
    T.teile.push({ id, x, y, s, a, platz });
    const c = Math.cos(a), si = Math.sin(a);
    for (const [dx, dy, rad] of KOLLISION[id] || []) hindernis(T, x + (dx * c + dy * si) * s, y + (-dx * si + dy * c) * s, rad * s);
  };

  for (const x of [-26 + r() * 10, 16 + r() * 12]) {
    const y = flussMitte(T, x);
    T.bruecken.push({ x, y });
    // Geländer halten auf, die Lauffläche bleibt frei
    for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) hindernis(T, x + s * (BRUECKE.breite / 2 + 0.1), y + k * 1.25, 0.32);
  }
  for (const [a, d] of [[0.55, 34], [2.7, 38], [4.5, 36]]) {
    const w = a + r() * 0.5;
    let x = Math.cos(w) * d, y = Math.sin(w) * d;
    const abst = y - flussMitte(T, x);
    if (Math.abs(abst) < 13) y = flussMitte(T, x) + (abst < 0 ? -13 : 13);
    T.altaere.push({ x, y, r: 4.2 });
    T.teile.push({ id: 'altar', x, y, s: 1.15, a: 0, platz: 4 });
    hindernis(T, x, y, 0.75);
  }

  // Bauten entlang gedachter Ringe, dem Startpunkt zugewandt
  for (let i = 0, n = 0; n < 11 && i < 300; i++) {
    const id = welt.bauten[n % welt.bauten.length], a = r() * TAU, d = 13 + r() * 40, x = Math.cos(a) * d, y = Math.sin(a) * d;
    const p = PLATZ[id];
    if (!frei(x, y, p) || naheTeil(x, y, p + 2.5)) continue;
    setze(id, x, y, 1.4 + r() * 0.2, id === 'huette' || id === 'schmiede' ? (r() - 0.5) * 0.9 : r() * TAU, p);
    n++;
  }
  // Wege: Start -> Brücken -> Altäre
  for (const b of T.bruecken) T.wege.push([[0, 0], [b.x * 0.55, b.y * 0.4 - 1], [b.x, b.y - Math.sign(b.y || 1) * 8], [b.x, b.y], [b.x, b.y + Math.sign(b.y || 1) * 8]]);
  for (const a of T.altaere) T.wege.push([[0, 0], [a.x * 0.5 + (r() - 0.5) * 9, a.y * 0.5 + (r() - 0.5) * 9], [a.x, a.y]]);

  // Laternen am Wegrand
  for (const w of T.wege) for (let i = 1; i < w.length; i++) {
    const [x0, y0] = w[i - 1], [x1, y1] = w[i], l = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 5; d < l; d += 12) {
      const x = x0 + ((x1 - x0) * d) / l + (-(y1 - y0) / l) * 2.1, y = y0 + ((y1 - y0) * d) / l + ((x1 - x0) / l) * 2.1;
      if (frei(x, y, 0.4) && !naheTeil(x, y, 3)) { T.teile.push({ id: 'laterne', x, y, s: 1.15, a: r() * TAU, platz: 0.5 }); hindernis(T, x, y, 0.28); }
    }
  }
  const amWeg = (x, y, d) => T.wege.some((w) => w.some((p, i) => i && abstandStrecke(x, y, w[i - 1], p) < d));
  const irgendwo = (innen, aussen) => { const a = r() * TAU, d = innen + r() * (aussen - innen); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const drin = (x, y) => Math.hypot(x, y) < RADIUS - 1;

  // Felsketten: Findlinge in einer geschwungenen Reihe, an beiden Enden kleiner
  for (let k = 0, i = 0; k < 15 && i < 200; i++) {
    const [x0, y0] = irgendwo(13, 56), n = 3 + ((r() * 4) | 0), gross = 1 + r() * 0.75; let a = r() * TAU, x = x0, y = y0; const kette = [];
    for (let j = 0; j < n; j++) { const s = gross * (0.62 + 0.55 * Math.sin((Math.PI * (j + 0.6)) / (n + 0.2))); kette.push([x, y, s]); x += Math.cos(a) * s * 1.75; y += Math.sin(a) * s * 1.75; a += (r() - 0.5) * 0.9; }
    if (!kette.every(([x, y, s]) => drin(x, y) && frei(x, y, s * 1.6) && !naheTeil(x, y, s * 1.4 + 2.4) && !amWeg(x, y, s * 1.3 + 2.4))) continue;
    for (const [x, y, s] of kette) setze(r() < 0.55 ? 'findling' : 'findling2', x, y, s, r() * TAU, s * 1.3);
    const [ex, ey, es] = kette[(r() * n) | 0];
    for (let j = 0; j < 4; j++) { const w = r() * TAU, d = es * 1.5 + 0.5 + r() * 0.8, bx = ex + Math.cos(w) * d, by = ey + Math.sin(w) * d; if (frei(bx, by, 0.6)) T.teile.push({ id: r() < 0.6 ? 'strauch' : 'stachelkraut', x: bx, y: by, s: 0.9 + r() * 0.6, a: r() * TAU, platz: 0.4 }); }
    k++;
  }
  // Haine: ein, zwei große Bäume, darum Sträucher und Kleines
  for (let k = 0, i = 0; k < 34 && i < 400; i++) {
    const [hx, hy] = irgendwo(10, 60);
    if (!drin(hx, hy) || !frei(hx, hy, 1.6) || naheTeil(hx, hy, 3.2) || amWeg(hx, hy, 3)) continue;
    k++; const n = 1 + ((r() * 2.4) | 0);
    for (let j = 0; j < n; j++) { const x = hx + (j ? (r() - 0.5) * 7 : 0), y = hy + (j ? (r() - 0.5) * 7 : 0); if (drin(x, y) && frei(x, y, 1) && !naheTeil(x, y, j ? 1.9 : 0) && !amWeg(x, y, 2.4)) setze(welt.baeume[(r() * welt.baeume.length) | 0], x, y, 1.05 + r() * 0.6, r() * TAU, 1.1); }
    for (let j = 0; j < 5; j++) { const w = r() * TAU, d = 1.6 + r() * 2.8, x = hx + Math.cos(w) * d, y = hy + Math.sin(w) * d, id = welt.klein[(r() * welt.klein.length) | 0]; if (drin(x, y) && frei(x, y, 0.6) && !naheTeil(x, y, 0.5) && !amWeg(x, y, 2)) setze(id, x, y, 0.9 + r() * 0.6, r() * TAU, 0.6); }
  }
  // Dichter Rand: verdeckt das Ende der Welt
  for (let i = 0; i < 300; i++) {
    const a = r() * TAU, d = RADIUS + 1.8 + r() ** 1.4 * 17, fels = r() < 0.4;
    T.teile.push({ id: fels ? (r() < 0.5 ? 'findling' : 'findling2') : welt.baeume[(r() * welt.baeume.length) | 0], x: Math.cos(a) * d, y: Math.sin(a) * d, s: (fels ? 1.5 : 1.25) + r() * 0.9, a: r() * TAU, rand: true });
  }
  // Grasfelder: dichte, klar begrenzte Flächen
  for (let k = 0, i = 0; k < 19 && i < 200; i++) {
    const [x, y] = irgendwo(9, 56), w = 4 + r() * 5, h = 3 + r() * 3.5;
    if (Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + h * 0.5 || T.felder.some((f) => Math.hypot(f.x - x, f.y - y) < 11)) continue;
    T.felder.push({ x, y, w, h, a: (r() - 0.5) * 0.7 }); k++;
  }
  for (const f of T.felder) {
    const c = Math.cos(f.a), s = Math.sin(f.a), D = 0.44;
    for (let u = -f.w; u <= f.w; u += D) for (let v = -f.h; v <= f.h; v += D) {
      const px = u + (r() - 0.5) * 0.26, py = v + (r() - 0.5) * 0.26, x = f.x + px * c - py * s, y = f.y + px * s + py * c;
      if (feldTiefe(f, x, y) < 0.15 || !drin(x, y) || amWeg(x, y, 2) || Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + 1.4 || T.teile.some((t) => t.platz > 1.2 && Math.hypot(t.x - x, t.y - y) < t.platz * 0.75)) continue;
      T.halme.push({ id: 'halmbund', x, y, s: 0.9 + r() * 0.35, a: (r() - 0.5) * 0.5, f: r(), feld: true });
    }
  }
  // Einzelne Halme und Blumen lockern den freien Boden auf
  for (let i = 0; i < 1000; i++) {
    const [x, y] = irgendwo(3, RADIUS + 3); if (Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + 1 || amWeg(x, y, 1.6)) continue;
    const z = r(); T.halme.push({ id: z < 0.12 ? 'stachelkraut' : z < 0.5 && welt.blumen ? 'blume' : 'halmbund', x, y, s: z < 0.12 ? 0.6 + r() * 0.4 : 0.5 + r() * 0.3, a: r() * (z < 0.5 ? TAU : 0.6), f: r() });
  }
  return T;
}

/** Wie tief ein Punkt in einem Grasfeld liegt (abgerundetes Rechteck); negativ: außerhalb. */
export function feldTiefe(f, x, y) {
  const c = Math.cos(f.a), s = Math.sin(f.a), dx = x - f.x, dy = y - f.y, u = Math.abs(dx * c + dy * s) - f.w + 1.2, v = Math.abs(-dx * s + dy * c) - f.h + 1.2;
  return 1.2 - Math.hypot(Math.max(u, 0), Math.max(v, 0)) - Math.min(Math.max(u, v), 0);
}

function abstandStrecke(x, y, [x0, y0], [x1, y1]) {
  const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
}

// ------------------------------------------------------------------ Fluss und Höhe
export function flussMitte(T, x) {
  return 21 + 7 * Math.sin(x * 0.055 + T.phase) + 2.5 * Math.sin(x * 0.13 + T.phase2);
}

/** 'fluss' | 'bruecke' | null */
export function untergrund(T, x, y) {
  for (const b of T.bruecken) if (Math.abs(x - b.x) < BRUECKE.breite / 2 && Math.abs(y - b.y) < BRUECKE.laenge / 2) return 'bruecke';
  return Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 - 0.5 ? 'fluss' : null;
}

/** Bodenhöhe: flach, im Flussbett tiefer, hinter dem Rand ansteigend. */
export function bodenHoehe(T, x, y) {
  const d = FLUSS_BREITE / 2 - Math.abs(y - flussMitte(T, x));
  const bett = clamp(d / 1.6, 0, 1), rand = Math.max(0, Math.hypot(x, y) - RADIUS - 1);
  return -TIEFE * bett * bett * (3 - 2 * bett) + rand * rand * 0.012;
}

/** Höhe, auf der Figuren stehen (auf Brücken über dem Wasser). */
export function standHoehe(T, x, y) {
  return untergrund(T, x, y) === 'bruecke' ? 0.16 : bodenHoehe(T, x, y);
}

// ------------------------------------------------------------------ Hindernisse
const ZELLE = 4;
const zkey = (cx, cy) => (cx + 100) * 200 + cy + 100;

export function hindernis(T, x, y, r) {
  const o = { x, y, r };
  for (let cx = Math.floor((x - r - 1.8) / ZELLE); cx <= Math.floor((x + r + 1.8) / ZELLE); cx++)
    for (let cy = Math.floor((y - r - 1.8) / ZELLE); cy <= Math.floor((y + r + 1.8) / ZELLE); cy++) {
      const k = zkey(cx, cy);
      if (!T.hindernisse.has(k)) T.hindernisse.set(k, []);
      T.hindernisse.get(k).push(o);
    }
}

/** Schiebt einen Körper {x, y, r} aus Hindernissen und zurück auf die Karte. Liefert die letzte Schubrichtung oder null. */
export function schiebeHeraus(T, k) {
  let hit = null;
  const liste = T.hindernisse.get(zkey(Math.floor(k.x / ZELLE), Math.floor(k.y / ZELLE)));
  if (liste) for (const o of liste) {
    const dx = k.x - o.x, dy = k.y - o.y, min = k.r + o.r, d2 = dx * dx + dy * dy;
    if (d2 >= min * min) continue;
    const d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d;
    k.x += nx * (min - d); k.y += ny * (min - d);
    hit = { nx, ny };
  }
  const d = Math.hypot(k.x, k.y);
  if (d > RADIUS) { k.x *= RADIUS / d; k.y *= RADIUS / d; hit = { nx: -k.x / RADIUS, ny: -k.y / RADIUS }; }
  return hit;
}
