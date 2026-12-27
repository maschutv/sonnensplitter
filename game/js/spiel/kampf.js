// Schaden, Tod, Zustände, Geschosse, Zonen und Ankündigungen.
//
// Die Spiellogik kennt weder Grafik noch Ton. Was sichtbar oder hörbar sein soll, landet als
// Ereignis in G.ev; Grafik und Klang lesen die Liste einmal pro Bild.

import { rnd, TAU, clamp } from '../core/util.js';
import { GEGNER } from '../daten/gegner.js';
import { schiebeHeraus, flussMitte, FLUSS_BREITE, RADIUS } from './gelaende.js';
import { hatKraft } from '../daten/kraefte.js';
import { SCHAERFE_WERT } from '../daten/waffen.js';
import { als } from './spieler.js';
import { faengtAb, stehtAuf, stichtZurueck } from './relikte.js';

/** Jedes Ereignis merkt sich, welcher Spieler es ausgelöst hat (nr); online entscheidet das, wer es sieht und hört. */
export const emit = (G, t, d = {}) => { d.t = t; d.nr ??= G.ich?.nr ?? 0; G.ev.push(d); };

/** Kurzes Einfrieren (Trefferwucht) und Kamerawackeln. */
export function wucht(G, stop, shake) {
  if (G.frei) return; // online wackelt es nur dort, wo etwas geschieht: siehe erschuettere
  G.stop = Math.max(G.stop, stop);
  G.shake = Math.min(1, G.shake + shake);
}

/** Online: Wackeln des eigenen Bildes aus dem, was in der Nähe von p geschieht. */
export function erschuettere(G, ereignisse, p) {
  for (const e of ereignisse) {
    const k = e.t === 'beben' ? (e.gross ? 0.5 : 0.14) : e.t === 'autsch' && e.nr === p.von.nr ? 0.35 : e.t === 'boss' || e.t === 'wut' || e.t === 'bossTot' ? 0.8 : e.t === 'wirkt' && e.art === 'r' ? 0.5 : 0;
    if (k) G.shake = Math.min(1, G.shake + k * Math.max(0, 1 - Math.hypot(e.x - p.x, e.y - p.y) / 24));
  }
}

/** Wie stark ein Wert der Gegner angehoben ist: durch Spielart und Level (G.schwer) und durch Nachtpakte (G.pakt). */
export const haerte = (G, k) => G.schwer[k] * G.pakt[k];

/** Verzögerte Aktion: fn wird nach `sek` Spielzeit im Namen desselben Spielers ausgeführt. */
export const spaeter = (G, sek, fn) => G.zeitplan.push({ t: sek, fn, von: G.ich });

// ------------------------------------------------------------------ Schaden an Gegnern
/**
 * o: { kick, kx, ky, farbe, src, brennt, langsam, frost, still, festCrit }
 * kx/ky = Stoßrichtung; ohne Angabe vom Helden weg.
 */
export function treffer(G, e, dmg, o = {}) {
  if (e.dead || e.unverwundbar || e.tief) return 0;
  const S = G.stats, crit = !o.still && (o.festCrit || Math.random() < S.crit);
  let d = dmg * S.dmg * (o.src === 'held' ? 1 + G.ich.schaerfe * SCHAERFE_WERT : 1) * (G.ich.relikte.siegesrausch ? 1 + Math.min(0.4, G.rausch.n * 0.002) : 1) * (crit ? S.critDmg : 1) * (e.frost > 0 ? 1.25 : 1) * rnd(0.92, 1.08);
  if (GEGNER[e.typ]?.schild && imSchild(G, e, o)) { d *= 0.25; o = { ...o, farbe: '#a8b4d8' }; }
  if (e.schirm > 0) { d *= 0.12; o = { ...o, farbe: '#5ab8ff' }; }
  d = Math.max(1, hatKraft(G.ich, 'gold') ? d * 1.35 : d);
  e.hp -= d;
  e.blitz = 1;
  const echt = Math.min(d, d + Math.min(0, e.hp)); // was über den Tod hinausgeht, zählt nicht
  G.schaden += echt; G.ich.schaden += echt; G.quellen[o.src || 'sonst'] = (G.quellen[o.src || 'sonst'] || 0) + echt;
  if (o.kick) {
    let kx = o.kx, ky = o.ky;
    if (kx === undefined) { kx = e.x - G.p.x; ky = e.y - G.p.y; }
    const l = Math.hypot(kx, ky) || 1, k = o.kick / e.masse;
    e.vx += (kx / l) * k; e.vy += (ky / l) * k;
  }
  if (o.brennt) { e.brennt = Math.max(e.brennt, o.brennt.t); e.brennDps = Math.max(e.brennDps, o.brennt.dps); e.gift = !!o.brennt.gift; e.brennVon = G.ich; }
  if (o.langsam) { e.langsam = Math.max(e.langsam, o.langsam.t); e.langsamF = o.langsam.f; }
  if (o.frost && !e.boss) e.frost = Math.max(e.frost, o.frost * (e.elite ? 0.4 : 1));
  emit(G, 'treffer', { x: e.x, y: e.y, h: e.h || 0, r: e.r, d, crit, farbe: o.farbe || '#ffffff', still: o.still });
  if (e.hp <= 0) toete(G, e);
  return d;
}

