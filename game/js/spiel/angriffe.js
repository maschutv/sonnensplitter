// Grundangriffe: je Held drei Waffen, die erste trägt er von Anfang an. Namen, Texte und Preise stehen in daten/waffen.js in derselben Reihenfolge.
//
// takt: Sekunden zwischen zwei Schlägen, reichweite: ab wann er zuschlägt, treff: wann im Schwung es trifft (Anteil von dauer),
// schwer: bremst beim Schlagen, nahkampf: die Reichweite wächst mit der Flächengröße.
// los(G, a, n, st): Richtung, Schlag 0 bis 2 der Folge, Stufe des Grundangriffs.

import { rnd, TAU } from '../core/util.js';
import { emit, wucht, treffer, flaeche, schuss, zone, spaeter, heile } from './kampf.js';

const STUFEN = [1, 1.28, 1.62, 2.05, 2.6];
export const ANGRIFF = {
  bram: [{
    takt: 0.74, reichweite: 4.2, schwer: true, nahkampf: true, dauer: 0.42, treff: 0.4,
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
  }, { // Kettenstern: kreist um den Helden, der dritte Schwung fliegt weit hinaus
    takt: 0.92, reichweite: 4.7, dauer: 0.5, treff: 0.4, schwer: true, nahkampf: true,
    los(G, a, n, st) {
      const p = G.p, ult = p.rAktiv > 0, r = (3.4 + (st - 1) * 0.12) * G.stats.area * (ult ? 1.35 : 1), dmg = 29 * STUFEN[st - 1] * (ult ? 1.5 : 1);
      if (flaeche(G, p.x, p.y, r, dmg, { kick: 8, weg: true, src: 'held', farbe: '#ffc27a' })) wucht(G, 0.03, 0.14);
      emit(G, 'hieb', { x: p.x, y: p.y, a, r, richtung: n % 2 ? -1 : 1, farbe: '#ff9a3a', breit: TAU });
      if (n < 2 && !G.evo.held && !(ult && G.wege.r === 'a')) return;
      schuss(G, { x: p.x, y: p.y, a, v: 15, dmg: dmg * 0.9, r: 0.95 * G.stats.area, modell: 'stachelkugel', spin: 9, farbe: '#ffb04a', durch: 99, dauer: 2.2, kehrt: 0.6, s: 1.8 * G.stats.area, src: 'held', kick: 9, brennt: G.evo.held ? { t: 2.5, dps: 14 } : null });
    },
  }, { // Zwillingsäxte: schnell und nah, der dritte Schlag wirft beide
    takt: 0.4, reichweite: 3.5, dauer: 0.3, treff: 0.4, nahkampf: true,
    los(G, a, n, st) {
      const p = G.p, ult = p.rAktiv > 0, r = (2.6 + (st - 1) * 0.08) * G.stats.area * (ult ? 1.45 : 1), dmg = 17 * STUFEN[st - 1] * (ult ? 1.5 : 1);
      kegel(G, a, r, 2.1, dmg, { kick: 4, src: 'held', farbe: '#ffc27a', brennt: G.evo.held ? { t: 2, dps: 12 } : null });
      emit(G, 'hieb', { x: p.x, y: p.y, a, r, richtung: n % 2 ? -1 : 1, farbe: '#ff7a3a', breit: 2.1 });
      if (n < 2 && !(ult && G.wege.r === 'a')) return;
      const m = G.evo.held ? 4 : 2; for (let i = 0; i < m; i++) schuss(G, { x: p.x, y: p.y, a: a + (i - (m - 1) / 2) * 0.42, v: 16, dmg: dmg * 1.1, r: 0.6, modell: 'wurfaxt', farbe: '#ffb04a', durch: 99, dauer: 1.8, kehrt: 0.45, spin: 18, s: 0.9 * G.stats.area, src: 'held', kick: 5 });
    },
  }],
  liss: [{
    takt: 0.36, reichweite: 7.5, dauer: 0.28, treff: 0.42,
    los(G, a, n, st) {
      const p = G.p, r = 2.3 * G.stats.area, dmg = 16 * STUFEN[st - 1];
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
  }, { // Sternenspeer: durchstößt alles auf einer Linie, der dritte Stoß fliegt davon
    takt: 0.52, reichweite: 5.8, dauer: 0.34, treff: 0.4,
    los(G, a, n, st) {
      const p = G.p, l = (5.2 + (st - 1) * 0.15) * G.stats.area, dmg = 26 * STUFEN[st - 1];
      linie(G, a, l, 1.5 * G.stats.area, dmg, { kick: 6, src: 'held', farbe: '#b8fff4' });
      emit(G, 'schnitt', { x0: p.x, y0: p.y, x1: p.x + Math.cos(a) * l, y1: p.y + Math.sin(a) * l, farbe: '#4ff2e0' });
      if (n < 2 && !G.evo.held) return;
      const m = 1 + Math.floor(G.stats.count / 2) + (G.evo.held && n === 2 ? 2 : 0);
      for (let i = 0; i < m; i++) schuss(G, { x: p.x, y: p.y, a: a + (i - (m - 1) / 2) * 0.22, v: 26, dmg: dmg * 1.1, r: 0.7, modell: 'feder', farbe: '#7ff7e6', durch: 99, dauer: 0.5, s: 2.4 * G.stats.area, src: 'held', kick: 6 });
    },
  }, { // Federbogen: schießt aus der Ferne, der dritte Schuss fächert auf
    takt: 0.46, reichweite: 11, dauer: 0.3, treff: 0.35,
    los(G, a, n, st) {
      const p = G.p, m = (n === 2 ? 6 : 2) + (st >= 3 ? 1 : 0) + Math.floor(G.stats.count / 2) + (G.evo.held ? 2 : 0), dmg = 14 * STUFEN[st - 1], breit = n === 2 ? 0.17 : 0.1;
      for (let i = 0; i < m; i++) schuss(G, { x: p.x, y: p.y, a: a + (i - (m - 1) / 2) * breit, v: 22, dmg, r: 0.42, modell: 'feder', farbe: '#7ff7e6', durch: 1 + Math.floor(st / 2) + (G.evo.held ? 3 : 0), dauer: 0.6, sucht: 1.6, s: 1.2 * G.stats.area, src: 'held', kick: 3 });
      emit(G, 'muendung', { x: p.x + Math.cos(a) * 0.8, y: p.y + Math.sin(a) * 0.8, farbe: '#7ff7e6' });
    },
  }],
  oona: [{
    takt: 0.68, reichweite: 9.5, dauer: 0.4, treff: 0.5,
    los(G, a, n, st) {
      const p = G.p, m = 1 + Math.floor(st / 2) + Math.floor(G.stats.count / 2) + (G.evo.held ? 2 : 0), dmg = 17 * STUFEN[st - 1], R = 1.75 * G.stats.area * (G.evo.held ? 1.25 : 1);
      for (let i = 0; i < m; i++) schuss(G, {
        x: p.x + Math.cos(a) * 0.7, y: p.y + Math.sin(a) * 0.7, h: 1.2, a: a + (i - (m - 1) / 2) * 0.24 + rnd(-0.05, 0.05), v: 14, dmg: dmg * 0.4, r: 0.35, modell: 'kugel', farbe: '#c8ff5a', dauer: 0.75, sucht: 3.5, src: 'held', s: 0.85,
        beiEnde: (g, s) => { flaeche(g, s.x, s.y, R, dmg, { kick: 4, weg: true, src: 'held', farbe: '#c8ff5a', brennt: { t: 2.5, dps: dmg * 0.3, gift: true } }); emit(g, 'platzer', { x: s.x, y: s.y, r: R, farbe: '#b8f04a' }); if (g.evo.held && Math.random() < 0.35) zone(g, { art: 'gift', x: s.x, y: s.y, r: 1.6, dmg: 9, takt: 0.4, dauer: 2, src: 'held' }); },
      });
    },
  }, { // Dornenpeitsche: weiter Schlag aus der Nähe, der Leben zurückgibt
    takt: 0.6, reichweite: 5, dauer: 0.4, treff: 0.45,
    los(G, a, n, st) {
      const p = G.p, r = (4.1 + (st - 1) * 0.12) * G.stats.area, dmg = 22 * STUFEN[st - 1], evo = G.evo.held;
      const k = kegel(G, a, r, evo ? 2.6 : 1.9, dmg, { kick: 3, src: 'held', farbe: '#c8ff5a', langsam: { t: 1.2, f: 0.55 }, brennt: { t: 2, dps: dmg * 0.25, gift: true } });
      if (k) heile(G, G.stats.hp * 0.0012 * Math.min(8, k) * (evo ? 2 : 1));
      emit(G, 'hieb', { x: p.x, y: p.y, a, r, richtung: n % 2 ? -1 : 1, farbe: '#a8f05a', breit: evo ? 2.6 : 1.9 });
      if (n < 2) return;
      for (let i = 1; i <= 5; i++) spaeter(G, i * 0.05, (g) => { const x = p.x + Math.cos(a) * i * 1.7, y = p.y + Math.sin(a) * i * 1.7; flaeche(g, x, y, 1.3 * g.stats.area, dmg * 0.8, { src: 'held', farbe: '#c8ff5a', kick: 4, weg: true }); emit(g, 'dorn', { x, y, s: 1.1 }); });
    },
  }, { // Bienenkorb: viele kleine Jägerinnen suchen sich selbst ein Ziel
    takt: 0.82, reichweite: 10, dauer: 0.42, treff: 0.45,
    los(G, a, n, st) {
      const p = G.p, m = 3 + st + Math.floor(G.stats.count) + (G.evo.held ? 4 : 0), dmg = 12 * STUFEN[Math.min(4, st - 1)] ** 0.8;
      for (let i = 0; i < m; i++) schuss(G, { x: p.x + Math.cos(a) * 0.6, y: p.y + Math.sin(a) * 0.6, h: 1.2, a: a + (i - (m - 1) / 2) * 0.3 + rnd(-0.1, 0.1), v: 11.5, dmg, r: 0.4, modell: 'kugel', farbe: '#ffd84d', durch: G.evo.held ? 3 : 1, dauer: 1.7, sucht: 8, s: 0.5, src: 'held', kick: 1.5, brennt: { t: 2, dps: dmg * 0.3, gift: true } });
    },
  }],
  tikk: [{
    takt: 0.21, reichweite: 9.5, dauer: 0.22, treff: 0.15,
    los(G, a, n, st) {
      const p = G.p, m = 1 + (st >= 4 ? 1 : 0) + Math.floor(G.stats.count / 2) + (G.evo.held ? 1 : 0), dmg = 10 * STUFEN[st - 1], spr = 2 + Math.floor(st / 2) + (G.evo.held ? 3 : 0);
      for (let i = 0; i < m; i++) schuss(G, {
        x: p.x + Math.cos(a) * 0.8, y: p.y + Math.sin(a) * 0.8, a: a + (i - (m - 1) / 2) * 0.12 + rnd(-0.045, 0.045), v: 24, dmg, r: 0.32, modell: 'splitter', farbe: '#7fe4ff', dauer: 0.48, durch: 1, src: 'held', kick: 2.5, s: 0.95,
        beiTreffer: (g, s, e) => { if (Math.random() < 0.5 + st * 0.05) kette(g, e, spr, dmg * 0.6, 'held', new Set([e])); },
      });
      emit(G, 'muendung', { x: p.x + Math.cos(a) * 0.95, y: p.y + Math.sin(a) * 0.95, farbe: '#7fe4ff' });
    },
  }, { // Dampfwerfer: brennender Kegel aus nächster Nähe
    takt: 0.15, reichweite: 5.3, dauer: 0.15, treff: 0.1,
    los(G, a, n, st) {
      const p = G.p, r = (5 + (st - 1) * 0.15) * G.stats.area, dmg = 7.6 * STUFEN[st - 1] * (1 + Math.floor(G.stats.count) * 0.12), evo = G.evo.held;
      kegel(G, a, r, evo ? 1.5 : 0.95, dmg, { kick: 1.2, src: 'held', farbe: '#ffb84d', brennt: { t: 2, dps: dmg * 1.1 }, langsam: evo ? { t: 0.6, f: 0.6 } : null });
      emit(G, 'dampf', { x: p.x + Math.cos(a) * 0.9, y: p.y + Math.sin(a) * 0.9, a, r, breit: evo ? 1.5 : 0.95, farbe: '#ffa53a' });
    },
  }, { // Schienengewehr: ein schwerer Schuss quer durch das ganze Rudel
    takt: 0.95, reichweite: 13, dauer: 0.42, treff: 0.3, schwer: true,
    los(G, a, n, st) {
      const p = G.p, l = 14.5, breite = 1.3 * G.stats.area, m = 1 + Math.floor(G.stats.count / 2), dmg = 58 * STUFEN[st - 1];
      for (let i = 0; i < m; i++) {
        const w = a + (i - (m - 1) / 2) * 0.16, ziele = linie(G, w, l, breite, dmg, { kick: 9, src: 'held', farbe: '#8fe8ff' });
        emit(G, 'strahl', { x: p.x + Math.cos(w) * 0.8, y: p.y + Math.sin(w) * 0.8, a: w, len: l, breite, farbe: '#58d8ff' });
        if (n === 2 || G.evo.held) for (const e of ziele.slice(0, G.evo.held ? 8 : 4)) kette(G, e, G.evo.held ? 3 : 2, dmg * 0.4, 'held', new Set(ziele));
      }
      wucht(G, 0.02, 0.22);
    },
  }],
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

/** Alles auf einer Linie vom Helden aus treffen; liefert die Getroffenen. */
function linie(G, a, l, breite, dmg, o) {
  const p = G.p, c = Math.cos(a), s = Math.sin(a), ziele = [];
  G.gitter.query(p.x + (c * l) / 2, p.y + (s * l) / 2, l / 2 + breite, (e) => { const dx = e.x - p.x, dy = e.y - p.y, w = dx * c + dy * s; if (w > -e.r && w < l + e.r && Math.abs(dy * c - dx * s) < breite / 2 + e.r) ziele.push(e); });
  for (const e of ziele) treffer(G, e, dmg, { ...o, kx: c, ky: s });
  return ziele;
}

/** Tikks Weg „Überdrehzahl“ wirkt gerade. */
export const ueberdreht = (G) => G.p.rAktiv > 0 && G.held.id === 'tikk' && G.wege.r === 'b';

/** Die Waffe, die der handelnde Held trägt. */
export const waffeVon = (G) => ANGRIFF[G.held.id][G.held.waffe || 0];

export function grundangriff(G, dt) {
  const p = G.p, A = waffeVon(G);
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
    const z = G.gitter.nearest(p.x, p.y, A.reichweite * (A.nahkampf ? G.stats.area : 1));
    if (!z) return;
    a = Math.atan2(z.y - p.y, z.x - p.x);
  }
  const takt = A.takt * G.stats.cd * (ueberdreht(G) ? 0.5 : 1);
  p.cdAngriff = takt;
  p.angriff = { a, t: 0, dauer: Math.min(A.dauer, takt * 0.98), n: p.serie % 3 };
  p.serie++;
}
