// Gegner: Auftauchen in Wellen und Formationen, Bewegung im Schwarm. Was jede Art tut, steht in verhalten.js.

import { rnd, TAU, turnTo, clamp, damp } from '../core/util.js';
import { GEGNER, BOSSE, SCHAREN } from '../daten/gegner.js';
import { schiebeHeraus, untergrund, RADIUS } from './gelaende.js';
import { emit, haerte, verletze, verletzeStein, verletzeKeim, zustaende } from './kampf.js';
import { VERHALTEN } from './verhalten.js';
import { neuesAlpha, wirkeAlpha } from './alphas.js';
import { naechsteFigur, anker } from './spieler.js';
import { ablauf } from './modi.js';

export const MAX_GEGNER = 400;
const ZAEH = 0.8; // Leben jedes Gegners: lieber viele, die schnell fallen, als wenige zähe
const RAND = 21; // so weit vor der Figur tauchen Gegner auf, knapp außerhalb des Bildes (grafik/buehne.js, ABSTAND)

export function neuerGegner(G, typ, x, y, elite = false) {
  const d = GEGNER[typ], W = G.schwer, zeit = 1 + G.stageZeit / W.reife, wo = G.frei ? naechsteFigur(G, x, y) : G.mitte;
  const e = {
    typ, x, y, r: d.r * (elite ? 1.55 : 1) * W.groesse, s: (elite ? 1.6 : 1) * rnd(0.92, 1.1) * W.groesse, masse: d.masse * (elite ? 5 : 1), speed: d.speed * rnd(0.9, 1.12) * (elite ? 1.08 : 1) * haerte(G, 'tempo'),
    dmg: d.dmg * (elite ? 1.35 : 1), xp: d.xp, farbe: d.farbe, fliegt: d.fliegt, elite, vx: 0, vy: 0, mx: 0, my: 0,
    face: Math.atan2(wo.y - y, wo.x - x), clip: 'move', clipT: Math.random() * 3, zustand: 'jagt', zt: rnd(0, 2), cd: rnd(1, 3), phase: Math.random() * TAU,
    blitz: 0, langsam: 0, langsamF: 1, frost: 0, brennt: 0, brennDps: 0, brennTakt: 0, auftritt: 0, h: 0, ziel: null, zielT: 0, wille: G.stein && Math.random() < 0.6 ? 'stein' : null,
  };
  e.hp = e.maxHp = d.hp * ZAEH * haerte(G, 'hp') * G.gruppe.hp * zeit * (elite ? 11 : 1);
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
  return Object.keys(mix)[0];
}

/** Die kleine, zahlreiche Art, aus der Ringe, Schwärme und Gefolge bestehen: aus der jetzigen Mischung, sonst aus der Welt. */
export const schwarmArt = (G, mix = ablauf(G).mischung(G)[0]) => Object.keys(mix || {}).find((k) => GEGNER[k].schwarm) || SCHAREN[G.weltIdx][0][0];

export function wellen(G, dt) {
  const [mix, zahl] = ablauf(G).mischung(G);
  if (!mix) return;
  G.spawnTakt -= dt;
  const ziel = Math.min(MAX_GEGNER, zahl * haerte(G, 'zahl') * G.gruppe.zahl * (G.boss ? 0.3 : 1));
  if (G.spawnTakt <= 0 && !G.bossTot) {
    G.spawnTakt = 0.45;
    const fehlen = ziel - G.gegner.length, n = Math.min(20, Math.ceil(fehlen * 0.14));
    // Trupps einer Art, die hintereinander hereinziehen: Der Schwarm bekommt eine Richtung und Lücken zum Durchbrechen
    let i = 0;
    while (i < n) {
      const a = rnd(0, TAU), k = Math.min(n - i, 3 + ((Math.random() * 6) | 0)), art = waehle(mix), schnur = rnd(0.35, 0.8);
      for (let j = 0; j < k; j++, i++) { const [x, y] = randpunkt(G, RAND + j * schnur + rnd(0, 0.5), a + rnd(-0.07, 0.07)); neuerGegner(G, Math.random() < 0.8 ? art : waehle(mix), x, y); }
    }
  }
  if (G.boss || G.bossTot) return;
  G.ereignisTakt -= dt;
  if (G.ereignisTakt <= 0 && G.stageZeit > 22) { G.ereignisTakt = rnd(17, 25); formation(G, mix); }
  if (G.stageZeit > G.naechsterElite) {
    G.naechsterElite += haerte(G, 'elite');
    const [x, y] = randpunkt(G, 17), arten = Object.keys(mix);
    neuesAlpha(G, arten[(Math.random() * arten.length) | 0], x, y);
  }
}