/** Kommt der Treffer von vorn auf den erhobenen Schild? */
function imSchild(G, e, o) {
  if (e.offen || e.frost > 0) return false;
  const a = o.kx === undefined ? Math.atan2(G.p.y - e.y, G.p.x - e.x) : Math.atan2(-o.ky, -o.kx);
  return Math.cos(a - e.face) > 0.4;
}

/** Alle Gegner im Kreis treffen; fn(e) darf Zusätze liefern. Gibt die Anzahl zurück. */
export function flaeche(G, x, y, r, dmg, o = {}) {
  const ziele = [];
  G.gitter.query(x, y, r, (e) => ziele.push(e));
  for (const e of ziele) treffer(G, e, dmg, o.weg ? { ...o, kx: e.x - x || 0.01, ky: e.y - y } : o);
  return ziele.length;
}

function toete(G, e) {
  e.dead = true;
  G.kills++;
  G.rausch.n++; G.rausch.t = 3.2;
  if (G.rausch.n > G.rausch.best) G.rausch.best = G.rausch.n;
  if ([50, 100, 200, 400, 800].includes(G.rausch.n)) emit(G, 'rausch', { n: G.rausch.n });
  for (const s of G.spieler) if (!s.p.rAktiv) s.p.ult = Math.min(100, s.p.ult + (e.boss ? 30 : e.elite ? 12 : 0.32 + e.xp * 0.12) * (s === G.ich ? 1 : 0.5));
  emit(G, 'tod', { typ: e.typ, x: e.x, y: e.y, h: e.h || 0, vx: e.vx, vy: e.vy, r: e.r, s: e.s, face: e.face, farbe: e.farbe, elite: !!e.elite, boss: !!e.boss, frost: e.frost > 0, zeit: e.clipT, clip: e.clip });

  if (e.frost > 0 && G.evo.frost) flaeche(G, e.x, e.y, 2, 26, { src: 'frost', farbe: '#9fe8ff', kick: 4, weg: true });
  if (e.gift && G.evo.sporen && Math.random() < 0.3 && G.zonen.length < 40) zone(G, { art: 'gift', x: e.x, y: e.y, r: 1.7, dmg: 12, takt: 0.4, dauer: 2.6, src: 'sporen' });

  leuchte(G, e);
  if (G.ich.relikte.blutmond && ++G.ich.blut >= 12) { G.ich.blut = 0; if (G.p.hp > 0) heile(G, 1 + G.stats.hp * 0.02); }
  if (e.boss) return; // Belohnung regelt der Bossablauf
  if (e.typ === 'erzader') { streueErz(G, e.x, e.y, 3); return; }
  beute(G, e);
  if (e.elite) {
    wucht(G, 0.09, 0.45);
    legeTruhe(G, e.x, e.y);
    streueErz(G, e.x, e.y, 1);
  }
}

/** Ein Sternenei in der Nähe nimmt das Licht des Besiegten auf. */
function leuchte(G, e) { const A = G.auftrag; if (A?.ei && Math.hypot(e.x - A.x, e.y - A.y) < A.r) { A.licht += e.elite ? 5 : 1; if (A.licht <= A.soll) emit(G, 'licht', { x0: e.x, y0: e.y, x1: A.x, y1: A.y }); } }

