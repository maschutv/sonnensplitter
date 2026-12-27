// Verhalten der Gegner. Jede Funktion bekommt Richtung und Abstand zum Ziel p und liefert [x, y, Tempo];
// Angriffe kündigen sich an (warnung) und laufen über e.zustand mit der Restzeit e.zt.

import { rnd, TAU, turnTo, clamp } from '../core/util.js';
import { GEGNER } from '../daten/gegner.js';
import { emit, wucht, warnung, zone, feindschuss, trefferRunde } from './kampf.js';
import { RADIUS } from './gelaende.js';
import { neuerGegner, schwarmArt, MAX_GEGNER } from './schwarm.js';
import { zerspringt } from './alphas.js';

const zurueck = (e, cd) => { e.zustand = 'jagt'; e.clip = 'move'; e.cd = cd; };
const beginne = (e, zustand, zt, clip = 'attack') => { e.zustand = zustand; e.zt = zt; e.clip = clip; e.clipT = 0; e.los = false; };
const STEHT = [0, 0, 0];
/** Abstand halten: zu nah weicht er zurück, zu weit rückt er nach, dazwischen geht er seitwärts. */
const halte = (dx, dy, d, nah, weit) => (d < nah ? [-dx / d, -dy / d, 0.85] : d < weit ? [-dy / d, dx / d, 0.5] : [dx / d, dy / d, 1]);
/** Wohin das Ziel läuft. */
const voraus = (p, sek) => [p.x + (p.mx || 0) * sek, p.y + (p.my || 0) * sek];
const feuer = (G, x, y, r, dmg, dauer) => { if (G.zonen.length < 70) zone(G, { art: 'feuer', feind: true, x, y, r, dmg, takt: 0.5, dauer }); };

/** Umkreist das Ziel auf Abstand R und schnellt dann vor. */
const umkreist = (R, tempo, dauer) => (G, e, dt, dx, dy, d) => {
  if (e.zustand === 'rennt') { if ((e.zt -= dt) <= 0) zurueck(e, rnd(1.2, 2.8)); return [Math.cos(e.za), Math.sin(e.za), tempo]; }
  e.cd -= dt;
  if (e.cd <= 0 && d < R * 1.7) { beginne(e, 'rennt', dauer); e.za = Math.atan2(dy, dx); }
  const zug = clamp((d - R) / 2, -0.8, 1), seite = e.phase > Math.PI ? 1 : -1;
  if (d > R * 1.8) return [dx / d, dy / d, 1.1];
  return [(dx / d) * zug - (dy / d) * seite, (dy / d) * zug + (dx / d) * seite, 0.9];
};