function formation(G, mix) {
  const p = anker(G), w = p.weit, art = Math.random(), klein = schwarmArt(G, mix), typ = mix.flitterer && Math.random() < 0.5 ? 'flitterer' : klein;
  if (G.gegner.length > MAX_GEGNER - 40) return;
  if (art < 0.4) { // Ring, der sich zuzieht
    const n = 32 + ((G.stageZeit / 12) | 0), a0 = rnd(0, TAU);
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, x = p.x + Math.cos(a) * (15 + w), y = p.y + Math.sin(a) * (15 + w); if (Math.hypot(x, y) < RADIUS) neuerGegner(G, klein, x, y); }
    emit(G, 'ansage', { text: 'Umzingelt', art: 'gefahr' });
  } else if (art < 0.75) { // Schwarm, der quer durchs Bild zieht
    const a = rnd(0, TAU), [x, y] = [p.x + Math.cos(a) * (23 + w), p.y + Math.sin(a) * (23 + w)];
    for (let i = 0; i < 34; i++) { const l = rnd(-9, 2), q = rnd(-2.6, 2.6), e = neuerGegner(G, typ, x + Math.cos(a) * -l - Math.sin(a) * q, y + Math.sin(a) * -l + Math.cos(a) * q); e.zustand = 'zug'; e.zt = 6.5; e.za = a + Math.PI + rnd(-0.08, 0.08); }
  } else { // Mauer
    const a = rnd(0, TAU), c = Math.cos(a), s = Math.sin(a), schwer = Object.keys(mix).find((k) => GEGNER[k].mauer) || klein;
    for (let i = -8; i <= 8; i++) { const x = p.x + c * (20 + w) - s * i * 1.3, y = p.y + s * (20 + w) + c * i * 1.3; if (Math.hypot(x, y) < RADIUS) neuerGegner(G, i % 3 ? klein : schwer, x, y); }
  }
}

const nachbarn = { x: 0, y: 0 }, DRANG = 7.5; // so kräftig schieben sich Gegner auseinander

/** Wen jagt dieser Gegner? Kristall oder nächste Figur; die Wahl wird nur ab und zu neu getroffen. */
function zielVon(G, e, dt) {
  if (e.wille === 'stein' && G.stein) return G.stein;
  if (e.wille === 'keim') { if (G.auftrag?.keim) return G.auftrag; e.wille = null; }
  if (G.spieler.length === 1) return G.spieler[0].p;
  if (!e.ziel || e.ziel.hp <= 0 || e.ziel.von.waehlt || (e.zielT -= dt) <= 0) { e.zielT = rnd(0.4, 0.8); e.ziel = naechsteFigur(G, e.x, e.y); }
  return e.ziel;
}

