// Kämpfe gegen Nachtfürsten und Titanen: Auftritt, Angriffsmuster mit Ankündigung, Wut ab halbem Leben.

import { rnd, TAU, turnTo, damp, pick } from '../core/util.js';
import { BOSSE } from '../daten/gegner.js';
import { schiebeHeraus, RADIUS } from './gelaende.js';
import { emit, haerte, wucht, verletze, feindschuss, warnung, spaeter, zone } from './kampf.js';
import { neuerGegner, schwarmArt } from './schwarm.js';
import { naechsteFigur, kaempfende, anker } from './spieler.js';
import { TITANMUSTER } from './titanmuster.js';

/** staerke: Anteil am üblichen Leben, für Fürsten, die nur nebenbei auftreten. */
export function rufeBoss(G, typ = G.welt.boss, staerke = 1) {
  const d = BOSSE[typ], p = anker(G), a = Math.atan2(-p.y, -p.x) + rnd(-0.3, 0.3);
  // Der Schwarm weicht zurück, damit der Auftritt Platz hat
  for (const e of G.gegner) if (Math.hypot(e.x - p.x, e.y - p.y) < 12) { e.vx += ((e.x - p.x) * 6) / e.masse; e.vy += ((e.y - p.y) * 6) / e.masse; }
  const b = {
    typ, boss: true, name: d.name, titel: d.titel, x: p.x + Math.cos(a) * 10, y: p.y + Math.sin(a) * 10, r: d.r, s: 1, masse: d.masse, speed: d.speed, dmg: d.dmg, xp: d.xp, farbe: d.farbe, fliegt: !!d.fliegt,
    vx: 0, vy: 0, mx: 0, my: 0, face: a + Math.PI, clip: 'roar', clipT: 0, zustand: 'auftritt', zt: 1.9, blitz: 0, langsam: 0, langsamF: 1, frost: 0, brennt: 0, brennDps: 0, brennTakt: 0, auftritt: 0, muster: d.muster.flatMap((m, i) => (G.schwer.erbe[i] ? [m, G.schwer.erbe[i]] : [m])), h: 0, folge: 0, wut: false, unverwundbar: true,
  };
  b.hp = b.maxHp = d.hp * haerte(G, 'boss') * G.gruppe.hp * staerke;
  schiebeHeraus(G.T, b);
  G.gegner.push(b); G.boss = b;
  emit(G, 'boss', { x: b.x, y: b.y, name: b.name, titel: b.titel });
  wucht(G, 0, 0.8);
}

export const spiele = (b, clip) => { b.clip = clip; b.clipT = 0; };
/** Der Fürst nimmt sich je Angriff eine Figur vor. */
export const opfer = (G, b) => (b.ziel?.hp > 0 && !b.ziel.von.waehlt ? b.ziel : (b.ziel = naechsteFigur(G, b.x, b.y)));
export const zuHeld = (G, b) => { const p = opfer(G, b); return Math.atan2(p.y - b.y, p.x - b.x); };