/** Truhen und Portal nie in einem Gebäude oder im Fluss ablegen: Der eine wäre versperrt, der andere kann Lava führen. */
export function freierPlatz(G, x, y, r) {
  const k = { x, y, r }, ufer = FLUSS_BREITE / 2 + r; let seite = y < flussMitte(G.T, x) ? -1 : 1;
  const ausDemFluss = () => { const m = flussMitte(G.T, k.x); if (Math.abs(k.y - m) >= ufer) return false; k.y = m + seite * (ufer + 0.05); return true; };
  // Manchmal schieben sich Felsen und Ufer gegenseitig den Platz zu: dann etwas weiter weg noch einmal versuchen
  for (let j = 0; j < 12; j++) {
    k.x = x + Math.cos(j * 2.4) * j; k.y = y + Math.sin(j * 2.4) * j; seite = k.y < flussMitte(G.T, k.x) ? -1 : 1;
    for (let i = 0; i < 24; i++) { const nass = ausDemFluss(); if (!schiebeHeraus(G.T, k) && !nass) return k; }
  }
  return k;
}
/** Freie Stelle `weit` Meter vom Punkt m entfernt, auf derselben Seite des Flusses. */
export function stelle(G, m, weit, r = 1) {
  const ufer = m.y < flussMitte(G.T, m.x) ? -1 : 1; let best = null, bd = Infinity;
  for (let i = 0; i < 24; i++) {
    const a = rnd(0, TAU), p = freierPlatz(G, m.x + Math.cos(a) * weit, m.y + Math.sin(a) * weit, r), zuWeit = Math.max(0, Math.hypot(p.x, p.y) - (RADIUS - 6));
    const fehler = zuWeit * 5 + (Math.sign(p.y - flussMitte(G.T, p.x)) === ufer ? 0 : 20) + Math.abs(Math.hypot(p.x - m.x, p.y - m.y) - weit);
    if (fehler < bd) { bd = fehler; best = p; if (fehler < 1) break; }
  }
  return best;
}
export function legeTruhe(G, x, y) {
  const k = freierPlatz(G, x, y, 0.9);
  G.beute.push({ art: 'truhe', x: k.x, y: k.y, vx: 0, vy: 0, t: 0 });
}

/** Sternerz für die Schmiede. Eine Ader gibt mehr her als ein Alphawesen. */
export function streueErz(G, x, y, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = n > 1 ? rnd(3, 6) : 1.5; G.beute.push({ art: 'erz', wert: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0 }); } }

/** Nimmt von einigen zufälligen Erfahrungssteinen den fernsten weg und liefert seinen Wert: Zurückgelassenes wandert so mit. */
function hebeAuf(G, e) {
  let fern = null, weit = -1;
  for (let i = 0; i < 8; i++) { const b = G.beute[(Math.random() * G.beute.length) | 0], d = Math.hypot(b.x - e.x, b.y - e.y); if (b.art === 'xp' && !b.weg && !b.zieht && b.wert < 200 && d > weit) { weit = d; fern = b; } }
  if (!fern) return 0; fern.weg = true; return fern.wert;
}

function beute(G, e) {
  let xp = e.xp * (e.elite ? 6 : 1);
  while (xp > 0) {
    let w = xp >= 25 ? 25 : xp >= 5 ? 5 : 1;
    xp -= w;
    // Bei sehr vielen Steinen auf dem Boden: einen fernen aufheben und hier dazulegen
    if (G.beute.length > 420) w += hebeAuf(G, e);
    G.beute.push({ art: 'xp', wert: w, x: e.x, y: e.y, vx: rnd(-2.5, 2.5), vy: rnd(-2.5, 2.5), t: 0 });
  }
  if (hatKraft(G.ich, 'gold') && Math.random() < 0.35) G.beute.push({ art: 'muenze', wert: 1, x: e.x, y: e.y, vx: rnd(-3, 3), vy: rnd(-3, 3), t: 0, zieht: 0.01 });
  const z = Math.random();
  if (z < 0.006) G.beute.push({ art: 'herz', x: e.x, y: e.y, vx: 0, vy: 0, t: 0 });
  else if (z < 0.0075) G.beute.push({ art: 'magnet', x: e.x, y: e.y, vx: 0, vy: 0, t: 0 });
  else if (z < 0.035 || e.elite) G.beute.push({ art: 'muenze', wert: e.elite ? 8 : 1, x: e.x, y: e.y, vx: rnd(-2, 2), vy: rnd(-2, 2), t: 0 });
}