export function bewegeGegner(G, dt) {
  for (const e of G.gegner) {
    if (e.dead) continue;
    zustaende(G, e, dt);
    if (e.dead) continue;
    e.auftritt = Math.min(1, e.auftritt + dt * 3);
    if (e.alpha) wirkeAlpha(G, e, dt);
    const still = e.frost > 0;
    if (!still) e.clipT += dt * (e.langsam > 0 ? 0.6 : 1);
    if (e.boss) continue; // eigener Ablauf in bosse.js
    const p = zielVon(G, e, dt), dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 0.01;

    let r;
    if (still) r = [0, 0, 0];
    else if (e.zustand === 'zug') { e.zt -= dt; if (e.zt <= 0) e.zustand = 'jagt'; r = [Math.cos(e.za), Math.sin(e.za), 1.45]; }
    else if (p.keim && d < e.r + p.r + 0.2) r = [0, 0, 0]; // am Sonnenkeim nagen
    else r = VERHALTEN[GEGNER[e.typ].verhalten || 'jagd'](G, e, dt, dx, dy, d, p);
    if (e.dead) { emit(G, 'tod', { typ: e.typ, x: e.x, y: e.y, h: 0, vx: 0, vy: 0, r: e.r, s: e.s, face: e.face, farbe: e.farbe, zeit: e.clipT, clip: e.clip }); continue; }

    // Abstand zu Nachbarn: Der Schwarm umringt die Figur, statt auf einem Punkt zu kleben
    nachbarn.x = nachbarn.y = 0;
    G.gitter.query(e.x, e.y, e.r * 1.2, (q, d2) => {
      if (q === e || q.boss) return;
      const w = Math.sqrt(d2) || 0.05, soll = (e.r + q.r) * 1.15, f = (soll - w) / soll;
      if (f > 0) { nachbarn.x -= ((q.x - e.x) / w) * f * Math.min(2, q.masse / e.masse); nachbarn.y -= ((q.y - e.y) / w) * f * Math.min(2, q.masse / e.masse); }
    });
    const bremse = (e.langsam > 0 ? e.langsamF : 1) * (!e.fliegt && untergrund(G.T, e.x, e.y) === 'fluss' ? 0.55 : 1) * (d > 20 ? 1.7 : 1);
    if (GEGNER[e.typ].fest) { e.vx = e.vy = 0; continue; }
    const v = e.speed * r[2] * bremse, rate = e.zustand === 'rennt' ? 12 : 7;
    e.mx = damp(e.mx, r[0] * v, rate, dt); e.my = damp(e.my, r[1] * v, rate, dt);
    e.vx = damp(e.vx, 0, 6.5, dt); e.vy = damp(e.vy, 0, 6.5, dt);
    e.x += (e.mx + e.vx + clamp(nachbarn.x, -1, 1) * DRANG) * dt; e.y += (e.my + e.vy + clamp(nachbarn.y, -1, 1) * DRANG) * dt;
    if (!e.fliegt) { // an Hindernissen entlanggleiten
      const h = schiebeHeraus(G.T, e);
      if (h && r[2] > 0) { const seite = Math.sign(-h.ny * dx + h.nx * dy) || 1; e.x += -h.ny * seite * v * 0.8 * dt; e.y += h.nx * seite * v * 0.8 * dt; }
    }
    if (r[2] > 0 && Math.hypot(e.mx, e.my) > 0.2) e.face = turnTo(e.face, GEGNER[e.typ].wende ? Math.atan2(dy, dx) : Math.atan2(e.my, e.mx), (GEGNER[e.typ].wende || 9) * dt);

    if (d < e.r + p.r + (p.stein || p.keim ? 0.25 : 0) && e.auftritt >= 1 && !still && !e.luft && !e.tief) {
      if (p.keim) { if ((e.steinT || 0) < G.zeit) { e.steinT = G.zeit + 0.9; verletzeKeim(G, e.dmg); } } else if (!p.stein) verletze(G, e.dmg * (e.zustand === 'rennt' ? 1.4 : 1), e.x, e.y, p);
      else if ((e.steinT || 0) < G.zeit) { e.steinT = G.zeit + 0.9; verletzeStein(G, e.dmg * 0.5); }
    }
    if ((G.frei ? d > 38 && !e.wille : Math.hypot(G.mitte.x - e.x, G.mitte.y - e.y) > 38 + G.mitte.weit) && !e.elite && !e.auftrag && !GEGNER[e.typ].fest) { const [x, y] = randpunkt(G, RAND + 1); e.x = x; e.y = y; e.auftritt = 0; } // abgehängte Gegner holen auf
  }
}

export const istBossZeit = (G) => !G.boss && !G.bossTot && !G.zugabe && ablauf(G).bossZeit(G);
export { BOSSE };