/** Jedes Muster startet den Angriff und liefert seine Dauer in Sekunden. */
const MUSTER = {
  stampf(G, b) { // drei Schläge, jeder zielt neu
    const n = b.wut ? 3 : 2;
    for (let i = 0; i < n; i++) spaeter(G, i * 1.15, (g) => {
      if (b.dead) return;
      spiele(b, 'slam'); b.face = zuHeld(g, b);
      const x = b.x + Math.cos(b.face) * 3, y = b.y + Math.sin(b.face) * 3;
      warnung(g, { form: 'kreis', x, y, r: 4.3, dauer: 0.95, dmg: b.dmg * 1.3, quelle: b, danach: (h, w) => { emit(h, 'beben', { x, y, r: w.r, farbe: b.farbe, gross: true }); wucht(h, 0.05, 0.6); for (let k = 0; k < 8; k++) feindschuss(h, x, y, (k / 8) * TAU + i, 6, b.dmg * 0.5, b.farbe); } });
    });
    return n * 1.15 + 0.5;
  },
  wurzeln(G, b) { // Wurzellinien fächern vom Boss aus
    spiele(b, 'cast'); const n = b.wut ? 7 : 5, a0 = zuHeld(G, b);
    for (let i = 0; i < n; i++) warnung(G, { form: 'linie', x: b.x, y: b.y, a: a0 + (i - (n - 1) / 2) * 0.42, laenge: 17, breite: 1.7, dauer: 0.95 + i * 0.07, dmg: b.dmg, quelle: b, danach: (g, w) => { for (let k = 1; k < 11; k++) emit(g, 'dorn', { x: w.x + Math.cos(w.a) * k * 1.6, y: w.y + Math.sin(w.a) * k * 1.6, s: 1.15 }); wucht(g, 0, 0.12); } });
    return 2.1;
  },
  brut(G, b) {
    spiele(b, 'cast'); const typ = schwarmArt(G), n = b.wut ? 16 : 11;
    spaeter(G, 0.6, (g) => { if (!b.dead) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; neuerGegner(g, typ, b.x + Math.cos(a) * 4, b.y + Math.sin(a) * 4); } });
    return 1.9;
  },
  ring(G, b) { // drei Ringe mit Lücke
    spiele(b, 'cast');
    for (let k = 0; k < (b.wut ? 4 : 3); k++) spaeter(G, 0.5 + k * 0.5, (g) => { if (b.dead) return; const n = 26, l = rnd(0, TAU); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (Math.abs(((a - l + Math.PI * 3) % TAU) - Math.PI) > 0.36) feindschuss(g, b.x, b.y, a, 5.4, b.dmg * 0.55, b.farbe); } emit(g, 'ring', { x: b.x, y: b.y }); });
    return 2.6;
  },
  sprung(G, b) {
    spiele(b, 'slam'); const p = opfer(G, b), x1 = p.x + p.mx * 0.35, y1 = p.y + p.my * 0.35, x0 = b.x, y0 = b.y; b.face = Math.atan2(y1 - y0, x1 - x0);
    warnung(G, { form: 'kreis', x: x1, y: y1, r: 4.8, dauer: 1.02, dmg: b.dmg * 1.4, quelle: b, folgt: (g, w) => { const k = Math.min(1, Math.max(0, (w.t - 0.3) / 0.72)); b.x = x0 + (x1 - x0) * k; b.y = y0 + (y1 - y0) * k; },
      danach: (g, w) => { emit(g, 'beben', { x: w.x, y: w.y, r: 4.8, farbe: '#ff8126', gross: true }); wucht(g, 0.07, 0.8); zone(g, { art: 'lava', feind: true, x: w.x, y: w.y, r: 3.1, dmg: b.dmg * 0.5, takt: 0.5, dauer: b.wut ? 6 : 4 }); for (let k = 0; k < 10; k++) feindschuss(g, w.x, w.y, (k / 10) * TAU, 6.4, b.dmg * 0.5, '#ff8126'); } });
    return b.wut ? 1.6 : 2.0;
  },
  regen(G, b) { // Glutregen um den Helden
    spiele(b, 'cast'); const n = b.wut ? 16 : 11;
    for (let i = 0; i < n; i++) spaeter(G, 0.4 + i * 0.13, (g) => { if (b.dead) return; const p = pick(kaempfende(g))?.p || g.mitte, x = p.x + rnd(-6, 6), y = p.y + rnd(-6, 6); emit(g, 'meteor', { x, y, r: 2, dauer: 0.95, feind: true }); warnung(g, { form: 'kreis', x, y, r: 2, dauer: 0.95, dmg: b.dmg, danach: () => { emit(g, 'beben', { x, y, r: 2, farbe: '#ff8126' }); wucht(g, 0, 0.12); } }); });
    return 2.9;
  },
  faecher(G, b) {
    spiele(b, 'cast');
    for (let k = 0; k < (b.wut ? 5 : 3); k++) spaeter(G, 0.45 + k * 0.38, (g) => { if (b.dead) return; b.face = zuHeld(g, b); for (let i = -4; i <= 4; i++) feindschuss(g, b.x + Math.cos(b.face) * 1.6, b.y + Math.sin(b.face) * 1.6, b.face + i * 0.17 + (k % 2) * 0.085, 8.2, b.dmg * 0.6, b.farbe, { r: 0.34 }); emit(g, 'spuckt', { x: b.x, y: b.y }); });
    return 2.5;
  },
  spirale(G, b) {
    spiele(b, 'cast'); const n = b.wut ? 54 : 40, dreh = Math.random() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) spaeter(G, 0.45 + i * 0.05, (g) => { if (b.dead) return; for (let k = 0; k < 3; k++) feindschuss(g, b.x, b.y, dreh * i * 0.21 + (k * TAU) / 3, 5.2, b.dmg * 0.5, k ? b.farbe : '#b68cff', { dreh: 0.16 * dreh }); if (i % 6 === 0) emit(g, 'ring', { x: b.x, y: b.y }); });
    return 3.3;
  },
  schwingen(G, b) { // Flügelschlag: großer Kegel, stößt zurück
    spiele(b, 'slam'); b.face = zuHeld(G, b);
    warnung(G, { form: 'kegel', x: b.x, y: b.y, a: b.face, r: 11, winkel: 1.5, dauer: 0.95, dmg: b.dmg * 1.2, quelle: b, danach: (g, w) => { emit(g, 'hieb', { x: w.x, y: w.y, a: w.a, r: 11, richtung: 1, farbe: '#ff86e0', breit: 1.5 }); wucht(g, 0.04, 0.5); for (let i = -5; i <= 5; i++) feindschuss(g, w.x, w.y, w.a + i * 0.13, 9.5, b.dmg * 0.5, '#ff86e0'); } });
    return 1.7;
  },
  strahlen(G, b) { // Sternkreuz, zweimal versetzt
    spiele(b, 'cast'); const n = b.wut ? 8 : 6, a0 = rnd(0, TAU);
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) spaeter(G, k * 0.95, (g) => { if (!b.dead) warnung(g, { form: 'linie', x: b.x, y: b.y, a: a0 + ((i + k * 0.5) / n) * TAU, laenge: 22, breite: 1.5, dauer: 0.95, dmg: b.dmg * 1.1, farbe: '#ff86e0', quelle: b, danach: (h, w) => { emit(h, 'strahl', { x: w.x, y: w.y, a: w.a, len: 22, breite: 1.5, farbe: '#ff86e0' }); if (!i) wucht(h, 0, 0.3); } }); });
    return 2.5;
  },
};

