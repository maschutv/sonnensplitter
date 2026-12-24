// Gegner: Auftauchen in Wellen und Formationen, Verhalten je Art, Bewegung im Schwarm.

import { rnd, TAU, turnTo, clamp, damp } from '../core/util.js';
import { GEGNER, BOSSE } from '../daten/gegner.js';
import { schiebeHeraus, untergrund, RADIUS } from './gelaende.js';
import { emit, verletze, verletzeStein, trefferRunde, feindschuss, warnung, zustaende, wucht } from './kampf.js';
import { naechsteFigur, anker } from './spieler.js';
import { ablauf } from './modi.js';

export const MAX_GEGNER = 330;

export function neuerGegner(G, typ, x, y, elite = false) {
  const d = GEGNER[typ], W = G.schwer, zeit = 1 + G.stageZeit / W.reife, wo = G.frei ? naechsteFigur(G, x, y) : G.mitte;
  const e = {
    typ, x, y, r: d.r * (elite ? 1.55 : 1) * W.groesse, s: (elite ? 1.6 : 1) * rnd(0.92, 1.1) * W.groesse, masse: d.masse * (elite ? 5 : 1), speed: d.speed * rnd(0.9, 1.12) * (elite ? 1.08 : 1) * W.tempo,
    dmg: d.dmg * (elite ? 1.35 : 1), xp: d.xp, farbe: d.farbe, fliegt: d.fliegt, elite, vx: 0, vy: 0, mx: 0, my: 0,
    face: Math.atan2(wo.y - y, wo.x - x), clip: 'move', clipT: Math.random() * 3, zustand: 'jagt', zt: rnd(0, 2), cd: rnd(1, 3), phase: Math.random() * TAU,
    blitz: 0, langsam: 0, langsamF: 1, frost: 0, brennt: 0, brennDps: 0, brennTakt: 0, auftritt: 0, h: 0, ziel: null, zielT: 0, wille: G.stein && Math.random() < 0.6 ? 'stein' : null,
  };
  e.hp = e.maxHp = d.hp * W.hp * G.gruppe.hp * zeit * (elite ? 11 : 1);
  G.gegner.push(e);
  return e;
}

// ------------------------------------------------------------------ Auftauchen
function randpunkt(G, d, a = rnd(0, TAU)) {
  const p = anker(G); d += p.weit;
  for (let i = 0; i < 8; i++) {
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (Math.hypot(x, y) < RADIUS - 1) return [x, y];
    a += 0.8;
  }
  const w = Math.atan2(-p.y, -p.x) + rnd(-0.9, 0.9);
  return [p.x + Math.cos(w) * d, p.y + Math.sin(w) * d];
}

function waehle(mix) {
  let s = 0; for (const k in mix) s += mix[k];
  let z = Math.random() * s;
  for (const k in mix) if ((z -= mix[k]) <= 0) return k;
  return 'tintling';
}

export function wellen(G, dt) {
  const [mix, zahl] = ablauf(G).mischung(G);
  if (!mix) return;
  G.spawnTakt -= dt;
  const ziel = Math.min(MAX_GEGNER, zahl * G.schwer.zahl * G.gruppe.zahl * (G.boss ? 0.3 : 1));
  if (G.spawnTakt <= 0 && !G.bossTot) {
    G.spawnTakt = 0.3;
    const fehlen = ziel - G.gegner.length, n = Math.min(12, Math.ceil(fehlen * 0.09));
    // Kleine Trupps statt einzelner Gegner: das ergibt Bewegung im Bild
    let i = 0;
    while (i < n) { const a = rnd(0, TAU), k = Math.min(n - i, 1 + ((Math.random() * 4) | 0)); for (let j = 0; j < k; j++, i++) { const [x, y] = randpunkt(G, rnd(17, 21), a + rnd(-0.12, 0.12)); neuerGegner(G, waehle(mix), x, y); } }
  }
  if (G.boss || G.bossTot) return;
  G.ereignisTakt -= dt;
  if (G.ereignisTakt <= 0 && G.stageZeit > 22) { G.ereignisTakt = rnd(17, 25); formation(G, mix); }
  if (G.stageZeit > G.naechsterElite) {
    G.naechsterElite += G.schwer.elite;
    const [x, y] = randpunkt(G, 15), arten = Object.keys(mix);
    neuerGegner(G, arten[(Math.random() * arten.length) | 0], x, y, true);
    emit(G, 'ansage', { text: 'Ein Alphawesen wittert dich', art: 'gefahr' });
  }
}

function formation(G, mix) {
  const p = anker(G), w = p.weit, art = Math.random(), typ = mix.flitterer && Math.random() < 0.5 ? 'flitterer' : 'tintling';
  if (G.gegner.length > MAX_GEGNER - 40) return;
  if (art < 0.4) { // Ring, der sich zuzieht
    const n = 26 + ((G.stageZeit / 12) | 0), a0 = rnd(0, TAU);
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, x = p.x + Math.cos(a) * (13 + w), y = p.y + Math.sin(a) * (13 + w); if (Math.hypot(x, y) < RADIUS) neuerGegner(G, 'tintling', x, y); }
    emit(G, 'ansage', { text: 'Umzingelt', art: 'gefahr' });
  } else if (art < 0.75) { // Schwarm, der quer durchs Bild zieht
    const a = rnd(0, TAU), [x, y] = [p.x + Math.cos(a) * (19 + w), p.y + Math.sin(a) * (19 + w)];
    for (let i = 0; i < 24; i++) { const e = neuerGegner(G, typ, x + rnd(-4, 4), y + rnd(-4, 4)); e.zustand = 'zug'; e.zt = 5.5; e.za = a + Math.PI + rnd(-0.08, 0.08); }
  } else { // Mauer
    const a = rnd(0, TAU), c = Math.cos(a), s = Math.sin(a), schwer = mix.dornling ? 'dornling' : 'tintling';
    for (let i = -8; i <= 8; i++) { const x = p.x + c * (16 + w) - s * i * 1.3, y = p.y + s * (16 + w) + c * i * 1.3; if (Math.hypot(x, y) < RADIUS) neuerGegner(G, i % 3 ? 'tintling' : schwer, x, y); }
  }
}