export const VERHALTEN = {
  jagd(G, e, dt, dx, dy, d) { return [dx / d, dy / d, 1]; },
  bogen(G, e, dt, dx, dy, d) { // Falter: Schlangenlinie, dicht dran wird sie gerade
    const w = Math.sin(G.zeit * 3.2 + e.phase) * Math.min(0.95, d * 0.13), c = Math.cos(w), s = Math.sin(w);
    return [(dx * c - dy * s) / d, (dx * s + dy * c) / d, 1];
  },
  sturm(G, e, dt, dx, dy, d) {
    e.cd -= dt;
    if (e.zustand === 'zielt') {
      e.zt -= dt; e.face = turnTo(e.face, Math.atan2(dy, dx), 3 * dt);
      if (e.zt <= 0) { e.zustand = 'rennt'; e.zt = 0.95; e.za = e.face; emit(G, 'schnauben', { x: e.x, y: e.y }); }
      return [0, 0, 0];
    }
    if (e.zustand === 'rennt') { e.zt -= dt; if (e.zt <= 0) { e.zustand = 'jagt'; e.cd = rnd(2.5, 4); e.clip = 'move'; } return [Math.cos(e.za), Math.sin(e.za), 4.1]; }
    if (e.cd <= 0 && d < 8.5 && d > 2.5) {
      e.zustand = 'zielt'; e.zt = 0.6; e.clip = 'attack';
      warnung(G, { form: 'linie', x: e.x, y: e.y, a: Math.atan2(dy, dx), laenge: 10, breite: e.r * 2, dauer: 0.6, quelle: e, sanft: true, folgt: (g, w) => { w.x = e.x; w.y = e.y; w.a = e.face; } });
    }
    return [dx / d, dy / d, 1];
  },
  schuetze(G, e, dt, dx, dy, d) {
    e.cd -= dt;
    if (e.zustand === 'spuckt') {
      e.zt -= dt; e.face = turnTo(e.face, Math.atan2(dy, dx), 5 * dt);
      if (!e.los && e.zt < 0.35) { e.los = true; for (const w of e.elite ? [-0.3, 0, 0.3] : [0]) feindschuss(G, e.x + Math.cos(e.face) * 0.5, e.y + Math.sin(e.face) * 0.5, e.face + w, 7.2, e.dmg, e.farbe, { r: 0.3 }); emit(G, 'spuckt', { x: e.x, y: e.y }); }
      if (e.zt <= 0) { e.zustand = 'jagt'; e.clip = 'move'; }
      return [0, 0, 0];
    }
    if (e.cd <= 0 && d < 10) { e.zustand = 'spuckt'; e.zt = 0.8; e.cd = rnd(2.4, 3.8); e.los = false; e.clip = 'attack'; e.clipT = 0; }
    return d < 5.5 ? [-dx / d, -dy / d, 0.8] : d < 8 ? [-dy / d, dx / d, 0.5] : [dx / d, dy / d, 1];
  },
  sprengen(G, e, dt, dx, dy, d) {
    if (e.zustand === 'zuendet') {
      e.zt -= dt; e.blitz = Math.max(e.blitz, Math.sin(e.zt * 40) > 0 ? 0.7 : 0);
      if (e.zt <= 0) { e.hp = 0; e.dead = true; const R = 2.7 * (e.elite ? 1.5 : 1); emit(G, 'beben', { x: e.x, y: e.y, r: R, farbe: '#ff7a2a' }); wucht(G, 0, 0.2); trefferRunde(G, (x, y) => Math.hypot(x - e.x, y - e.y) < R + 0.3, e.dmg, e.x, e.y); G.gitter.query(e.x, e.y, R, (q) => { if (q !== e && !q.boss) { q.hp -= e.dmg * G.schwer.hp * 2; q.blitz = 1; q.vx += ((q.x - e.x) * 5) / q.masse; q.vy += ((q.y - e.y) * 5) / q.masse; } }); }
      return [0, 0, 0];
    }
    if (d < 1.9) { e.zustand = 'zuendet'; e.zt = 0.62; e.clip = 'attack'; e.clipT = 0; warnung(G, { form: 'kreis', x: e.x, y: e.y, r: 2.7 * (e.elite ? 1.5 : 1), dauer: 0.62, quelle: e, sanft: true, folgt: (g, w) => { w.x = e.x; w.y = e.y; } }); emit(G, 'zuender', { x: e.x, y: e.y }); }
    return [dx / d, dy / d, 1];
  },
  stampfer(G, e, dt, dx, dy, d) {
    e.cd -= dt;
    if (e.zustand === 'schlaegt') {
      e.zt -= dt;
      if (e.zt <= 0) { e.zustand = 'jagt'; e.clip = 'move'; }
      return [0, 0, 0];
    }
    if (e.cd <= 0 && d < 3.4) {
      e.zustand = 'schlaegt'; e.zt = 1.1; e.cd = rnd(2.2, 3.2); e.clip = 'attack'; e.clipT = 0; e.face = Math.atan2(dy, dx);
      const x = e.x + Math.cos(e.face) * 1.5, y = e.y + Math.sin(e.face) * 1.5, R = 2.7 * (e.elite ? 1.4 : 1);
      warnung(G, { form: 'kreis', x, y, r: R, dauer: 0.7, dmg: e.dmg, quelle: e, danach: (g, w) => { emit(g, 'beben', { x: w.x, y: w.y, r: R, farbe: '#59e6ff' }); wucht(g, 0, 0.28); } });
    }
    return [dx / d, dy / d, 1];
  },
  ringe(G, e, dt, dx, dy, d) {
    e.cd -= dt;
    if (e.zustand === 'wirkt') {
      e.zt -= dt;
      if (!e.los && e.zt < 0.45) { e.los = true; const n = e.elite ? 16 : 9; for (let i = 0; i < n; i++) feindschuss(G, e.x, e.y, e.face + (i / n) * TAU, 4.6, e.dmg, e.farbe, { r: 0.28 }); emit(G, 'ring', { x: e.x, y: e.y }); }
      if (e.zt <= 0) { e.zustand = 'jagt'; e.clip = 'move'; }
      return [0, 0, 0];
    }
    if (e.cd <= 0 && d < 11) { e.zustand = 'wirkt'; e.zt = 1; e.cd = rnd(3.6, 5); e.los = false; e.clip = 'attack'; e.clipT = 0; }
    return d < 5 ? [-dx / d, -dy / d, 0.9] : d < 7.5 ? [-dy / d, dx / d, 0.7] : [dx / d, dy / d, 1];
  },

  kreist: umkreist(4.6, 2.3, 0.75),
  stoesst: umkreist(6, 2.5, 0.95),

  /** Läuft in Schüben. */
  schub(G, e, dt, dx, dy, d) { return [dx / d, dy / d, 0.75 + 0.75 * Math.max(0, Math.sin(G.zeit * 2.4 + e.phase))]; },
  /** Treibt stoßweise, dazwischen fast Stillstand. */
  treibt(G, e, dt, dx, dy, d) { const w = Math.sin(e.phase + G.zeit * 0.8) * Math.min(0.6, d * 0.08), c = Math.cos(w), s = Math.sin(w); return [(dx * c - dy * s) / d, (dx * s + dy * c) / d, 0.4 + 1.5 * Math.max(0, Math.sin(G.zeit * 5.7 + e.phase))]; },

  /** Hinterlässt eine Feuerspur. */
  spur(G, e, dt, dx, dy, d) {
    if ((e.cd -= dt) <= 0 && d < 16) { e.cd = 0.5; feuer(G, e.x, e.y, 0.8 * (e.elite ? 1.6 : 1), e.dmg * 0.5, 2.6); }
    const w = Math.sin(G.zeit * 2 + e.phase) * Math.min(1.1, d * 0.16), c = Math.cos(w), s = Math.sin(w);
    return [(dx * c - dy * s) / d, (dx * s + dy * c) / d, 1];
  },

  /** Duckt sich und springt auf die Stelle, an der das Ziel gleich ist. Die Höhe steckt in der Bewegung des Modells. */
  springt(G, e, dt, dx, dy, d, p) {
    if (e.zustand === 'springt') {
      e.zt -= dt; const k = clamp((1.1 - e.zt - 0.46) / 0.57, 0, 1); e.luft = k > 0 && k < 1;
      e.x = e.x0 + (e.x1 - e.x0) * k; e.y = e.y0 + (e.y1 - e.y0) * k; e.face = Math.atan2(e.y1 - e.y0, e.x1 - e.x0);
      if (e.zt <= 0) { e.luft = false; zurueck(e, rnd(2.2, 3.6)); }
      return STEHT;
    }
    e.cd -= dt;
    if (e.cd <= 0 && d < 8 && d > 2.2) {
      beginne(e, 'springt', 1.1); [e.x1, e.y1] = voraus(p, 0.4); e.x0 = e.x; e.y0 = e.y;
      warnung(G, { form: 'kreis', x: e.x1, y: e.y1, r: 1.5 * (e.elite ? 1.5 : 1), dauer: 1.03, dmg: e.dmg, quelle: e, sanft: true, danach: (g, w) => emit(g, 'platzer', { x: w.x, y: w.y, r: w.r, farbe: e.farbe }) });
    }
    return [dx / d, dy / d, 1];
  },

  /** Taucht unter, ist dort nicht zu treffen, und bricht unter dem Ziel hervor. */
  graebt(G, e, dt, dx, dy, d) {
    if (e.zustand === 'unten') { if ((e.zt -= dt) > 0 && d > 1) return [dx / d, dy / d, 1.75]; e.zustand = 'lauert'; e.zt = 0.6; warnung(G, { form: 'kreis', x: e.x, y: e.y, r: 1.8 * (e.elite ? 1.5 : 1), dauer: 0.6, dmg: e.dmg, quelle: e, danach: (g, w) => { emit(g, 'beben', { x: w.x, y: w.y, r: w.r, farbe: '#c89a5a' }); e.tief = false; beginne(e, 'steigt', 0.8); } }); return STEHT; }
    if (e.zustand === 'lauert') return STEHT;
    if (e.zustand === 'steigt') { if ((e.zt -= dt) <= 0) zurueck(e, rnd(3.5, 5.5)); return STEHT; }
    if ((e.cd -= dt) <= 0 && d < 15) { beginne(e, 'unten', 4.5, 'cast'); e.tief = true; emit(G, 'platzer', { x: e.x, y: e.y, r: 1.1, farbe: '#c89a5a' }); }
    return [dx / d, dy / d, 1];
  },

  /** Schlägt zu wie ein Riese und heilt ab und zu alle um sich. */
  heilt(G, e, dt, dx, dy, d, p) {
    if ((e.heil = (e.heil ?? 3) - dt) <= 0) {
      e.heil = 5; let n = 0; G.gitter.query(e.x, e.y, 6, (q) => { if (q !== e && !q.boss && q.hp < q.maxHp) { q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.3); n++; } });
      if (n) emit(G, 'platzer', { x: e.x, y: e.y, r: 6, farbe: '#7dffa0' });
    }
    return VERHALTEN.stampfer(G, e, dt, dx, dy, d, p);
  },

  /** Verschwindet und taucht hinter dem Ziel wieder auf. */
  blinzelt(G, e, dt, dx, dy, d, p) {
    if (e.zustand === 'weg') {
      if ((e.zt -= dt) > 0) return STEHT;
      const a = (p.face ?? rnd(0, TAU)) + Math.PI + rnd(-0.5, 0.5); e.x = p.x + Math.cos(a) * 1.9; e.y = p.y + Math.sin(a) * 1.9; e.face = Math.atan2(p.y - e.y, p.x - e.x);
      emit(G, 'platzer', { x: e.x, y: e.y, r: 0.9, farbe: e.farbe }); beginne(e, 'kratzt', 0.8);
      warnung(G, { form: 'kreis', x: e.x + Math.cos(e.face) * 1.3, y: e.y + Math.sin(e.face) * 1.3, r: 1.5 * (e.elite ? 1.4 : 1), dauer: 0.56, dmg: e.dmg, quelle: e, sanft: true });
      return STEHT;
    }
    if (e.zustand === 'kratzt') { if ((e.zt -= dt) <= 0) zurueck(e, rnd(3, 4.6)); return STEHT; }
    if ((e.cd -= dt) <= 0 && d < 11 && d > 2.5) { beginne(e, 'weg', 0.3, 'cast'); emit(G, 'platzer', { x: e.x, y: e.y, r: 0.7, farbe: e.farbe }); }
    return [dx / d, dy / d, 1];
  },

  /** Schießt im hohen Bogen dorthin, wo das Ziel gleich steht. */
  moerser(G, e, dt, dx, dy, d, p) {
    if (e.zustand === 'laedt') {
      e.zt -= dt; e.face = turnTo(e.face, Math.atan2(dy, dx), 3 * dt);
      if (!e.los && e.zt < 0.5) {
        e.los = true; emit(G, 'spuckt', { x: e.x, y: e.y });
        for (let i = 0; i < (e.elite ? 3 : 1); i++) { const [zx, zy] = voraus(p, 0.7), x = zx + rnd(-1, 1) * (1 + i * 1.6), y = zy + rnd(-1, 1) * (1 + i * 1.6), r = 2; emit(G, 'meteor', { x, y, r, dauer: 1.2, feind: true }); warnung(G, { form: 'kreis', x, y, r, dauer: 1.2, dmg: e.dmg, danach: (g) => { emit(g, 'beben', { x, y, r, farbe: '#ff8126' }); } }); }
      }
      if (e.zt <= 0) zurueck(e, rnd(3, 4.4)); return STEHT;
    }
    if ((e.cd -= dt) <= 0 && d < 12.5) beginne(e, 'laedt', 1);
    return halte(dx, dy, d, 6.5, 10);
  },

  /** Speit einen Feuerkegel. */
  speit(G, e, dt, dx, dy, d) {
    if (e.zustand === 'speit') { if ((e.zt -= dt) <= 0) zurueck(e, rnd(2.4, 3.6)); return STEHT; }
    if ((e.cd -= dt) <= 0 && d < 4.4) {
      beginne(e, 'speit', 1); e.face = Math.atan2(dy, dx);
      warnung(G, { form: 'kegel', x: e.x, y: e.y, a: e.face, r: 5 * (e.elite ? 1.35 : 1), winkel: 0.95, dauer: 0.66, dmg: e.dmg, quelle: e, danach: (g, w) => { for (let i = 1; i < 11; i++) { const a = w.a + rnd(-0.45, 0.45), l = (i / 11) * w.r; emit(g, 'spur', { x: w.x + Math.cos(a) * l, y: w.y + Math.sin(a) * l, farbe: i % 2 ? '#ff7a2a' : '#ffc846' }); } emit(g, 'zuender', { x: w.x, y: w.y }); } });
    }
    return d < 2.6 ? [-dy / d, dx / d, 0.6] : [dx / d, dy / d, 1];
  },

  /** Reißt mit dem Hammer eine glühende Furche auf. */
  furcht(G, e, dt, dx, dy, d) {
    if (e.zustand === 'schlaegt') { if ((e.zt -= dt) <= 0) zurueck(e, rnd(2.4, 3.6)); return STEHT; }
    if ((e.cd -= dt) <= 0 && d < 7.5) {
      beginne(e, 'schlaegt', 1.1); e.face = Math.atan2(dy, dx);
      warnung(G, { form: 'linie', x: e.x, y: e.y, a: e.face, laenge: 9, breite: 2.1 * (e.elite ? 1.5 : 1), dauer: 0.74, dmg: e.dmg, quelle: e, danach: (g, w) => { for (let i = 1; i < 5; i++) { const x = w.x + Math.cos(w.a) * i * 2, y = w.y + Math.sin(w.a) * i * 2; emit(g, 'beben', { x, y, r: 1.4, farbe: '#ff6a1a' }); if (i % 2 === 0) feuer(g, x, y, 1.1, e.dmg * 0.25, 2.2); } wucht(g, 0, 0.28); } });
    }
    return [dx / d, dy / d, 1];
  },

  /** Zielt sichtbar, hält dann die Richtung und brennt eine Linie. */
  strahlt(G, e, dt, dx, dy, d) {
    if (e.zustand === 'strahlt') { e.zt -= dt; if (e.zt > 0.85) e.face = turnTo(e.face, Math.atan2(dy, dx), 2.6 * dt); if (e.zt <= 0) zurueck(e, rnd(2.8, 4.4)); return STEHT; }
    if ((e.cd -= dt) <= 0 && d < 11) {
      beginne(e, 'strahlt', 1.5); e.face = Math.atan2(dy, dx);
      warnung(G, { form: 'linie', x: e.x, y: e.y, a: e.face, laenge: 13, breite: 1.1 * (e.elite ? 1.8 : 1), dauer: 1.05, dmg: e.dmg, quelle: e, folgt: (g, w) => { w.x = e.x; w.y = e.y; w.a = e.face; }, danach: (g, w) => emit(g, 'strahl', { x: w.x, y: w.y, a: w.a, len: w.laenge, breite: w.breite, farbe: e.farbe }) });
    }
    return halte(dx, dy, d, 5, 8.5);
  },

  /** Rückt hinter dem Schild vor; nach dem Stoß ist er eine Weile offen (siehe treffer in kampf.js). */
  schildet(G, e, dt, dx, dy, d) {
    if (e.zustand === 'offen') { e.zt -= dt; e.offen = e.zt < 1.25 && e.zt > 0.2; if (e.zt <= 0) { e.offen = false; zurueck(e, rnd(1.4, 2.4)); } return STEHT; }
    if ((e.cd -= dt) <= 0 && d < 2.6) { beginne(e, 'offen', 1.9); warnung(G, { form: 'linie', x: e.x, y: e.y, a: e.face, laenge: 3.1 * (e.elite ? 1.5 : 1), breite: 1.2, dauer: 0.58, dmg: e.dmg, quelle: e, sanft: true }); }
    return [dx / d, dy / d, 1];
  },

  /** Hält Abstand und bringt neue Geschöpfe hervor. */
  bruetet(G, e, dt, dx, dy, d) {
    if (e.zustand === 'bruetet') {
      e.zt -= dt;
      if (!e.los && e.zt < 0.45) { e.los = true; emit(G, 'platzer', { x: e.x, y: e.y, r: 2, farbe: e.farbe }); for (let i = 0; i < (e.elite ? 6 : 3) && G.gegner.length < MAX_GEGNER - 20; i++) { const a = e.face + Math.PI + (i - 1) * 0.7; neuerGegner(G, GEGNER[e.typ].brut, e.x + Math.cos(a) * 1.4, e.y + Math.sin(a) * 1.4).xp = 0; } }
      if (e.zt <= 0) zurueck(e, rnd(5.5, 7.5)); return STEHT;
    }
    if ((e.cd -= dt) <= 0 && d < 16) beginne(e, 'bruetet', 1.3);
    return halte(dx, dy, d, 6.5, 10);
  },

  /** Nachtpfahl: steht fest und ruft Verstärkung, solange jemand in der Nähe ist. */
  ruft(G, e, dt, dx, dy, d) {
    if (e.zustand === 'ruft') {
      e.zt -= dt;
      if (!e.los && e.zt < 0.4) { e.los = true; emit(G, 'platzer', { x: e.x, y: e.y, r: 2, farbe: e.farbe }); for (let i = 0; i < 3 && G.gegner.length < MAX_GEGNER - 20; i++) { const a = rnd(0, TAU); neuerGegner(G, schwarmArt(G), e.x + Math.cos(a) * 1.6, e.y + Math.sin(a) * 1.6).xp = 0; } }
      if (e.zt <= 0) zurueck(e, rnd(3.5, 5)); return STEHT;
    }
    if ((e.cd -= dt) <= 0 && d < 20) beginne(e, 'ruft', 1);
    return STEHT;
  },

  /** Erzader: steht einfach da. */
  ruht: () => STEHT,

  /** Schatzdieb: läuft davon, schlägt Haken und meidet den Rand; bei jedem größeren Treffer verliert er Staub. */
  flieht(G, e, dt, dx, dy, d) {
    if (e.hp < (e.marke ?? e.maxHp) - e.maxHp * 0.12) { e.marke = e.hp; G.beute.push({ art: 'muenze', wert: 1, x: e.x, y: e.y, vx: rnd(-3, 3), vy: rnd(-3, 3), t: 0 }); }
    if ((e.cd -= dt) <= 0) { e.cd = rnd(0.7, 1.6); e.haken = rnd(-0.9, 0.9); }
    const rand = clamp((Math.hypot(e.x, e.y) - RADIUS + 16) / 12, 0, 1), l = Math.hypot(e.x, e.y) || 1, a = Math.atan2(-dy, -dx) + (e.haken || 0);
    const x = Math.cos(a) * (1 - rand * 0.8) - (e.x / l) * rand * 1.4, y = Math.sin(a) * (1 - rand * 0.8) - (e.y / l) * rand * 1.4, n = Math.hypot(x, y) || 1;
    return [x / n, y / n, d < 5 ? 1.12 : d < 10 ? 0.9 : 0.45];
  },

  /** Gleitet heran und zieht die Sense im weiten Bogen. */
  maeht(G, e, dt, dx, dy, d) {
    if (e.zustand === 'maeht') { if ((e.zt -= dt) <= 0) zurueck(e, rnd(1.8, 3)); return STEHT; }
    if ((e.cd -= dt) <= 0 && d < 3.5) {
      beginne(e, 'maeht', 1.05); e.face = Math.atan2(dy, dx);
      warnung(G, { form: 'kegel', x: e.x, y: e.y, a: e.face, r: 4.1 * (e.elite ? 1.35 : 1), winkel: 2.5, dauer: 0.72, dmg: e.dmg, quelle: e, danach: (g, w) => emit(g, 'hieb', { x: w.x, y: w.y, a: w.a, r: w.r, richtung: 1, farbe: e.farbe, breit: 2.5 }) });
    }
    return [dx / d, dy / d, d > 5 ? 1.25 : 1];
  },
};

/** Was ein Gegner beim Sterben zurücklässt. */
export function nachlass(G, e) {
  const art = GEGNER[e.typ]?.nachlass; zerspringt(G, e);
  if (art === 'teilt' && !e.klein) for (const s of [-1, 1]) {
    const k = neuerGegner(G, e.typ, e.x + s * 0.4, e.y); Object.assign(k, { klein: true, r: k.r * 0.62, s: k.s * 0.62, xp: 1, vx: s * 5, vy: rnd(-3, 3), masse: 0.8, speed: k.speed * 1.35, dmg: k.dmg * 0.6 }); k.hp = k.maxHp *= 0.3;
  } else if (art === 'sporen' && Math.random() < 0.3 && G.zonen.length < 50) zone(G, { art: 'gift', feind: true, x: e.x, y: e.y, r: 1.35 * (e.elite ? 2 : 1), dmg: e.dmg * 0.7, takt: 0.5, dauer: 2 });
}
