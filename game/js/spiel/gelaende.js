// Aufbau einer Welt: runde Karte mit Fluss, Brücken, Wegenetz, Orten (Altäre und Schätze), Gebäuden, Felsketten, Hainen und Grasfeldern.
// Großes steht in Gruppen beisammen, dazwischen bleibt freie Fläche zum Kämpfen.
// Reine Rechnung ohne Grafik; gleicher Startwert ergibt die gleiche Karte.

import { seeded, clamp, TAU } from '../core/util.js';

export const RADIUS = 124;          // begehbarer Bereich
export const FLUSS_BREITE = 7.5;
export const BRUECKE = { breite: 4.9, laenge: 11.5 };
const TIEFE = 0.55;
/** Verlauf des Flusses als Summe von Wellen [Ausschlag, Frequenz]; grafik/boden.js baut daraus auch den Shader. Die letzte, lange Welle ist bei x = 0 null, damit der Start trocken bleibt. */
export const FLUSS = { mitte: 21, wellen: [[7, 0.055], [2.5, 0.13]], bogen: [12, 0.019] };
const BRUECKEN_X = [-95, -58, -21, 22, 59, 96], ORTE = 12, ABSTAND_ORTE = 32;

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

/** Merkt sich Teile nach Feldern, damit die Frage „steht hier schon etwas?“ auf großen Karten schnell bleibt. */
class Raster {
  constructor() { this.felder = new Map(); }
  liste(x, y) { const k = Math.floor(x / 8) * 1000 + Math.floor(y / 8); let l = this.felder.get(k); if (!l) this.felder.set(k, (l = [])); return l; }
  dazu(t) { this.liste(t.x, t.y).push(t); }
  /** Erfüllt ein Teil im Umkreis von `weit` Metern die Bedingung fn(teil, abstand)? */
  gibt(x, y, weit, fn) {
    for (let a = Math.floor((x - weit) / 8); a <= Math.floor((x + weit) / 8); a++) for (let b = Math.floor((y - weit) / 8); b <= Math.floor((y + weit) / 8); b++)
      for (const t of this.felder.get(a * 1000 + b) || []) if (fn(t, Math.hypot(t.x - x, t.y - y))) return true;
    return false;
  }
}
const PLATZ_MAX = 5;