// ------------------------------------------------------------------ Verhalten
const VERHALTEN = {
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
};

const nachbarn = { x: 0, y: 0 };

/** Wen jagt dieser Gegner? Kristall oder nächste Figur; die Wahl wird nur ab und zu neu getroffen. */
function zielVon(G, e, dt) {
  if (e.wille === 'stein' && G.stein) return G.stein;
  if (G.spieler.length === 1) return G.spieler[0].p;
  if (!e.ziel || e.ziel.hp <= 0 || (e.zielT -= dt) <= 0) { e.zielT = rnd(0.4, 0.8); e.ziel = naechsteFigur(G, e.x, e.y); }
  return e.ziel;
}

export function bewegeGegner(G, dt) {
  for (const e of G.gegner) {
    if (e.dead) continue;
    zustaende(G, e, dt);
    if (e.dead) continue;
    e.auftritt = Math.min(1, e.auftritt + dt * 3);
    const still = e.frost > 0;
    if (!still) e.clipT += dt * (e.langsam > 0 ? 0.6 : 1);
    if (e.boss) continue; // eigener Ablauf in bosse.js
    const p = zielVon(G, e, dt), dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 0.01;

    let r;
    if (still) r = [0, 0, 0];
    else if (e.zustand === 'zug') { e.zt -= dt; if (e.zt <= 0) e.zustand = 'jagt'; r = [Math.cos(e.za), Math.sin(e.za), 1.45]; }
    else r = VERHALTEN[GEGNER[e.typ].verhalten || 'jagd'](G, e, dt, dx, dy, d);
    if (e.dead) { emit(G, 'tod', { typ: e.typ, x: e.x, y: e.y, h: 0, vx: 0, vy: 0, r: e.r, s: e.s, face: e.face, farbe: e.farbe, zeit: e.clipT, clip: e.clip }); continue; }

    // Abstand zu Nachbarn: verhindert, dass der Schwarm auf einem Punkt klebt
    nachbarn.x = nachbarn.y = 0;
    G.gitter.query(e.x, e.y, e.r * 0.55, (q, d2) => {
      if (q === e || q.boss) return;
      const w = Math.sqrt(d2) || 0.05, f = (e.r + q.r - w) / (e.r + q.r);
      if (f > 0) { nachbarn.x -= ((q.x - e.x) / w) * f * Math.min(2, q.masse / e.masse); nachbarn.y -= ((q.y - e.y) / w) * f * Math.min(2, q.masse / e.masse); }
    });
    const bremse = (e.langsam > 0 ? e.langsamF : 1) * (!e.fliegt && untergrund(G.T, e.x, e.y) === 'fluss' ? 0.55 : 1) * (d > 24 ? 1.7 : 1);
    const v = e.speed * r[2] * bremse, rate = e.zustand === 'rennt' ? 12 : 7;
    e.mx = damp(e.mx, r[0] * v, rate, dt); e.my = damp(e.my, r[1] * v, rate, dt);
    e.vx = damp(e.vx, 0, 6.5, dt); e.vy = damp(e.vy, 0, 6.5, dt);
    e.x += (e.mx + e.vx + clamp(nachbarn.x, -1, 1) * 5.5) * dt; e.y += (e.my + e.vy + clamp(nachbarn.y, -1, 1) * 5.5) * dt;
    if (!e.fliegt) { // an Hindernissen entlanggleiten
      const h = schiebeHeraus(G.T, e);
      if (h && r[2] > 0) { const seite = Math.sign(-h.ny * dx + h.nx * dy) || 1; e.x += -h.ny * seite * v * 0.8 * dt; e.y += h.nx * seite * v * 0.8 * dt; }
    }
    if (r[2] > 0 && Math.hypot(e.mx, e.my) > 0.2) e.face = turnTo(e.face, Math.atan2(e.my, e.mx), 9 * dt);

    if (d < e.r + p.r + (p.stein ? 0.25 : 0) && e.auftritt >= 1 && !still) {
      if (!p.stein) verletze(G, e.dmg * (e.zustand === 'rennt' ? 1.4 : 1), e.x, e.y, p);
      else if ((e.steinT || 0) < G.zeit) { e.steinT = G.zeit + 0.9; verletzeStein(G, e.dmg * 0.5); }
    }
    if ((G.frei ? d > 34 && e.wille !== 'stein' : Math.hypot(G.mitte.x - e.x, G.mitte.y - e.y) > 34 + G.mitte.weit) && !e.elite) { const [x, y] = randpunkt(G, 19); e.x = x; e.y = y; e.auftritt = 0; } // abgehängte Gegner holen auf
  }
}

export const istBossZeit = (G) => !G.boss && !G.bossTot && ablauf(G).bossZeit(G);
export { BOSSE };
