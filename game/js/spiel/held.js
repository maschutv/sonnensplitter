// Bewegung, Ausweichrolle, Grundangriffe und eigene Fähigkeiten der Helden.

import { damp, turnTo, rnd, TAU, clamp, pick } from '../core/util.js';
import { MAX_STUFE } from '../daten/ausbau.js';
import { schiebeHeraus, untergrund, RADIUS } from './gelaende.js';
import { als, lebende } from './spieler.js';
import { emit, haerte, wucht, treffer, flaeche, schuss, zone, spaeter, heile, verletze } from './kampf.js';

const ROLL_ZEIT = 0.22, ROLL_WEG = 5.4, ROLL_LADEN = 2.1;

export function neuerHeld(S) {
  return {
    x: 0, y: 0, zielX: 0, zielY: 6, vx: 0, vy: 0, mx: 0, my: 0, r: 0.42, face: Math.PI / 2, blick: Math.PI / 2, hp: S.hp, schutz: 1.2,
    roll: 0, rollA: 0, rollen: S.dash, rollLaden: 0,
    cdAngriff: 0, serie: 0, angriff: null, qCd: 0, qFrei: 0, ult: 0, rAktiv: 0, sprung: null, tempo: 0, imFluss: false, glutTakt: 0, stufe: 1, unten: false, rettung: 0, stuerze: 0,
  };
}

// ------------------------------------------------------------------ je Bild
export function bewegeHeld(G, dt, eingabe) {
  const p = G.p, S = G.stats;
  p.schutz = Math.max(0, p.schutz - dt);
  p.qCd = Math.max(0, p.qCd - dt);
  if (p.rAktiv > 0) { p.rAktiv -= dt; ULT[G.held.id].tick?.(G, dt); if (p.rAktiv <= 0) { p.rAktiv = 0; ULT[G.held.id].ende?.(G); emit(G, 'ultEnde', {}); } }
  if (p.qFrei > 0 && (p.qFrei -= dt) <= 0) { p.qFrei = 0; p.qCd = p.qMax = ladezeitQ(G); } // zweiter Sprung verfallen
  if (p.rollen < S.dash) { p.rollLaden += dt; if (p.rollLaden >= ROLL_LADEN) { p.rollLaden = 0; p.rollen++; } }
  if (S.regen > 0 && p.hp > 0) p.hp = Math.min(S.hp, p.hp + S.regen * G.pakt.heilung * dt);

  p.zielX = eingabe.zielX ?? p.x + Math.cos(p.face) * 6;
  p.zielY = eingabe.zielY ?? p.y + Math.sin(p.face) * 6;
  p.zielt = !!eingabe.zielt;

  const unter = untergrund(G.T, p.x, p.y);
  p.imFluss = unter === 'fluss' && !p.sprung;
  if (p.imFluss && G.welt.fluss.schaden) { p.glutTakt -= dt; if (p.glutTakt <= 0) { p.glutTakt = 0.6; verletze(G, G.welt.fluss.schaden / haerte(G, 'dmg') + S.armor, p.x, p.y - 0.1); } }

  bewegeFigur(G, dt, eingabe);
  grundangriff(G, dt);
}

/**
 * Nur die Bewegung: Laufen, Rolle, Sprung, Blickrichtung. Ein Gast im Online-Spiel rechnet damit seine eigene Figur
 * sofort weiter, statt auf die Antwort des Gastgebers zu warten.
 */