/** T.orte: Lichtungen { x, y, r } mit Altar (T.altaere) oder Schatz (T.schaetze); T.plan: Großes für die Karte am Bildschirm. */
export function baueGelaende(welt, seed) {
  const r = seeded(seed);
  const T = { welt, teile: [], halme: [], felder: [], wege: [], bruecken: [], orte: [], altaere: [], schaetze: [], hindernisse: new Map(), phase: r() * TAU, phase2: r() * TAU, phase3: r() * TAU };
  const raster = new Raster(), dazu = (t) => { T.teile.push(t); raster.dazu(t); };
  const frei = (x, y, abstand, rand = 0.5) => {
    if (Math.hypot(x, y) < 7 + abstand) return false;
    if (Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + abstand + rand) return false;
    for (const b of T.bruecken) if (Math.abs(x - b.x) < 3.5 + abstand && Math.abs(y - b.y) < 10 + abstand) return false;
    for (const o of T.orte) if (Math.hypot(x - o.x, y - o.y) < 6 + abstand) return false;
    return true;
  };
  const naheTeil = (x, y, d) => raster.gibt(x, y, d + PLATZ_MAX, (t, w) => w < d + (t.platz || 1));
  const setze = (id, x, y, s, a, platz) => {
    dazu({ id, x, y, s, a, platz });
    const c = Math.cos(a), si = Math.sin(a);
    for (const [dx, dy, rad] of KOLLISION[id] || []) hindernis(T, x + (dx * c + dy * si) * s, y + (-dx * si + dy * c) * s, rad * s);
  };
  const eins = (liste) => liste[(r() * liste.length) | 0];
  const irgendwo = (innen, aussen) => { const a = r() * TAU, d = Math.sqrt(innen * innen + r() * (aussen * aussen - innen * innen)); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const drin = (x, y) => Math.hypot(x, y) < RADIUS - 1;
  /** Wechsel von dichtem Wald und offenem Land in breiten Flecken. */
  const wald = (x, y) => Math.sin(x * 0.041 + T.phase2) + Math.sin(y * 0.047 + T.phase3) > 0.25;

  baueBruecken(T);
  // Orte: die ersten drei nah am Start, die übrigen über die ganze Karte verteilt
  for (let i = 0; T.orte.length < ORTE && i < 1500; i++) {
    const [x, y] = T.orte.length < 3 ? irgendwo(32, 40) : irgendwo(34, RADIUS - 17);
    if (Math.abs(y - flussMitte(T, x)) < 15 || T.orte.some((o) => Math.hypot(o.x - x, o.y - y) < ABSTAND_ORTE) || T.bruecken.some((b) => Math.hypot(b.x - x, b.y - y) < 17)) continue;
    const schatz = T.orte.length > 2 && T.orte.length % 2 === 1, o = { x, y, r: 4.2 }; T.orte.push(o); (schatz ? T.schaetze : T.altaere).push(o);
    if (!schatz) { dazu({ id: 'altar', x, y, s: 1.15, a: 0, platz: 4 }); hindernis(T, x, y, 0.75); }
  }
  T.orte.forEach((o, i) => umringe(o, i % 3));
  /** Was um einen Ort steht: Gebäude, ein Kreis aus Felsen oder hohe Bäume, immer mit Lücken zum Durchlaufen. */
  function umringe(o, art) {
    const n = art === 0 ? 5 : 8, a0 = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + (r() - 0.5) * 0.3) / n) * TAU, id = art === 0 ? eins(welt.bauten) : art === 1 ? eins(['findling', 'findling2']) : eins(welt.baeume), p = art === 0 ? PLATZ[id] : 1.6;
      const d = art === 0 ? 11 + r() * 2.5 : 9.5 + r() * 1.5, x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d;
      if (!drin(x, y) || !frei(x, y, p * 0.9) || naheTeil(x, y, art === 0 ? p + 1.6 : 2.6)) continue;
      setze(id, x, y, art === 0 ? 1.4 + r() * 0.2 : art === 1 ? 1.1 + r() * 0.5 : 1.3 + r() * 0.5, id === 'huette' || id === 'schmiede' ? (r() - 0.5) * 0.9 : r() * TAU, p);
    }
  }

  // Einzelne Bauten dazwischen
  for (let i = 0, n = 0; n < 26 && i < 900; i++) {
    const id = welt.bauten[n % welt.bauten.length], [x, y] = irgendwo(13, RADIUS - 9), p = PLATZ[id];
    if (!frei(x, y, p) || naheTeil(x, y, p + 2.5)) continue;
    setze(id, x, y, 1.4 + r() * 0.2, id === 'huette' || id === 'schmiede' ? (r() - 0.5) * 0.9 : r() * TAU, p);
    n++;
  }
  baueWege(T, r);

  // Laternen am Wegrand
  for (const w of T.wege) for (let i = 1; i < w.length; i++) {
    const [x0, y0] = w[i - 1], [x1, y1] = w[i], l = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 5; d < l; d += 12) {
      const x = x0 + ((x1 - x0) * d) / l + (-(y1 - y0) / l) * 2.1, y = y0 + ((y1 - y0) * d) / l + ((x1 - x0) / l) * 2.1;
      if (frei(x, y, 0.4) && !naheTeil(x, y, 3)) { dazu({ id: 'laterne', x, y, s: 1.15, a: r() * TAU, platz: 0.5 }); hindernis(T, x, y, 0.28); }
    }
  }
  // Erst grob nach Feldern fragen: Die meisten Punkte liegen weit weg von jedem Weg
  const wegnah = new Set(), wegfeld = (x, y) => Math.floor(x / 4) * 1000 + Math.floor(y / 4);
  for (const w of T.wege) for (let i = 1; i < w.length; i++) { const [[x0, y0], [x1, y1]] = [w[i - 1], w[i]], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2); for (let k = 0; k <= n; k++) for (let a = -8; a <= 8; a += 4) for (let b = -8; b <= 8; b += 4) wegnah.add(wegfeld(x0 + ((x1 - x0) * k) / n + a, y0 + ((y1 - y0) * k) / n + b)); }
  /** Liegt der Punkt näher als d (höchstens 6 m) an einem Weg? */
  const amWeg = (x, y, d) => wegnah.has(wegfeld(x, y)) && T.wege.some((w) => w.some((p, i) => i && abstandStrecke(x, y, w[i - 1], p) < d));

  // Felsketten: Findlinge in einer geschwungenen Reihe, an beiden Enden kleiner
  for (let k = 0, i = 0; k < 54 && i < 900; i++) {
    const [x0, y0] = irgendwo(13, RADIUS - 6), n = 3 + ((r() * 4) | 0), gross = 1 + r() * 0.75; let a = r() * TAU, x = x0, y = y0; const kette = [];
    for (let j = 0; j < n; j++) { const s = gross * (0.62 + 0.55 * Math.sin((Math.PI * (j + 0.6)) / (n + 0.2))); kette.push([x, y, s]); x += Math.cos(a) * s * 1.75; y += Math.sin(a) * s * 1.75; a += (r() - 0.5) * 0.9; }
    if (!kette.every(([x, y, s]) => drin(x, y) && frei(x, y, s * 1.6) && !naheTeil(x, y, s * 1.4 + 2.4) && !amWeg(x, y, s * 1.3 + 2.4))) continue;
    for (const [x, y, s] of kette) setze(r() < 0.55 ? 'findling' : 'findling2', x, y, s, r() * TAU, s * 1.3);
    const [ex, ey, es] = kette[(r() * n) | 0];
    for (let j = 0; j < 4; j++) { const w = r() * TAU, d = es * 1.5 + 0.5 + r() * 0.8, bx = ex + Math.cos(w) * d, by = ey + Math.sin(w) * d; if (frei(bx, by, 0.6)) dazu({ id: r() < 0.6 ? 'strauch' : 'stachelkraut', x: bx, y: by, s: 0.9 + r() * 0.6, a: r() * TAU, platz: 0.4 }); }
    k++;
  }
  // Haine: ein, zwei große Bäume, darum Sträucher und Kleines. Im Wald dicht, im offenen Land nur ab und zu
  for (let k = 0, i = 0; k < 134 && i < 2400; i++) {
    const [hx, hy] = irgendwo(10, RADIUS - 2);
    if ((!wald(hx, hy) && r() < 0.72) || !drin(hx, hy) || !frei(hx, hy, 1.6) || naheTeil(hx, hy, 3.2) || amWeg(hx, hy, 3)) continue;
    k++; const n = 1 + ((r() * 2.4) | 0);
    for (let j = 0; j < n; j++) { const x = hx + (j ? (r() - 0.5) * 7 : 0), y = hy + (j ? (r() - 0.5) * 7 : 0); if (drin(x, y) && frei(x, y, 1) && !naheTeil(x, y, j ? 1.9 : 0) && !amWeg(x, y, 2.4)) setze(eins(welt.baeume), x, y, 1.05 + r() * 0.6, r() * TAU, 1.1); }
    for (let j = 0; j < 5; j++) { const w = r() * TAU, d = 1.6 + r() * 2.8, x = hx + Math.cos(w) * d, y = hy + Math.sin(w) * d, id = eins(welt.klein); if (drin(x, y) && frei(x, y, 0.6) && !naheTeil(x, y, 0.5) && !amWeg(x, y, 2)) setze(id, x, y, 0.9 + r() * 0.6, r() * TAU, 0.6); }
  }
  // Dichter Rand: verdeckt das Ende der Welt
  for (let i = 0; i < 570; i++) {
    const a = r() * TAU, d = RADIUS + 1.8 + r() ** 1.4 * 17, fels = r() < 0.4;
    T.teile.push({ id: fels ? (r() < 0.5 ? 'findling' : 'findling2') : eins(welt.baeume), x: Math.cos(a) * d, y: Math.sin(a) * d, s: (fels ? 1.5 : 1.25) + r() * 0.9, a: r() * TAU, rand: true });
  }
  // Grasfelder: dichte, klar begrenzte Flächen, meist im offenen Land
  for (let k = 0, i = 0; k < 74 && i < 1200; i++) {
    const [x, y] = irgendwo(9, RADIUS - 6), w = 4 + r() * 5, h = 3 + r() * 3.5;
    if ((wald(x, y) && r() < 0.6) || Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + h * 0.5 || T.felder.some((f) => Math.hypot(f.x - x, f.y - y) < 11)) continue;
    T.felder.push({ x, y, w, h, a: (r() - 0.5) * 0.7 }); k++;
  }
  for (const f of T.felder) {
    const c = Math.cos(f.a), s = Math.sin(f.a), D = 0.44;
    for (let u = -f.w; u <= f.w; u += D) for (let v = -f.h; v <= f.h; v += D) {
      const px = u + (r() - 0.5) * 0.26, py = v + (r() - 0.5) * 0.26, x = f.x + px * c - py * s, y = f.y + px * s + py * c;
      if (feldTiefe(f, x, y) < 0.15 || !drin(x, y) || Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + 1.4 || amWeg(x, y, 2) || raster.gibt(x, y, PLATZ_MAX * 0.75, (t, d) => t.platz > 1.2 && d < t.platz * 0.75)) continue;
      T.halme.push({ id: 'halmbund', x, y, s: 0.9 + r() * 0.35, a: (r() - 0.5) * 0.5, f: r(), feld: true });
    }
  }
  // Einzelne Halme und Blumen lockern den freien Boden auf
  for (let i = 0; i < 3900; i++) {
    const [x, y] = irgendwo(3, RADIUS + 3); if (Math.abs(y - flussMitte(T, x)) < FLUSS_BREITE / 2 + 1 || amWeg(x, y, 1.6)) continue;
    const z = r(); T.halme.push({ id: z < 0.12 ? 'stachelkraut' : z < 0.5 && welt.blumen ? 'blume' : 'halmbund', x, y, s: z < 0.12 ? 0.6 + r() * 0.4 : 0.5 + r() * 0.3, a: r() * (z < 0.5 ? TAU : 0.6), f: r() });
  }
  T.plan = T.teile.filter((t) => t.platz > 2);
  return T;
}