// ------------------------------------------------------------------ Schaden am Helden
/** Niemand steht mehr. Wer den letzten Fürsten schon besiegt hat (Zugabe), dem ist der Sieg trotzdem sicher. */
export const verliere = (G) => { G.ergebnis ??= G.siegZeit !== null ? 'sieg' : 'gefallen'; };

export function verletze(G, dmg, x, y, p = G.p) {
  const { held, stats } = p.von;
  if (p.von.waehlt || p.schutz > 0 || p.roll > 0 || p.hp <= 0 || G.ergebnis || faengtAb(G, p)) return false;
  let d = dmg * haerte(G, 'dmg') * (p.von.relikte.sonnenpanzer ? 0.8 : 1) * (p.rAktiv > 0 && held.id === 'bram' ? 0.5 : 1);
  d = Math.max(1, d - stats.armor);
  p.hp -= d;
  p.schutz = 0.55;
  G.erlitten += d;
  const l = Math.hypot(p.x - x, p.y - y) || 1;
  p.vx += ((p.x - x) / l) * 5; p.vy += ((p.y - y) / l) * 5;
  wucht(G, 0.05, 0.35);
  emit(G, 'autsch', { x: p.x, y: p.y, d, nr: p.von.nr });
  als(G, p.von, () => stichtZurueck(G, p));
  if (p.hp <= 0 && !stehtAuf(G, p)) {
    Object.assign(p, { hp: 0, rAktiv: 0, roll: 0, sprung: null, hoch: 0, angriff: null, unten: true, rettung: 0 }); p.von.kraft = null; p.stuerze++;
    G.zeitlupe = 0.25;
    emit(G, 'gefallen', { x: p.x, y: p.y, nr: p.von.nr });
    if (G.spieler.every((s) => s.p.hp <= 0)) verliere(G);
  }
  return true;
}

/** Schaden am Sonnenkristall (Sonnenwacht). */
export function verletzeStein(G, dmg) {
  const S = G.stein;
  if (!S || S.hp <= 0 || G.ergebnis || G.bossTot) return;
  S.hp -= dmg * haerte(G, 'dmg'); S.blitz = 1;
  if (S.hp <= 0) { S.hp = 0; G.ergebnis = 'gefallen'; G.zeitlupe = 0.4; emit(G, 'beben', { x: S.x, y: S.y, r: 9, farbe: '#ffd45a', gross: true }); }
}

/** Schaden am Sonnenkeim eines Auftrags: Etwa 60 gewöhnliche Treffer hält er aus, in jedem Level. */
export function verletzeKeim(G, dmg) { const A = G.auftrag; if (!A?.keim || !A.an) return; A.hp -= Math.min(6, dmg * 0.2); A.blitz = 1; }

/** Alle Figuren (und den Kristall) treffen, für die `drin(x, y, r)` gilt. */
export function trefferRunde(G, drin, dmg, x, y, stein = true) {
  for (const { p } of G.spieler) if (drin(p.x, p.y, p.r)) verletze(G, dmg, x, y, p);
  if (stein && G.stein && drin(G.stein.x, G.stein.y, G.stein.r)) verletzeStein(G, dmg);
}

export function heile(G, n) {
  const p = G.p, vorher = p.hp;
  p.hp = Math.min(G.stats.hp, p.hp + n * G.pakt.heilung);
  if (p.hp - vorher >= 3) emit(G, 'heilung', { x: p.x, y: p.y, d: p.hp - vorher });
}