export function bewegeFigur(G, dt, eingabe) {
  const p = G.p, S = G.stats;
  if (p.sprung) { // Bewegung durch eine Fähigkeit (Glutsturz, Schwalbenflug)
    const s = p.sprung; s.t += dt;
    const k = Math.min(1, s.t / s.dauer);
    p.x = s.x0 + (s.x1 - s.x0) * k; p.y = s.y0 + (s.y1 - s.y0) * k;
    p.hoch = s.hoch ? Math.sin(Math.PI * k) * s.hoch : 0;
    s.tick?.(G, k);
    schiebeHeraus(G.T, p);
    if (k >= 1) { p.sprung = null; p.hoch = 0; s.ende?.(G); }
  } else if (p.roll > 0) {
    p.roll -= dt;
    const v = ROLL_WEG / ROLL_ZEIT;
    p.x += Math.cos(p.rollA) * v * dt; p.y += Math.sin(p.rollA) * v * dt;
    schiebeHeraus(G.T, p);
  } else {
    const rausch = 1 + Math.min(0.12, G.rausch.n * 0.0006);
    const v = G.held.speed * S.speed * rausch * (p.imFluss ? G.welt.fluss.tempo : 1) * (p.angriff && G.held.id === 'bram' ? 0.82 : 1) * (ueberdreht(G) ? 1.2 : 1);
    // Zügiges, aber nicht ruckartiges Anfahren und Bremsen
    const rate = eingabe.x || eingabe.y ? 16 : 13;
    p.mx = damp(p.mx, eingabe.x * v, rate, dt); p.my = damp(p.my, eingabe.y * v, rate, dt);
    p.vx = damp(p.vx, 0, 9, dt); p.vy = damp(p.vy, 0, 9, dt);
    p.x += (p.mx + p.vx) * dt; p.y += (p.my + p.vy) * dt;
    schiebeHeraus(G.T, p);
  }
  p.tempo = p.roll > 0 || p.sprung ? 12 : Math.hypot(p.mx, p.my);
  if (p.tempo > 0.6 && p.roll <= 0) p.lauf = Math.atan2(p.my, p.mx);
  p.face = turnTo(p.face, p.roll > 0 ? p.rollA : p.angriff ? p.angriff.a : p.lauf ?? p.face, (p.angriff ? 26 : 15) * dt);
}

const GEIST_TEMPO = 0.85, GEIST_WEIT = 3.2;
/** Ein Gefallener schwebt als Geist weiter, auch durch Gebäude. Der Gast im Online-Spiel rechnet damit ebenfalls selbst voraus. */
export function bewegeGeist(G, dt, eingabe) {
  const p = G.p, v = G.held.speed * GEIST_TEMPO;
  p.mx = damp(p.mx, eingabe.x * v, 7, dt); p.my = damp(p.my, eingabe.y * v, 7, dt); p.vx = p.vy = 0; p.imFluss = false;
  p.x += p.mx * dt; p.y += p.my * dt; const weit = Math.hypot(p.x, p.y) / (RADIUS - 1); if (weit > 1) { p.x /= weit; p.y /= weit; }
  p.tempo = Math.hypot(p.mx, p.my); if (p.tempo > 0.6) p.lauf = Math.atan2(p.my, p.mx); p.face = turnTo(p.face, p.lauf ?? p.face, 10 * dt);
}
/** Seine Kälte bremst Gegner in der Nähe. */
export function wirkeGeist(G) { const { p } = G; G.gitter.query(p.x, p.y, GEIST_WEIT, (e) => { if (e.boss) return; e.langsam = Math.max(e.langsam, 0.4); e.langsamF = 0.45; }); }

export function rolle(G, eingabe) {
  const p = G.p;
  if (p.rollen <= 0 || p.roll > 0 || p.sprung || p.hp <= 0) return false;
  p.rollen--;
  p.rollA = eingabe.x || eingabe.y ? Math.atan2(eingabe.y, eingabe.x) : p.face;
  p.roll = ROLL_ZEIT;
  p.angriff = null;
  p.mx = Math.cos(p.rollA) * G.held.speed; p.my = Math.sin(p.rollA) * G.held.speed;
  emit(G, 'rolle', { x: p.x, y: p.y, a: p.rollA });
  return true;
}