/** Brücken dort, wo der Fluss in der Nähe der gedachten Stelle am geradesten fließt. */
function baueBruecken(T) {
  for (const mitte of BRUECKEN_X) {
    let x = mitte, steil = Infinity;
    for (let q = mitte - 7; q <= mitte + 7; q += 0.5) { const s = Math.abs(flussMitte(T, q + 1) - flussMitte(T, q - 1)); if (s < steil) { steil = s; x = q; } }
    const y = flussMitte(T, x); if (Math.hypot(x, y) > RADIUS - 14) continue;
    T.bruecken.push({ x, y });
    // Geländer halten auf, die Lauffläche bleibt frei
    for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) hindernis(T, x + s * (BRUECKE.breite / 2 + 0.1), y + k * 1.25, 0.32);
  }
}

/** Ein Wegenetz vom Start zu allen Orten und über alle Brücken: Jeder Punkt hängt am nächsten, der schon am Netz ist. */
function baueWege(T, r) {
  const ufer = (x, y) => (y < flussMitte(T, x) ? -1 : 1), offen = [...T.orte.map((o) => ({ x: o.x, y: o.y, u: ufer(o.x, o.y) })), ...T.bruecken.flatMap((b) => [-1, 1].map((u) => ({ x: b.x, y: b.y + u * 8, u, bruecke: b })))], netz = [{ x: 0, y: 0, u: ufer(0, 0) }];
  const nass = (a, b) => { for (let k = 0.1; k < 0.95; k += 0.1) if (Math.abs(a.y + (b.y - a.y) * k - flussMitte(T, a.x + (b.x - a.x) * k)) < 5) return true; return false; };
  const weite = (a, b) => (a.bruecke && a.bruecke === b.bruecke ? 0 : a.u !== b.u ? Infinity : Math.hypot(a.x - b.x, a.y - b.y) * (nass(a, b) ? 4 : 1));
  while (offen.length) {
    let von, zu, best = Infinity; for (const a of netz) for (const b of offen) { const w = weite(a, b); if (w < best) { best = w; von = a; zu = b; } }
    if (!zu) return;
    offen.splice(offen.indexOf(zu), 1); netz.push(zu);
    const knick = best * 0.22, mitte = von.bruecke === zu.bruecke && zu.bruecke ? [zu.bruecke.x, zu.bruecke.y] : [(von.x + zu.x) / 2 + (r() - 0.5) * knick, (von.y + zu.y) / 2 + (r() - 0.5) * knick];
    T.wege.push([[von.x, von.y], mitte, [zu.x, zu.y]]);
  }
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
const TEILUNG = 8, WEIT = RADIUS + 40;
/** Höhe des Flusses an der Stelle x, aus einer Tabelle gemittelt: Beim Bau einer Karte wird hunderttausendfach danach gefragt. */
export function flussMitte(T, x) {
  const t = (T.fluss ??= Float64Array.from({ length: 2 * WEIT * TEILUNG + 2 }, (_, i) => verlauf(T, i / TEILUNG - WEIT))), k = clamp((x + WEIT) * TEILUNG, 0, t.length - 2), i = Math.floor(k);
  return t[i] + (t[i + 1] - t[i]) * (k - i);
}
function verlauf(T, x) {
  const [[a, f], [b, g]] = FLUSS.wellen, [c, h] = FLUSS.bogen;
  return FLUSS.mitte + a * Math.sin(x * f + T.phase) + b * Math.sin(x * g + T.phase2) + c * (Math.sin(x * h + T.phase3) - Math.sin(T.phase3));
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