// ------------------------------------------------------------------ Geschosse des Helden
/** o: { modell, x, y, a, v, dmg, r, dauer, durch, sucht, farbe, s, src, kick, spin, beiTreffer, beiEnde, kehrt, brennt } */
export function schuss(G, o) {
  if (G.schuesse.length > 500) return null;
  const s = { h: 0.9, r: 0.35, dauer: 1.2, durch: 0, s: 1, kick: 2, t: 0, farbe: '#ffffff', modell: 'splitter', von: G.ich, ...o };
  s.vx = Math.cos(s.a) * s.v; s.vy = Math.sin(s.a) * s.v;
  s.getroffen = new Set();
  G.schuesse.push(s);
  return s;
}

export function bewegeSchuesse(G, dt) {
  for (const s of G.schuesse) als(G, s.von, () => {
    s.t += dt;
    if (s.sucht) {
      if (!s.ziel || s.ziel.dead) s.ziel = G.gitter.nearest(s.x, s.y, 9, s.getroffen);
      if (s.ziel) {
        const w = Math.atan2(s.ziel.y - s.y, s.ziel.x - s.x), cur = Math.atan2(s.vy, s.vx);
        let d = (w - cur) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
        const n = cur + clamp(d, -s.sucht * dt, s.sucht * dt);
        s.vx = Math.cos(n) * s.v; s.vy = Math.sin(n) * s.v;
      }
    }
    if (s.kehrt) { // Mondsichel: abbremsen, dann zum Helden zurück
      if (s.t < s.kehrt) { const f = 1 - s.t / s.kehrt; s.vx = Math.cos(s.a) * s.v * f * 1.6; s.vy = Math.sin(s.a) * s.v * f * 1.6; }
      else {
        if (!s.zurueck) { s.zurueck = true; s.getroffen.clear(); s.dmg *= s.doppelt ? 2 : 1; }
        const dx = G.p.x - s.x, dy = G.p.y - s.y, l = Math.hypot(dx, dy) || 1, v = s.v * Math.min(1.8, (s.t - s.kehrt) * 3.2);
        s.vx = (dx / l) * v; s.vy = (dy / l) * v;
        if (l < 0.9) s.tot = true;
      }
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.t >= s.dauer) { s.tot = true; }
    if (!s.tot) {
      G.gitter.query(s.x, s.y, s.r, (e) => {
        if (s.tot || s.getroffen.has(e)) return;
        s.getroffen.add(e);
        treffer(G, e, s.dmg, { kick: s.kick, kx: s.vx, ky: s.vy, farbe: s.farbe, src: s.src, brennt: s.brennt, langsam: s.langsam });
        s.beiTreffer?.(G, s, e);
        if (s.durch-- <= 0) s.tot = true;
      });
    }
    if (s.tot) s.beiEnde?.(G, s);
  });
  G.schuesse = G.schuesse.filter((s) => !s.tot);
}

// ------------------------------------------------------------------ Geschosse der Gegner
export function feindschuss(G, x, y, a, v, dmg, farbe, extra = {}) {
  if (G.feindschuesse.length > 420) return;
  G.feindschuesse.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg, farbe, r: 0.26, dauer: 7, t: 0, dreh: 0, ...extra });
}

export function bewegeFeindschuesse(G, dt) {
  for (const s of G.feindschuesse) {
    s.t += dt;
    if (s.dreh) { const c = Math.cos(s.dreh * dt), si = Math.sin(s.dreh * dt), vx = s.vx; s.vx = vx * c - s.vy * si; s.vy = vx * si + s.vy * c; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.t > s.dauer) { s.tot = true; continue; }
    if (G.stein && Math.hypot(s.x - G.stein.x, s.y - G.stein.y) < s.r + G.stein.r * 0.8) { verletzeStein(G, s.dmg); s.tot = true; emit(G, 'platzer', { x: s.x, y: s.y, farbe: s.farbe }); continue; }
    for (const { p } of G.spieler) {
      if (s.tot || p.hp <= 0 || Math.hypot(s.x - p.x, s.y - p.y) >= s.r + p.r * 0.75) continue;
      if (p.roll > 0) { if (!s.knapp) { s.knapp = true; p.ult = Math.min(100, p.ult + 0.6); emit(G, 'knapp', { x: s.x, y: s.y }); } }
      else { verletze(G, s.dmg, s.x - s.vx, s.y - s.vy, p); s.tot = true; emit(G, 'platzer', { x: s.x, y: s.y, farbe: s.farbe }); }
    }
  }
  G.feindschuesse = G.feindschuesse.filter((s) => !s.tot);
}

