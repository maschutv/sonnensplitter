// Aufbau einer Welt: runde Karte mit Fluss, zwei Brücken, Wegen, Gebäuden, Hainen und Altären.
// Reine Rechnung ohne Grafik; gleicher Startwert ergibt die gleiche Karte.

import { seeded, clamp, TAU } from '../core/util.js';

export const RADIUS = 62;           // begehbarer Bereich
export const FLUSS_BREITE = 7.5;
export const BRUECKE = { breite: 4.9, laenge: 11.5 };
const TIEFE = 0.55;

// Kollisionskreise je Modell: [dx, dy, radius] vor der Drehung
const wand = (n, len, r) => Array.from({ length: n }, (_, i) => [-len / 2 + (len * (i + 0.5)) / n, 0, r]);
const KOLLISION = {
  baum_rund: [[0, 0, 0.45]], baum_hoch: [[0, 0, 0.4]], leuchtpilz: [[0, 0, 0.7]], fels: [[0, 0, 0.9]], busch: [],
  baum_tot: [[0, 0, 0.45]], basalt: [[0, 0, 1.05]], lavaschlot: [[0, 0, 1.1]], rippen: [[0, -0.8, 0.8], [0, 0.8, 0.8]],
  kristallbaum: [[0, 0, 0.4]], kristallgruppe: [[0, 0, 0.75]], monolith: [[0, 0, 0.65]], schwebestein: [],
  huette: [[0, 0, 1.85]], turmruine: [[0, 0, 1.95]], sternwarte: [[0, 0, 1.95]],
  schmiede: [...wand(4, 3.8, 0.7).map(([x, , r]) => [x, -0.8, r]), [-1.75, 0.3, 0.45], [1.75, 0.3, 0.45]],
  bogen: [[-1.7, 0, 0.6], [1.7, 0, 0.6]], mauer: wand(5, 4, 0.42),
  tempel: [[-1.85, -1.15, 0.45], [-0.62, -1.15, 0.45], [0.62, -1.15, 0.45], [1.85, -1.15, 0.45], [-1.85, 1.15, 0.45], [-0.62, 1.15, 0.45], [0.62, 1.15, 0.45], [1.85, 1.15, 0.45], [0, -0.2, 0.6]],
};
const PLATZ = { huette: 3.4, turmruine: 3.2, sternwarte: 3.2, schmiede: 3.8, bogen: 3.2, mauer: 2.8, tempel: 4.4 };

export function baueGelaende(welt, seed) {
  const r = seeded(seed);
  const T = { welt, teile: [], halme: [], wege: [], bruecken: [], altaere: [], hindernisse: new Map(), phase: r() * TAU, phase2: r() * TAU };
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
  for (let i = 0, n = 0; n < 13 && i < 300; i++) {
    const id = welt.bauten[n % welt.bauten.length], a = r() * TAU, d = 13 + r() * 40, x = Math.cos(a) * d, y = Math.sin(a) * d;
    const p = PLATZ[id];
    if (!frei(x, y, p) || naheTeil(x, y, p + 2.5)) continue;
    setze(id, x, y, 1.15 + r() * 0.2, id === 'huette' || id === 'schmiede' ? (r() - 0.5) * 0.9 : r() * TAU, p);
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
  // Haine und Einzelstücke
  const amWeg = (x, y, d) => T.wege.some((w) => w.some((p, i) => i && abstandStrecke(x, y, w[i - 1], p) < d));
  for (let h = 0; h < 58; h++) {
    const a = r() * TAU, d = 12 + r() * 48, hx = Math.cos(a) * d, hy = Math.sin(a) * d, n = 3 + ((r() * 5) | 0);
    for (let i = 0; i < n; i++) {
      const x = hx + (r() - 0.5) * 11, y = hy + (r() - 0.5) * 11, gross = r() < 0.55;
      const id = (gross ? welt.baeume : welt.klein)[(r() * (gross ? welt.baeume : welt.klein).length) | 0];
      if (Math.hypot(x, y) > RADIUS || !frei(x, y, 1) || naheTeil(x, y, 1.7) || amWeg(x, y, 2.6)) continue;
      setze(id, x, y, 0.8 + r() * 0.55, r() * TAU, 0.9);
    }
  }
  // Dichter Rand: verdeckt das Ende der Welt
  for (let i = 0; i < 330; i++) {
    const a = r() * TAU, d = RADIUS + 1.5 + r() ** 1.4 * 17;
    T.teile.push({ id: welt.baeume[(r() * welt.baeume.length) | 0], x: Math.cos(a) * d, y: Math.sin(a) * d, s: 1.15 + r() * 0.9, a: r() * TAU, rand: true });
  }
  for (let i = 0; i < 15000; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * (RADIUS + 6), x = Math.cos(a) * d, y = Math.sin(a) * d;
    // Gras wächst in Flecken, nicht auf Wegen und nicht im Fluss
    if (Math.sin(x * 0.31 + T.phase) + Math.sin(y * 0.27 + T.phase2) + Math.sin((x + y) * 0.13) < -0.35) continue;
    if (Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + 0.3 || amWeg(x, y, 1.5)) continue;
    T.halme.push({ id: welt.halme.length > 1 && r() < 0.06 ? welt.halme[1] : welt.halme[0], x, y, s: 0.75 + r() * 0.9, a: r() * TAU, f: r() });
  }
  return T;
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