// ------------------------------------------------------------------ Grundangriffe
const STUFEN = [1, 1.28, 1.62, 2.05, 2.6];
const ANGRIFF = {
  bram: {
    takt: 0.74, reichweite: 4.2, dauer: 0.42, treff: 0.4,
    los(G, a, n, st) {
      const p = G.p, ult = p.rAktiv > 0, r = (3.1 + (st - 1) * 0.12) * G.stats.area * (ult ? 1.45 : 1), dmg = 30 * STUFEN[st - 1] * (ult ? 1.5 : 1);
      const kaiser = ult && G.wege.r === 'a';
      if (n === 2 || kaiser) { // dritter Schlag: Beben vor dem Helden
        const x = p.x + Math.cos(a) * 2, y = p.y + Math.sin(a) * 2, rr = r * (G.evo.held ? 1.35 : 1.0);
        flaeche(G, x, y, rr, dmg * (kaiser ? 1.35 : 1.7), { kick: 15, weg: true, src: 'held', farbe: '#ffb04a', brennt: G.evo.held ? { t: 2.5, dps: 14 } : null });
        emit(G, 'beben', { x, y, r: rr, farbe: '#ff9a3a' }); wucht(G, 0.055, 0.3);
        if (G.evo.held) for (let i = 0; i < 6; i++) schuss(G, { x, y, a: (i / 6) * TAU, v: 13, dmg: dmg * 0.5, modell: 'splitter', farbe: '#ff8a2e', durch: 3, dauer: 0.6, src: 'held', s: 1.2 });
        return;
      }
      if (kegel(G, a, r, 2.6, dmg, { kick: 9, src: 'held', farbe: '#ffc27a' })) wucht(G, 0.03, 0.12);
      emit(G, 'hieb', { x: p.x, y: p.y, a, r, richtung: n ? -1 : 1, farbe: '#ff9a3a', breit: 2.6 });
    },
  },
  liss: {
    takt: 0.36, reichweite: 7.5, dauer: 0.28, treff: 0.42,
    los(G, a, n, st) {
      const p = G.p, r = 2.3 * G.stats.area, dmg = 13 * STUFEN[st - 1];
      if (n === 2) {
        const R = r * 1.25;
        flaeche(G, p.x, p.y, R, dmg * 1.3, { kick: 6, weg: true, src: 'held', farbe: '#7ff7e6' });
        emit(G, 'hieb', { x: p.x, y: p.y, a, r: R, richtung: 1, farbe: '#4ff2e0', breit: TAU });
      } else {
        kegel(G, a, r, 2.3, dmg, { kick: 3, src: 'held', farbe: '#7ff7e6' });
        emit(G, 'hieb', { x: p.x, y: p.y, a, r, richtung: n ? -1 : 1, farbe: '#4ff2e0', breit: 2.3 });
      }
      const m = 1 + (st >= 3 ? 1 : 0) + (G.evo.held ? 2 : 0) + Math.floor(G.stats.count / 2);
      for (let i = 0; i < m; i++) schuss(G, { x: p.x, y: p.y, a: a + (i - (m - 1) / 2) * 0.2, v: 19, dmg: dmg * 0.75, r: 0.55, modell: 'sichel', farbe: '#7ff7e6', durch: 1 + st + (G.evo.held ? 6 : 0), dauer: 0.42, s: 0.9 * G.stats.area, src: 'held', liegt: true });
    },
  },
  oona: {
    takt: 0.68, reichweite: 9.5, dauer: 0.4, treff: 0.5,
    los(G, a, n, st) {
      const p = G.p, m = 1 + Math.floor(st / 2) + Math.floor(G.stats.count / 2) + (G.evo.held ? 2 : 0), dmg = 17 * STUFEN[st - 1], R = 1.75 * G.stats.area * (G.evo.held ? 1.25 : 1);
      for (let i = 0; i < m; i++) schuss(G, {
        x: p.x + Math.cos(a) * 0.7, y: p.y + Math.sin(a) * 0.7, h: 1.2, a: a + (i - (m - 1) / 2) * 0.24 + rnd(-0.05, 0.05), v: 14, dmg: dmg * 0.4, r: 0.35, modell: 'kugel', farbe: '#c8ff5a', dauer: 0.75, sucht: 3.5, src: 'held', s: 0.85,
        beiEnde: (g, s) => { flaeche(g, s.x, s.y, R, dmg, { kick: 4, weg: true, src: 'held', farbe: '#c8ff5a', brennt: { t: 2.5, dps: dmg * 0.3, gift: true } }); emit(g, 'platzer', { x: s.x, y: s.y, r: R, farbe: '#b8f04a' }); if (g.evo.held && Math.random() < 0.35) zone(g, { art: 'gift', x: s.x, y: s.y, r: 1.6, dmg: 9, takt: 0.4, dauer: 2, src: 'held' }); },
      });
    },
  },
  tikk: {
    takt: 0.21, reichweite: 9.5, dauer: 0.22, treff: 0.15,
    los(G, a, n, st) {
      const p = G.p, m = 1 + (st >= 4 ? 1 : 0) + Math.floor(G.stats.count / 2) + (G.evo.held ? 1 : 0), dmg = 10 * STUFEN[st - 1], spr = 2 + Math.floor(st / 2) + (G.evo.held ? 3 : 0);
      for (let i = 0; i < m; i++) schuss(G, {
        x: p.x + Math.cos(a) * 0.8, y: p.y + Math.sin(a) * 0.8, a: a + (i - (m - 1) / 2) * 0.12 + rnd(-0.045, 0.045), v: 24, dmg, r: 0.32, modell: 'splitter', farbe: '#7fe4ff', dauer: 0.48, durch: 1, src: 'held', kick: 2.5, s: 0.95,
        beiTreffer: (g, s, e) => { if (Math.random() < 0.5 + st * 0.05) kette(g, e, spr, dmg * 0.6, 'held', new Set([e])); },
      });
      emit(G, 'muendung', { x: p.x + Math.cos(a) * 0.95, y: p.y + Math.sin(a) * 0.95, farbe: '#7fe4ff' });
    },
  },
};