// ------------------------------------------------------------------ Zonen (Schaden über Zeit am Boden)
/** art: 'gift' | 'feuer' | 'sturm' | 'lava' | 'magnet' | 'bluete' | 'pilz' | 'turm'; feind: trifft den Helden statt der Gegner; tick(G, z, dt) für Eigenbewegung */
export function zone(G, z) {
  z.t = 0; z.next = 0; z.von = G.ich;
  if (!z.dauerFest) z.dauer *= z.feind ? 1 : G.stats.dur;
  G.zonen.push(z);
  return z;
}

export function bewegeZonen(G, dt) {
  for (const z of G.zonen) als(G, z.von, () => {
    z.t += dt;
    z.tick?.(G, z, dt);
    if (z.t >= z.next) {
      z.next += z.takt;
      if (!z.dmg) return; // z. B. ein Geschützturm: wirkt nur über tick
      if (z.feind) trefferRunde(G, (x, y) => Math.hypot(x - z.x, y - z.y) < z.r, z.dmg, z.x, z.y, false);
      else flaeche(G, z.x, z.y, z.r, z.dmg, { src: z.src, farbe: z.farbe, still: true, kick: z.kick || 0, langsam: z.langsam, brennt: z.art === 'gift' ? { t: 1, dps: z.dmg * 0.4, gift: true } : null });
    }
  });
  G.zonen = G.zonen.filter((z) => z.t < z.dauer);
}

// ------------------------------------------------------------------ Ankündigungen (gefährliche Flächen)
/** w: { form: 'kreis'|'linie'|'kegel', x, y, r, a, laenge, breite, winkel, dauer, dmg, danach(G, w), folgt(G, w) } */
export function warnung(G, w) {
  w.t = 0; w.farbe ||= '#ff4a5a';
  G.warnungen.push(w);
  return w;
}

export function inWarnung(w, x, y, rand = 0) {
  const dx = x - w.x, dy = y - w.y;
  if (w.form === 'kreis') { const d = Math.hypot(dx, dy); return d < w.r + rand && d >= (w.innen || 0); }
  const c = Math.cos(w.a), s = Math.sin(w.a), l = dx * c + dy * s, q = -dx * s + dy * c;
  if (w.form === 'linie') return l > -rand && l < w.laenge + rand && Math.abs(q) < w.breite / 2 + rand;
  return Math.hypot(dx, dy) < w.r + rand && Math.abs(Math.atan2(q, l)) < w.winkel / 2;
}

export function bewegeWarnungen(G, dt) {
  for (const w of G.warnungen) {
    w.t += dt;
    w.folgt?.(G, w);
    if (w.quelle && w.quelle.dead) { w.weg = true; continue; }
    if (w.t >= w.dauer) {
      w.weg = true;
      if (w.dmg) trefferRunde(G, (x, y, r) => inWarnung(w, x, y, r * 0.4), w.dmg, w.x, w.y, !!w.quelle && !w.quelle.boss);
      w.danach?.(G, w);
    }
  }
  G.warnungen = G.warnungen.filter((w) => !w.weg);
}

// ------------------------------------------------------------------ Zustände der Gegner
export function zustaende(G, e, dt) {
  e.blitz = Math.max(0, e.blitz - dt * 7);
  if (e.langsam > 0) e.langsam -= dt;
  if (e.frost > 0) e.frost -= dt;
  if (e.brennt > 0) {
    e.brennt -= dt; e.brennTakt -= dt;
    if (e.brennTakt <= 0) { e.brennTakt = 0.45; als(G, e.brennVon || G.ich, () => treffer(G, e, (e.brennDps * 0.45) / G.stats.dmg, { still: true, farbe: e.gift ? '#c8ff5a' : '#ffa04a', src: e.gift ? 'gift' : 'brand' })); }
    if (e.brennt <= 0) { e.brennDps = 0; e.gift = false; }
  }
}

export const xpWert = (typ) => GEGNER[typ]?.xp ?? 0;