const FLUG_S = 0.26; // so schnell ist ein Sturzflug vorbei
export function bewegeBoss(G, dt) {
  const b = G.boss;
  if (!b || b.dead) return;
  const p = opfer(G, b);
  if (!b.wut && (b.hp < b.maxHp * 0.5 || (G.pakt.wut && !b.unverwundbar))) { b.wut = true; b.speed *= 1.25; spiele(b, 'roar'); b.zustand = 'pause'; b.zt = 1.4; emit(G, 'wut', { x: b.x, y: b.y, farbe: b.farbe }); wucht(G, 0.1, 0.8); }
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 0.01;
  b.zt -= dt; b.schirm = Math.max(0, (b.schirm || 0) - dt);
  if (b.flug) { const f = b.flug; f.t += dt; const k = Math.min(1, f.t / FLUG_S); b.x = f.x0 + (f.x1 - f.x0) * k; b.y = f.y0 + (f.y1 - f.y0) * k; if (k >= 1) b.flug = null; }
  let vx = 0, vy = 0;
  if (b.zustand === 'jagt') {
    b.face = turnTo(b.face, Math.atan2(dy, dx), 4 * dt);
    const halte = b.fliegt ? 6 : 2.4;
    const v = b.speed * (d > 18 ? 2.2 : 1); if (d > halte) { vx = (dx / d) * v; vy = (dy / d) * v; } else if (b.fliegt) { vx = (-dy / d) * b.speed; vy = (dx / d) * b.speed; }
    if (b.zt <= 0) { const m = b.muster; b.zustand = 'greift'; if (G.spieler.length > 1) b.ziel = pick(kaempfende(G))?.p; const art = m[b.folge++ % m.length]; b.zt = (MUSTER[art] || TITANMUSTER[art])(G, b); }
  } else if (b.zt <= 0) { b.unverwundbar = b.tief = false; b.zustand = 'jagt'; b.zt = (b.wut ? 0.55 : 1.0) + rnd(0, 0.4); spiele(b, 'move'); }
  b.mx = damp(b.mx, vx, 5, dt); b.my = damp(b.my, vy, 5, dt);
  b.x += b.mx * dt; b.y += b.my * dt; b.vx = b.vy = 0;
  if (!b.fliegt) schiebeHeraus(G.T, b); else { const l = Math.hypot(b.x, b.y) / (RADIUS - 4); if (l > 1) { b.x /= l; b.y /= l; } }
  if (!b.unverwundbar && !b.tief) for (const { p: q } of G.spieler) if (Math.hypot(q.x - b.x, q.y - b.y) < b.r + q.r) verletze(G, b.dmg, b.x, b.y, q);
}