function kegel(G, a, r, winkel, dmg, o) {
  const p = G.p, ziele = [];
  G.gitter.query(p.x, p.y, r, (e) => {
    let d = (Math.atan2(e.y - p.y, e.x - p.x) - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    if (Math.abs(d) < winkel / 2 + 0.15 || Math.hypot(e.x - p.x, e.y - p.y) < e.r + 0.6) ziele.push(e);
  });
  for (const e of ziele) treffer(G, e, dmg, o);
  return ziele.length;
}

/** Blitz, der von Gegner zu Gegner springt. */
export function kette(G, von, n, dmg, src, getroffen, gabel = 0) {
  let e = von;
  for (let i = 0; i < n; i++) {
    const z = G.gitter.nearest(e.x, e.y, 5.2, getroffen);
    if (!z) return;
    getroffen.add(z);
    emit(G, 'blitz', { x0: e.x, y0: e.y, x1: z.x, y1: z.y, farbe: '#7fe4ff' });
    treffer(G, z, dmg, { src, farbe: '#8fe8ff', kick: 1.5 });
    if (gabel && Math.random() < gabel) kette(G, z, 2, dmg * 0.7, src, getroffen);
    e = z;
  }
}

/** Tikks Weg „Überdrehzahl“ wirkt gerade. */
const ueberdreht = (G) => G.p.rAktiv > 0 && G.held.id === 'tikk' && G.wege.r === 'b';

function grundangriff(G, dt) {
  const p = G.p, A = ANGRIFF[G.held.id];
  if (p.angriff) {
    const an = p.angriff; an.t += dt;
    if (!an.los && an.t >= an.dauer * A.treff) { an.los = true; A.los(G, an.a, an.n, G.faehigkeiten.held); }
    if (an.t >= an.dauer) p.angriff = null;
  }
  p.cdAngriff -= dt;
  if (p.cdAngriff > 0 || p.roll > 0 || p.sprung) return;
  let a;
  if (p.zielt) a = Math.atan2(p.zielY - p.y, p.zielX - p.x);
  else {
    const z = G.gitter.nearest(p.x, p.y, A.reichweite * (G.held.id === 'bram' ? G.stats.area : 1));
    if (!z) return;
    a = Math.atan2(z.y - p.y, z.x - p.x);
  }
  const takt = A.takt * G.stats.cd * (ueberdreht(G) ? 0.5 : 1);
  p.cdAngriff = takt;
  p.angriff = { a, t: 0, dauer: Math.min(A.dauer, takt * 0.98), n: p.serie % 3 };
  p.serie++;
}

// ------------------------------------------------------------------ Fähigkeit Q
const zielpunkt = (G, max) => {
  const p = G.p, d = Math.hypot(p.zielX - p.x, p.zielY - p.y) || 1, k = Math.min(1, max / d);
  return [p.x + (p.zielX - p.x) * k, p.y + (p.zielY - p.y) * k];
};
const JE_STUFE = { q: 0.2, r: 0.12 };
/** Stärke von Q oder R: wächst mit der Stufe des Helden und mit dem Ausbau des Astes. */
const kraft = (G, ast) => (1 + (G.p.stufe - 1) * 0.09) * (1 + (G.faehigkeiten[ast] - 1) * JE_STUFE[ast]);

const SPRUNG_WEG = 7.5;
/** Die reine Bewegung der Sprung-Fähigkeiten; was dabei Schaden macht, hängt Q daran. */
const SPRUNG = {
  // Springt dorthin, wohin gerade gelaufen wird; im Stand zum Zielpunkt
  bram(G, ein) {
    const p = G.p, l = Math.hypot(ein.x, ein.y), [x1, y1] = l > 0.2 ? [p.x + (ein.x / l) * SPRUNG_WEG, p.y + (ein.y / l) * SPRUNG_WEG] : zielpunkt(G, 9);
    p.schutz = Math.max(p.schutz, 0.7);
    return { t: 0, dauer: 0.42, x0: p.x, y0: p.y, x1, y1, hoch: 3, art: 'wurf' };
  },
  liss(G) {
    const p = G.p, a = Math.atan2(p.zielY - p.y, p.zielX - p.x);
    p.schutz = Math.max(p.schutz, 0.35);
    return { t: 0, dauer: 0.24, x0: p.x, y0: p.y, x1: p.x + Math.cos(a) * 8.5, y1: p.y + Math.sin(a) * 8.5, art: 'wirbel' };
  },
};
function springe(G, ein) {
  const p = G.p, s = (p.sprung = SPRUNG[G.held.id](G, ein));
  p.face = p.lauf = Math.atan2(s.y1 - p.y, s.x1 - p.x);
  return s;
}

const Q = {
  bram(G, ein) {
    const p = G.p;
    springe(G, ein).ende = (g) => {
      const R = 4.2 * g.stats.area;
      flaeche(g, p.x, p.y, R, 95 * kraft(g, 'q'), { kick: 20, weg: true, src: 'q', farbe: '#ffb04a', brennt: { t: 3, dps: 16 * kraft(g, 'q') } });
      zone(g, { art: 'feuer', x: p.x, y: p.y, r: R * 0.75, dmg: 10 * kraft(g, 'q'), takt: 0.4, dauer: 3, src: 'q' });
      emit(g, 'beben', { x: p.x, y: p.y, r: R, farbe: '#ff8a2e', gross: true }); wucht(g, 0.09, 0.6);
      if (g.wege.q === 'a') { const { x, y } = p; for (const [t, f] of [[0.32, 1.25], [0.64, 1.55]]) spaeter(g, t, (h) => { flaeche(h, x, y, R * f, 52 * kraft(h, 'q'), { kick: 12, weg: true, src: 'q', farbe: '#ffb04a' }); emit(h, 'beben', { x, y, r: R * f, farbe: '#ff9a3a' }); wucht(h, 0, 0.3); }); }
    };
  },
  liss(G, ein) {
    const p = G.p, getroffen = new Set(), schwarm = G.wege.q === 'b', s = springe(G, ein), { x0, y0, x1, y1 } = s; let kills = 0;
    s.tick = (g) => {
      g.gitter.query(p.x, p.y, 1.9 * g.stats.area, (e) => {
        if (getroffen.has(e)) return;
        getroffen.add(e); treffer(g, e, 62 * kraft(g, 'q'), { kick: 5, src: 'q', farbe: '#7ff7e6' }); if (e.dead) kills++;
        if (schwarm && getroffen.size <= 10) schuss(g, { x: e.x, y: e.y, a: rnd(0, TAU), v: 15, sucht: 9, dmg: 24 * kraft(g, 'q'), durch: 1, dauer: 1.4, modell: 'feder', farbe: '#7ff7e6', src: 'q', kick: 3 });
      });
      emit(g, 'spur', { x: p.x, y: p.y, farbe: '#4ff2e0' });
    };
    s.ende = (g) => { p.qCd = Math.max(0.6, p.qCd - kills * (schwarm ? 0.7 : 0.35)); if (getroffen.size) wucht(g, 0.05, 0.2);
      if (g.wege.q === 'a') for (const k of [0.1, 0.37, 0.64, 0.91]) zone(g, { art: 'sturm', x: x0 + (p.x - x0) * k, y: y0 + (p.y - y0) * k, r: 1.45 * g.stats.area, dmg: 13 * kraft(g, 'q'), takt: 0.3, dauer: 2.4, src: 'q', farbe: '#5ff0c8' });
    };
    emit(G, 'schnitt', { x0, y0, x1, y1, farbe: '#4ff2e0' });
  },
  oona(G) {
    const [x, y] = zielpunkt(G, 11), R = 4.4 * G.stats.area;
    emit(G, 'wurzeln', { x, y, r: R });
    spaeter(G, 0.18, (g) => {
      const n = flaeche(g, x, y, R, 70 * kraft(g, 'q'), { src: 'q', farbe: '#c8ff5a', langsam: { t: 3.2, f: 0.05 }, brennt: { t: 4, dps: 15 * kraft(g, 'q'), gift: true } });
      wucht(g, 0.05, 0.3);
      if (g.wege.q === 'a') for (let k = 1; k <= 6; k++) spaeter(g, k * 0.45, (h) => { flaeche(h, x, y, R, 17 * kraft(h, 'q'), { src: 'q', farbe: '#c8ff5a', still: true }); for (let i = 0; i < 5; i++) { const a = rnd(0, TAU), d = rnd(0, R); emit(h, 'dorn', { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, s: 0.9 }); } });
      if (g.wege.q === 'b' && n) for (const s of lebende(g)) if (Math.hypot(s.p.x - g.p.x, s.p.y - g.p.y) < 12) als(g, s, () => heile(g, g.stats.hp * Math.min(0.22, 0.03 + n * 0.012)));
    });
  },
  tikk(G) {
    const [x, y] = zielpunkt(G, 11), R = 6 * G.stats.area;
    zone(G, { art: 'magnet', x, y, r: R, dmg: 5 * kraft(G, 'q'), takt: 0.25, dauer: 1.25, dauerFest: true, src: 'q', farbe: '#7fe4ff', tick: (g, z, dt) => {
      g.gitter.query(z.x, z.y, z.r, (e) => { const dx = z.x - e.x, dy = z.y - e.y, l = Math.hypot(dx, dy) || 1, f = Math.min(l, (12 / Math.sqrt(e.masse)) * dt); if (l > 0.5) { e.x += (dx / l) * f; e.y += (dy / l) * f; } });
    } });
    spaeter(G, 1.25, (g) => {
      const eis = g.wege.q === 'b';
      flaeche(g, x, y, R * 0.7, 120 * kraft(g, 'q'), { kick: eis ? 0 : 13, weg: true, src: 'q', farbe: '#7fe4ff', frost: eis ? 2.4 : 0 });
      emit(g, 'beben', { x, y, r: R * 0.7, farbe: '#58d8ff', gross: true }); wucht(g, 0.08, 0.5); if (eis) emit(g, 'frost', { x, y, r: R * 0.7 });
      if (g.wege.q === 'a') spaeter(g, 0.45, (h) => {
        flaeche(h, x, y, R, 85 * kraft(h, 'q'), { kick: 16, weg: true, src: 'q', farbe: '#7fe4ff' }); emit(h, 'beben', { x, y, r: R, farbe: '#8fe8ff', gross: true }); wucht(h, 0.04, 0.4);
        const getroffen = new Set(); for (let i = 0; i < 6; i++) kette(h, { x: x + rnd(-2, 2), y: y + rnd(-2, 2) }, 3, 40 * kraft(h, 'q'), 'q', getroffen);
      });
    });
  },
};

const ladezeitQ = (G) => G.held.q.cd * G.stats.cd * (1 - (G.faehigkeiten.q - 1) * 0.07);

/** eingabe: Laufrichtung beim Tastendruck { x, y }; nur Brams Sprung nutzt sie. */
export function wirkeQ(G, eingabe = { x: 0, y: 0 }) {
  if (!beginneQ(G)) return false;
  emit(G, 'wirkt', { art: 'q', x: G.p.x, y: G.p.y, held: G.held.id });
  Q[G.held.id](G, eingabe);
  return true;
}
/** Gast online: Abklingzeit und Sprung sofort zeigen, die Wirkung kommt vom Gastgeber. */
export function ahneQ(G, eingabe) {
  if (!beginneQ(G)) return false;
  if (SPRUNG[G.held.id]) springe(G, eingabe);
  return true;
}
/** Prüft, ob Q bereit ist, und startet die Abklingzeit. */
function beginneQ(G) {
  const p = G.p;
  if (p.qCd > 0 || p.sprung || p.hp <= 0 || G.ergebnis) return false;
  // Doppelsprung: Nach dem ersten Sprung bleibt der zweite kurz frei
  const doppelt = G.held.id === 'bram' && G.wege.q === 'b' && !p.qFrei;
  p.qFrei = doppelt ? 2.4 : 0; p.qCd = p.qMax = doppelt ? 0.45 : ladezeitQ(G);
  p.angriff = null; p.roll = 0;
  p.face = Math.atan2(p.zielY - p.y, p.zielX - p.x);
  return true;
}

// ------------------------------------------------------------------ Große Fähigkeit R
const ULT = {
  bram: { dauer: 7, los(G) { flaeche(G, G.p.x, G.p.y, 7, 130 * kraft(G, 'r'), { kick: 24, weg: true, src: 'r', farbe: '#ffb04a' }); emit(G, 'beben', { x: G.p.x, y: G.p.y, r: 7, farbe: '#ffb04a', gross: true }); },
    tick(G, dt) { const p = G.p; p.ultTakt = (p.ultTakt || 0) - dt; if (p.ultTakt <= 0) { p.ultTakt = 0.3; const f = G.wege.r === 'b' ? 1.5 : 1; zone(G, { art: 'feuer', x: p.x, y: p.y, r: 1.9 * G.stats.area * f, dmg: 17 * kraft(G, 'r') * f, takt: 0.35, dauer: 2.2, src: 'r' }); } },
    ende(G) {
      if (G.wege.r !== 'b') return;
      const { x: px, y: py } = G.p, r = 2.6 * G.stats.area;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, d = i % 2 ? 6.5 : 3.8, x = px + Math.cos(a) * d, y = py + Math.sin(a) * d, t = 0.5 + i * 0.07; emit(G, 'meteor', { x, y, r, dauer: t }); spaeter(G, t, (g) => { flaeche(g, x, y, r, 90 * kraft(g, 'r'), { src: 'r', farbe: '#ff8a4a', kick: 12, weg: true }); emit(g, 'beben', { x, y, r, farbe: '#ff6a2a' }); wucht(g, 0, 0.14); }); }
    } },
  liss: { dauer: 2.6, los(G) { G.p.schutz = 3; G.p.ultTakt = 0; G.p.rPlus = 0; },
    ende(G) { if (G.wege.r !== 'a') return; const p = G.p, R = 7 * G.stats.area; flaeche(G, p.x, p.y, R, 170 * kraft(G, 'r'), { kick: 14, weg: true, src: 'r', farbe: '#b8fff4' }); emit(G, 'beben', { x: p.x, y: p.y, r: R, farbe: '#4ff2e0', gross: true }); wucht(G, 0.06, 0.6); },
    tick(G, dt) {
      const p = G.p; p.schutz = Math.max(p.schutz, 0.4); p.ultTakt -= dt;
      if (p.ultTakt > 0 || p.sprung) return;
      p.ultTakt = 0.13;
      const nah = []; G.gitter.query(p.x, p.y, 13, (e) => nah.push(e));
      if (!nah.length) return;
      const z = nah.find((e) => e.boss && Math.random() < 0.5) || nah[(Math.random() * nah.length) | 0], x0 = p.x, y0 = p.y, a = rnd(0, TAU);
      p.x = z.x + Math.cos(a) * 1.1; p.y = z.y + Math.sin(a) * 1.1; schiebeHeraus(G.T, p); p.face = p.lauf = Math.atan2(z.y - p.y, z.x - p.x);
      emit(G, 'schnitt', { x0, y0, x1: p.x, y1: p.y, farbe: '#4ff2e0' });
      emit(G, 'hieb', { x: p.x, y: p.y, a: p.face, r: 3.4 * G.stats.area, richtung: Math.random() < 0.5 ? 1 : -1, farbe: '#b8fff4', breit: 4 });
      if (G.wege.r === 'a') G.gitter.query(p.x, p.y, 7, (e) => { if (e.boss) return; const l = Math.hypot(p.x - e.x, p.y - e.y) || 1, k = 6 / Math.sqrt(e.masse); e.vx += ((p.x - e.x) / l) * k; e.vy += ((p.y - e.y) / l) * k; });
      const vorher = G.kills;
      flaeche(G, z.x, z.y, 3.2 * G.stats.area, 72 * kraft(G, 'r'), { kick: 5, src: 'r', farbe: '#b8fff4', festCrit: Math.random() < 0.4 }); wucht(G, 0.018, 0.14);
      if (G.wege.r === 'b') { const plus = Math.min(p.rMax - p.rPlus, (G.kills - vorher) * 0.06); p.rPlus += plus; p.rAktiv += plus; }
    } },
  oona: { dauer: 9, los(G) {
    const p = G.p, dauer = p.rMax, arme = G.wege.r === 'a' ? 4 : 2, wandert = G.wege.r === 'b'; let n = 0;
    G.bluete = { x: p.x, y: p.y, t: 0, dauer };
    flaeche(G, p.x, p.y, 6.5, 80 * kraft(G, 'r'), { kick: 18, weg: true, src: 'r', farbe: '#ff9ac0' });
    zone(G, { art: 'bluete', x: p.x, y: p.y, r: 7.5, dmg: 10 * kraft(G, 'r'), takt: 0.5, dauer, dauerFest: true, src: 'r', farbe: '#ff9ac0', langsam: { t: 0.7, f: 0.6 }, tick: (g, z, dt) => {
      if (wandert) { const dx = p.x - z.x, dy = p.y - z.y, l = Math.hypot(dx, dy); if (l > 1.6) { z.x += (dx / l) * 5 * dt; z.y += (dy / l) * 5 * dt; if (g.bluete) Object.assign(g.bluete, { x: z.x, y: z.y }); } }
      if (z.t < n * 0.16) return;
      n++;
      if (n % 5 === 0 && Math.hypot(p.x - z.x, p.y - z.y) < z.r) heile(g, g.stats.hp * 0.035);
      for (let i = 0; i < arme; i++) schuss(g, { x: z.x, y: z.y, h: 1.9, a: n * 0.47 + (i * TAU) / arme, v: 15, dmg: 26 * kraft(g, 'r'), modell: 'splitter', farbe: '#ff9ac0', durch: 3, dauer: 0.8, src: 'r', kick: 5, sucht: 1.4, s: 1.2 });
    } });
  } },
  tikk: { dauer: 7, los(G) { G.p.ultTakt = 0; },
    tick(G, dt) {
      const p = G.p, front = G.wege.r === 'a'; p.ultTakt -= dt; if (p.ultTakt > 0) return; p.ultTakt = front ? 0.055 : 0.11;
      const nah = []; G.gitter.query(p.x, p.y, 12, (e) => nah.push(e));
      let z = nah.length ? pick(nah) : null;
      if (z && front) { const dichte = (e) => { let k = e.boss ? 12 : 0; G.gitter.query(e.x, e.y, 2, () => k++); return k; }; for (let i = 0; i < 3; i++) { const e = pick(nah); if (dichte(e) > dichte(z)) z = e; } }
      const x = z ? z.x : p.x + rnd(-8, 8), y = z ? z.y : p.y + rnd(-8, 8);
      emit(G, 'einschlag', { x, y, farbe: '#7fe4ff' });
      flaeche(G, x, y, 1.9 * G.stats.area, 58 * kraft(G, 'r'), { kick: 6, weg: true, src: 'r', farbe: '#8fe8ff' }); G.shake = Math.min(0.5, G.shake + 0.06);
    } },
};

export function wirkeR(G) {
  const p = G.p;
  if (p.ult < 100 || p.rAktiv > 0 || p.hp <= 0 || G.ergebnis) return false;
  p.ult = 0; p.rAktiv = p.rMax = ULT[G.held.id].dauer * (1 + (G.faehigkeiten.r - 1) * 0.08) * (G.held.id === 'oona' && G.wege.r === 'b' ? 1.25 : 1);
  p.schutz = Math.max(p.schutz, 0.8);
  G.zeitlupe = 0.45;
  emit(G, 'wirkt', { art: 'r', x: p.x, y: p.y, held: G.held.id });
  wucht(G, 0.12, 0.7);
  ULT[G.held.id].los(G);
  return true;
}

export const angriffsReichweite = (id) => ANGRIFF[id].reichweite;
export const heldStufeMax = MAX_STUFE;
export const rollAnteil = (p) => clamp(1 - p.roll / ROLL_ZEIT, 0, 1);
export const rollLadezeit = ROLL_LADEN;
