// Das Abbild des Spiels als Bytes: Was der Gastgeber zwanzigmal je Sekunde verschickt und der Gast zurückliest.
//
// Jedes Paket ist für sich verständlich und passt in ein einziges Datenpaket des Netzes. Geht eines verloren, fehlt nur
// dieser Ausschnitt für einen Takt. Listen (Gegner, Geschosse …) sind nach Kennung sortiert und werden aufgeteilt; jedes
// Stück nennt den Bereich, den es abdeckt. So weiß der Gast bei jedem Stück, wer darin nicht mehr vorkommt.

import { GEGNER, BOSSE } from '../daten/gegner.js';
import { AUFTRAEGE } from '../daten/auftraege.js';
import { HELDEN } from '../daten/helden.js';
import { ALPHAS } from '../daten/alphas.js';
import { KRAEFTE } from '../daten/kraefte.js';
import { BEGLEITER, TIER_MAX, reife } from '../daten/begleiter.js';
import { LOHN, PHASEN, PRUEFUNGEN } from '../daten/titanen.js';
import { Schreiber, Leser } from './puffer.js';

export const TAKT = 0.05, SICHT = 30, PAKET = 1100;
export const ART = { welt: 1, gegner: 2, schuesse: 3, feindschuesse: 4, zonen: 5, warnungen: 6, minen: 7, ereignisse: 8, punkte: 9, beute: 10, eingabe: 20 };
const ALLES = 0xffffffff;

const TYPEN = [...Object.keys(GEGNER), ...Object.keys(BOSSE)], AUFTRAG_IDS = Object.keys(AUFTRAEGE), HELD_IDS = HELDEN.map((h) => h.id);
const CLIPS = ['move', 'attack', 'cast', 'slam', 'roar', 'death'], MODELLE = ['splitter', 'kugel', 'sichel', 'feder', 'wurfhammer', 'zahnrad', 'wurfaxt', 'stachelkugel'];
const ZONEN = ['gift', 'feuer', 'sturm', 'lava', 'magnet', 'bluete', 'pilz', 'turm'], FORMEN = ['kreis', 'linie', 'kegel'], ERGEBNISSE = [null, 'gefallen', 'welt', 'sieg'];
const SPRUENGE = ['wurf', 'wirbel'], BEUTE = ['xp', 'herz', 'magnet', 'muenze', 'truhe', 'stern', 'erz'], ANSAGEN = ['gefahr', 'altar', 'welle'];
const flaggen = (...f) => f.reduce((s, w, i) => s | (w ? 1 << i : 0), 0), hat = (b, i) => (b & (1 << i)) !== 0;
const nummer = (liste, w) => { const i = liste.indexOf(w); if (i < 0) throw new Error(`Abbild: „${w}“ fehlt in der Liste`); return i; };
/** Werte von 0 bis max in einem oder zwei Bytes. */
const teil = (w, max) => (w / max) * 255, ganz = (b, max) => (b / 255) * max;

// ------------------------------------------------------------------ Listen
/** Je Liste: schreibe(s, e) und lies(l) für einen Eintrag. Die Kennung schreibt der Rahmen. */
const LISTEN = {
  gegner: {
    schreibe(s, e) { s.u8(nummer(TYPEN, e.typ)).u8(flaggen(e.elite, e.frost > 0, e.brennt > 0, e.gift, 0, 0, 0, e.schirm > 0) | (e.alpha || 0) << 4).ort(e.x).ort(e.y).u8(teil(((e.face % 6.2832) + 6.2832) % 6.2832, 6.2832)).u8(nummer(CLIPS, e.clip) | Math.round(Math.min(1, e.blitz) * 15) << 3 | (e.langsam > 0 ? 128 : 0)).u8(e.s * 100); if (e.elite) s.u8(teil(Math.max(0, Math.min(1, e.hp / e.maxHp)), 1)); },
    lies(l) {
      const typ = l.aus(TYPEN), k = l.u8();
      const o = { typ, elite: hat(k, 0), frost: hat(k, 1) ? 1 : 0, brennt: hat(k, 2) ? 1 : 0, gift: hat(k, 3), alpha: (k >> 4) & 7, schirm: hat(k, 7) ? 1 : 0, x: l.ort(), y: l.ort(), face: ganz(l.u8(), 6.2832) }, c = l.u8();
      if (o.alpha >= ALPHAS.length) throw new RangeError('Alphawesen');
      o.clip = CLIPS[c & 7]; if (!o.clip) throw new RangeError('Bewegung');
      o.blitz = ((c >> 3) & 15) / 15; o.langsam = c & 128 ? 1 : 0; o.s = l.u8() / 100; if (o.elite) o.leben = ganz(l.u8(), 1);
      return o;
    },
  },
  schuesse: {
    schreibe(s, e) { s.u8(nummer(MODELLE, e.modell)).ort(e.x).ort(e.y).u8(e.h * 60).u8(e.s * 60).i8(e.vx * 3).i8(e.vy * 3).i8(e.spin || 0).farbe(e.farbe); },
    lies: (l) => ({ modell: l.aus(MODELLE), x: l.ort(), y: l.ort(), h: l.u8() / 60, s: l.u8() / 60, vx: l.i8() / 3, vy: l.i8() / 3, spin: l.i8(), farbe: l.farbe() }),
  },
  feindschuesse: {
    schreibe(s, e) { s.ort(e.x).ort(e.y).i16(e.vx * 1000).i16(e.vy * 1000).u8(e.r * 200).farbe(e.farbe); },
    lies: (l) => ({ x: l.ort(), y: l.ort(), vx: l.i16() / 1000, vy: l.i16() / 1000, r: l.u8() / 200, farbe: l.farbe() }),
  },
  zonen: {
    schreibe(s, z) { s.u8(nummer(ZONEN, z.art) | (z.feind ? 128 : 0)).ort(z.x).ort(z.y).u8(z.r * 12).u16(z.t * 1000).u16(z.dauer * 1000).winkel(z.a || 0); },
    lies(l) { const k = l.u8(), art = ZONEN[k & 127]; if (!art) throw new RangeError('Zone'); return { art, feind: hat(k, 7), x: l.ort(), y: l.ort(), r: l.u8() / 12, t: l.u16() / 1000, dauer: l.u16() / 1000 + 0.001, a: l.winkel() }; },
  },
  warnungen: {
    schreibe(s, w) { s.u8(nummer(FORMEN, w.form) | (w.sanft ? 128 : 0)).ort(w.x).ort(w.y).winkel(w.a || 0).u16((w.form === 'linie' ? w.laenge : w.r) * 100).u16((w.form === 'linie' ? w.breite : w.winkel || 0) * 100).u16(w.t * 1000).u16(w.dauer * 1000).farbe(w.farbe); },
    lies(l) {
      const k = l.u8(), form = FORMEN[k & 127]; if (!form) throw new RangeError('Form');
      const o = { form, sanft: hat(k, 7), x: l.ort(), y: l.ort(), a: l.winkel() }, a = l.u16() / 100, b = l.u16() / 100;
      Object.assign(o, form === 'linie' ? { laenge: a, breite: b } : { r: a, winkel: b });
      o.t = l.u16() / 1000; o.dauer = l.u16() / 1000 + 0.001; o.farbe = l.farbe(); return o;
    },
  },
  minen: { schreibe(s, m) { s.ort(m.x).ort(m.y).u8(Math.min(1, m.t) * 200); }, lies: (l) => ({ x: l.ort(), y: l.ort(), t: l.u8() / 200 }) },
};
export const LISTENNAMEN = Object.keys(LISTEN);
/** Mehr schickt der Gastgeber je Liste nicht: Das Nächstliegende reicht für ein volles Bild. */
const HOECHSTENS = { gegner: 400, schuesse: 150, feindschuesse: 260, zonen: 60, warnungen: 60, minen: 40 };

function kopf(s, art, lauf) { return s.u8(art).u8(lauf.nr).u8(lauf.abschnitt).u32(lauf.zeit * 1000); }

/** Alle Listen, so weit sie `p` sehen kann, in handlichen Paketen. */
export function schreibeListen(G, lauf, p, aus = []) {
  const s = new Schreiber(PAKET + 64);
  for (const name of LISTENNAMEN) {
    const { schreibe } = LISTEN[name]; let l = G[name].filter((e) => !e.dead && Math.abs(e.x - p.x) < SICHT + (e.r || 0) && Math.abs(e.y - p.y) < SICHT + (e.r || 0));
    if (l.length > HOECHSTENS[name]) { const weit = (e) => (e.x - p.x) ** 2 + (e.y - p.y) ** 2; l = l.sort((a, b) => weit(a) - weit(b)).slice(0, HOECHSTENS[name]).sort((a, b) => a.nid - b.nid); }
    let von = 0, i = 0;
    do {
      kopf(s, ART[name], lauf).u32(von); const bisPlatz = s.platz(4); let letzte = von;
      while (i < l.length && s.n < PAKET - 24 && l[i].nid - von < 65536) { s.u16(l[i].nid - von); schreibe(s, l[i]); letzte = l[i++].nid; }
      const bis = i < l.length ? Math.max(letzte + 1, Math.min(l[i].nid, von + 65536)) : ALLES;
      s.v.setUint32(bisPlatz, bis); aus.push(s.fertig()); von = bis;
    } while (i < l.length);
  }
  return aus;
}

/** Kennungen in der Reihenfolge des Entstehens; die Listen bleiben dadurch sortiert. */
export function nummeriere(G, zaehler) { for (const name of [...LISTENNAMEN, 'beute']) for (const e of G[name]) e.nid ??= ++zaehler.n; }

// ------------------------------------------------------------------ Welt und Figuren
const zeitKurz = (s, w) => s.u16(Math.max(0, w) * 1000), liesKurz = (l) => l.u16() / 1000;

function schreibeFigur(s, { p, klingen, lichter, strahlen, bluete, weg, gerettet, relikte, schildIn, kraft, begleiter: b }) {
  const an = p.angriff, sp = p.sprung;
  s.u8(flaggen(p.unten, weg, p.imFluss, an, sp, p.roll > 0, p.rAktiv > 0, bluete)).ort(p.x).ort(p.y).i16(p.mx * 1000).i16(p.my * 1000).winkel(p.face).f32(p.hp).u16(p.stufe).u8(p.ult * 2.5).u8(p.rettung * 255).u8(Math.min(5, p.schutz) * 50);
  zeitKurz(s, p.qCd); zeitKurz(s, p.qMax || 0); zeitKurz(s, p.qFrei); s.u8(p.rollen); zeitKurz(s, p.rollLaden); s.u16(gerettet).u8(flaggen(relikte.lichtschild && schildIn <= 0)).u8(kraft ? kraft.art : 0); if (kraft) zeitKurz(s, kraft.t);
  s.u8(b ? b.art | b.stufe << 3 | (b.an > 0 ? 32 : 0) : 0); if (b) s.ort(b.x).ort(b.y).winkel(b.face).u8(teil(Math.min(1, reife(b)), 1));
  if (an) { s.winkel(an.a).u8(an.n); zeitKurz(s, an.t); zeitKurz(s, an.dauer); }
  if (sp) { s.u8(nummer(SPRUENGE, sp.art)).u8((sp.hoch || 0) * 50); zeitKurz(s, sp.t); zeitKurz(s, sp.dauer); }
  if (p.roll > 0) { zeitKurz(s, p.roll); s.winkel(p.rollA); }
  if (p.rAktiv > 0) { zeitKurz(s, p.rAktiv); zeitKurz(s, p.rMax); }
  if (bluete) { s.ort(bluete.x).ort(bluete.y); zeitKurz(s, bluete.t); zeitKurz(s, bluete.dauer); }
  s.u8(klingen.length); for (const k of klingen.slice(0, 255)) s.i8((k.x - p.x) * 8).i8((k.y - p.y) * 8).winkel(k.a);
  s.u8(lichter.length); for (const k of lichter.slice(0, 255)) s.ort(k.x).ort(k.y).winkel(k.a);
  s.u8(strahlen.length); for (const k of strahlen.slice(0, 255)) s.winkel(k.a).u16(k.len * 100).u8(k.breite * 50).farbe(k.farbe);
}
function liesBegleiter(l) {
  const k = l.u8(); if (!k) return null;
  const art = k & 7, stufe = (k >> 3) & 3; if (!BEGLEITER[art] || !stufe || stufe > TIER_MAX) throw new RangeError('Begleiter');
  return { art, stufe, an: hat(k, 5) ? 1 : 0, x: l.ort(), y: l.ort(), face: l.winkel(), reif: ganz(l.u8(), 1) };
}
function liesFigur(l) {
  const f = l.u8(), o = { unten: hat(f, 0), weg: hat(f, 1), imFluss: hat(f, 2), x: l.ort(), y: l.ort(), mx: l.i16() / 1000, my: l.i16() / 1000, face: l.winkel(), hp: l.f32(0, 1e7), stufe: l.u16(), ult: l.u8() / 2.5, rettung: l.u8() / 255, schutz: l.u8() / 50 };
  Object.assign(o, { qCd: liesKurz(l), qMax: liesKurz(l), qFrei: liesKurz(l), rollen: l.u8(), rollLaden: liesKurz(l), gerettet: l.u16(), schildIn: hat(l.u8(), 0) ? 0 : 1 });
  const kraft = l.u8(); if (kraft >= KRAEFTE.length) throw new RangeError('Kraft'); o.kraft = kraft ? { art: kraft, t: liesKurz(l) } : null; o.begleiter = liesBegleiter(l);
  o.angriff = hat(f, 3) ? { a: l.winkel(), n: l.u8() % 3, t: liesKurz(l), dauer: liesKurz(l) + 0.001 } : null;
  o.sprung = hat(f, 4) ? { art: l.aus(SPRUENGE), hoch: l.u8() / 50, t: liesKurz(l), dauer: liesKurz(l) + 0.001 } : null;
  if (hat(f, 5)) { o.roll = liesKurz(l); o.rollA = l.winkel(); } else o.roll = 0;
  if (hat(f, 6)) { o.rAktiv = liesKurz(l); o.rMax = liesKurz(l) + 0.001; } else o.rAktiv = 0;
  o.bluete = hat(f, 7) ? { x: l.ort(), y: l.ort(), t: liesKurz(l), dauer: liesKurz(l) + 0.001 } : null;
  const reihe = (lies) => Array.from({ length: l.u8() }, lies);
  o.klingen = reihe(() => ({ dx: l.i8() / 8, dy: l.i8() / 8, a: l.winkel() })); o.lichter = reihe(() => ({ x: l.ort(), y: l.ort(), a: l.winkel() })); o.strahlen = reihe(() => ({ a: l.winkel(), len: l.u16() / 100, breite: l.u8() / 50, farbe: l.farbe() }));
  return o;
}

/** ack: letzte verarbeitete Eingabe des Empfängers { nr, seit } (seit = Sekunden, die sie schon wirkt). */
export function schreibeWelt(G, lauf, ack) {
  const s = new Schreiber(1024), b = G.boss, A = G.altar, q = G.portal;
  kopf(s, ART.welt, lauf).u32(ack.nr).u16(Math.min(2, ack.seit) * 1000);
  s.u8(flaggen(b, A, q, G.stein, G.bossTot, G.siegIn > 0, b?.wut, G.auftrag)).u8(flaggen(G.riss, G.zugabe, G.jagd, b?.tief)).u8(ERGEBNISSE.indexOf(G.ergebnis)).f32(G.stageZeit).f32(G.xp).u32(G.kills).u32(G.staub).u16(G.erz).u16(G.welle).u16(G.rausch.n).u16(G.rausch.best);
  if (b) { s.u8(nummer(TYPEN, b.typ)).u32(b.nid ?? 0).f32(b.hp).f32(b.maxHp); zeitKurz(s, b.clipT % 60); }
  if (A) { s.ort(A.x).ort(A.y).u16(A.r * 100); zeitKurz(s, A.laden); }
  if (q) s.ort(q.x).ort(q.y);
  if (G.auftrag) { const w = G.auftrag; s.u8(nummer(AUFTRAG_IDS, w.art)).u8(flaggen(w.an, w.keim)).ort(w.x).ort(w.y).ort(w.zx).ort(w.zy).u8(teil(Math.min(1, Math.max(0, w.stand)), 1)).u8(teil(w.keim ? Math.max(0, w.hp / w.maxHp) : 0, 1)).u8(teil(Math.max(0, w.blitz || 0), 1)); zeitKurz(s, w.rest); }
  if (G.stein) s.f32(G.stein.hp).u8(teil(Math.max(0, G.stein.blitz), 1));
  if (G.riss) s.ort(G.riss.x).ort(G.riss.y).u8(teil(G.riss.laden, 1));
  if (G.zugabe) s.f32(G.zugabe.t);
  if (G.jagd) schreibeJagd(s, G.jagd);
  const adern = G.adern.slice(0, 8); s.u8(adern.length); for (const e of adern) s.ort(e.x).ort(e.y);
  s.u8(G.spieler.length); for (const sp of G.spieler) schreibeFigur(s, sp);
  return s.fertig();
}
function schreibeJagd(s, J) {
  s.u8(nummer(PHASEN, J.phase)).u8(J.titan ? nummer(TYPEN, J.titan) : 255).u8(J.lohn).u8(J.punkte);
  s.u8(J.steine.length); for (const q of J.steine) s.ort(q.x).ort(q.y).u8(nummer(TYPEN, q.typ)).u8(q.lohn).u8(teil(Math.min(1, q.laden), 1));
  s.u8(J.proben.length); for (const q of J.proben) s.ort(q.x).ort(q.y).u8(q.art).u8(teil(Math.min(1, q.laden), 1));
}
function liesJagd(l) {
  const fuerst = (i) => { const t = TYPEN[i]; if (!BOSSE[t]) throw new RangeError('Titan'); return t; }, lohn = (i) => { if (!LOHN[i]) throw new RangeError('Lohn'); return i; }, menge = () => { const n = l.u8(); if (n > 4) throw new RangeError('Steine'); return { length: n }; };
  const phase = l.aus(PHASEN), t = l.u8(), J = { phase, titan: t === 255 ? null : fuerst(t), lohn: lohn(l.u8()), punkte: l.u8() };
  J.steine = Array.from(menge(), () => ({ x: l.ort(), y: l.ort(), typ: fuerst(l.u8()), lohn: lohn(l.u8()), laden: ganz(l.u8(), 1) }));
  J.proben = Array.from(menge(), () => { const q = { x: l.ort(), y: l.ort(), art: l.u8(), laden: ganz(l.u8(), 1) }; if (!PRUEFUNGEN[q.art]) throw new RangeError('Prüfung'); return q; });
  return J;
}
function liesAuftrag(l) {
  const o = { art: l.aus(AUFTRAG_IDS) }, f = l.u8();
  return Object.assign(o, { an: hat(f, 0), keim: hat(f, 1), x: l.ort(), y: l.ort(), zx: l.ort(), zy: l.ort(), stand: ganz(l.u8(), 1), hp: ganz(l.u8(), 1), maxHp: 1, blitz: ganz(l.u8(), 1), rest: liesKurz(l) });
}
function liesWelt(l) {
  const o = { ack: l.u32(), seit: l.u16() / 1000 }, f = l.u8(), f2 = l.u8(), e = l.u8(); if (e >= ERGEBNISSE.length) throw new RangeError('Ergebnis');
  Object.assign(o, { bossTot: hat(f, 4), siegIn: hat(f, 5) ? 1 : 0, ergebnis: ERGEBNISSE[e], stageZeit: l.f32(0, 1e6), xp: l.f32(0, 1e9), kills: l.u32(), staub: l.u32(), erz: l.u16(), welle: l.u16(), rausch: l.u16(), rauschBest: l.u16() });
  o.boss = hat(f, 0) ? { typ: l.aus(TYPEN), nid: l.u32(), hp: l.f32(-1e9, 1e9), maxHp: l.f32(1, 1e9), clipT: liesKurz(l), wut: hat(f, 6), tief: hat(f2, 3) } : null;
  if (o.boss && !BOSSE[o.boss.typ]) throw new RangeError('Fürst');
  o.altar = hat(f, 1) ? { x: l.ort(), y: l.ort(), r: l.u16() / 100, laden: liesKurz(l) } : null;
  o.portal = hat(f, 2) ? { x: l.ort(), y: l.ort(), t: 0 } : null;
  o.auftrag = hat(f, 7) ? liesAuftrag(l) : null;
  o.stein = hat(f, 3) ? { hp: l.f32(0, 1e6), blitz: ganz(l.u8(), 1) } : null;
  o.riss = hat(f2, 0) ? { x: l.ort(), y: l.ort(), laden: ganz(l.u8(), 1) } : null; o.zugabe = hat(f2, 1) ? { t: l.f32(0, 1e6) } : null; o.jagd = hat(f2, 2) ? liesJagd(l) : null;
  const adern = l.u8(); if (adern > 8) throw new RangeError('Erzadern'); o.adern = Array.from({ length: adern }, () => ({ x: l.ort(), y: l.ort() }));
  const n = l.u8(); if (n > 4) throw new RangeError('Spieler');
  o.figuren = Array.from({ length: n }, () => liesFigur(l));
  return o;
}

const GROB = 0.8; // ein Byte je Richtung reicht damit bis ±158 m
/** Ferne Gegner als grobe Punkte für die Karte. */
export function schreibePunkte(G, lauf, p) {
  const s = new Schreiber(700); kopf(s, ART.punkte, lauf);
  for (const e of G.gegner) if (Math.abs(e.x - p.x) >= SICHT || Math.abs(e.y - p.y) >= SICHT) s.i8(e.x * GROB).i8(e.y * GROB);
  return s.fertig();
}

// ------------------------------------------------------------------ Ereignisse
const F = {
  ort: [(s, w) => s.ort(w), (l) => l.ort()], winkel: [(s, w) => s.winkel(w), (l) => l.winkel()], laenge: [(s, w) => s.u16((w || 0) * 100), (l) => l.u16() / 100],
  tempo: [(s, w) => s.i8((w || 0) * 4), (l) => l.i8() / 4], richtung: [(s, w) => s.i8(w), (l) => (l.i8() < 0 ? -1 : 1)], zahl: [(s, w) => s.f32(w || 0), (l) => l.f32()], ganz: [(s, w) => s.u16(w), (l) => l.u16()],
  ja: [(s, w) => s.u8(w ? 1 : 0), (l) => l.u8() === 1], farbe: [(s, w) => s.farbe(w), (l) => l.farbe()], text: [(s, w) => s.text(w ?? '', 90), (l) => l.text(90)],
  typ: aus(TYPEN), clip: aus(CLIPS), held: aus(HELD_IDS), taste: aus(['q', 'r']), ansage: aus(ANSAGEN),
};
function aus(liste) { return [(s, w) => s.u8(nummer(liste, w)), (l) => l.aus(liste)]; }
const O = { x: 'ort', y: 'ort' }, L = { x0: 'ort', y0: 'ort', x1: 'ort', y1: 'ort' };
/** Felder jedes Ereignisses, das ein Gast sehen oder hören kann. Was hier fehlt, darf auch der Gastgeber nicht auslösen (Test). */
const EREIGNISSE = {
  treffer: { ...O, h: 'laenge', r: 'laenge', d: 'zahl', crit: 'ja', still: 'ja', farbe: 'farbe' }, tod: { ...O, typ: 'typ', vx: 'tempo', vy: 'tempo', r: 'laenge', s: 'laenge', face: 'winkel', farbe: 'farbe', elite: 'ja', boss: 'ja', frost: 'ja', zeit: 'zahl', clip: 'clip' },
  hieb: { ...O, a: 'winkel', r: 'laenge', richtung: 'richtung', breit: 'laenge', farbe: 'farbe' }, beben: { ...O, r: 'laenge', farbe: 'farbe', gross: 'ja' }, platzer: { ...O, r: 'laenge', farbe: 'farbe' }, muendung: { ...O, farbe: 'farbe' },
  blitz: { ...L, farbe: 'farbe', dick: 'ja' }, einschlag: { ...O, farbe: 'farbe' }, schnitt: { ...L, farbe: 'farbe' }, spur: { ...O, farbe: 'farbe' }, strahl: { ...O, a: 'winkel', len: 'laenge', breite: 'laenge', farbe: 'farbe' }, frost: { ...O, r: 'laenge' },
  dorn: { ...O, s: 'laenge' }, wurzeln: { ...O, r: 'laenge' }, meteor: { ...O, r: 'laenge', dauer: 'laenge', feind: 'ja' }, rolle: { ...O, a: 'winkel' }, knapp: O, autsch: { ...O, d: 'zahl' }, heilung: { ...O, d: 'zahl' }, gerettet: O, stufe: { ...O, stufe: 'ganz' },
  wirkt: { ...O, art: 'taste', held: 'held' }, boss: { ...O, name: 'text', titel: 'text' }, wut: { ...O, farbe: 'farbe' }, bossTot: { ...O, farbe: 'farbe', name: 'text', tor: 'ja' }, altar: O, truhe: O, sog: O, gefallen: O, stern: { ...O, dauer: 'laenge', farbe: 'farbe' }, kraft: { ...O, art: 'ganz', farbe: 'farbe' }, waechst: { ...O, art: 'ganz', stufe: 'ganz', farbe: 'farbe' }, licht: L, erfuellt: {},
  ansage: { text: 'text', art: 'ansage' }, rausch: { n: 'ganz' }, xp: { wert: 'zahl' }, muenze: {}, ultEnde: {}, gift: {}, erz: O, dampf: { ...O, a: 'winkel', r: 'laenge', breit: 'laenge', farbe: 'farbe' }, schnauben: O, spuckt: O, ring: O, zuender: O,
};
const NAMEN = Object.keys(EREIGNISSE);
/** Kommt sicher an, auch wenn die Leitung Pakete verliert. */
const WICHTIG = new Set(['boss', 'wut', 'bossTot', 'ansage', 'rausch', 'stufe', 'gefallen', 'gerettet', 'altar', 'truhe', 'autsch', 'heilung', 'wirkt', 'meteor', 'stern', 'kraft', 'waechst', 'erfuellt']);
const PERSOENLICH = new Set(['xp', 'muenze', 'erz', 'ultEnde', 'knapp', 'gift']), UEBERALL = new Set(['boss', 'bossTot', 'wut', 'altar', 'gefallen', 'ansage', 'rausch', 'stern', 'erfuellt']);
const HOER = 26, TREFFER_JE_TAKT = 45;

/** Bekommt Spieler s dieses Ereignis zu sehen und zu hören? Gilt auch für den Bildschirm des Gastgebers. */
export function betrifft(e, s) {
  if (e.t === 'welt' || UEBERALL.has(e.t)) return true;
  if (PERSOENLICH.has(e.t)) return e.nr === s.nr;
  const x = e.x ?? e.x1, y = e.y ?? e.y1;
  return x === undefined || Math.hypot(x - s.p.x, y - s.p.y) < HOER + (e.r || 0);
}

/** ereignisse: [{ e, zeit }]. Liefert { fest, flink }: je eine Liste von Paketen. */
export function schreibeEreignisse(ereignisse, lauf, s) {
  const aus = { fest: [], flink: [] }, offen = {}; let treffer = 0;
  const mein = ereignisse.filter(({ e }) => e.t !== 'welt' && betrifft(e, s)), viel = mein.reduce((n, { e }) => n + (e.t === 'treffer'), 0) - TREFFER_JE_TAKT;
  for (const { e, zeit } of mein) {
    if (e.t === 'treffer' && viel > 0 && e.nr !== s.nr && !e.crit && ++treffer <= viel) continue; // im größten Getümmel zuerst die Treffer der anderen weglassen
    const k = WICHTIG.has(e.t) ? 'fest' : 'flink'; let w = offen[k];
    if (w && w.n > PAKET - 120) { aus[k].push(w.fertig()); w = null; }
    if (!w) w = offen[k] = kopf(new Schreiber(PAKET + 400), ART.ereignisse, lauf);
    w.u8(nummer(NAMEN, e.t)).u8((lauf.zeit - zeit) * 1000).u8(e.nr);
    const felder = EREIGNISSE[e.t]; for (const f in felder) F[felder[f]][0](w, e[f]);
  }
  for (const k in offen) if (offen[k]) aus[k].push(offen[k].fertig());
  return aus;
}
function liesEreignisse(l, zeit) {
  const liste = [];
  while (l.rest) {
    const t = l.aus(NAMEN), wann = zeit - l.u8() / 1000, e = { t, nr: l.u8() & 3 }, felder = EREIGNISSE[t];
    for (const f in felder) e[f] = F[felder[f]][1](l);
    if (t === 'waechst' && (!BEGLEITER[e.art] || !e.stufe || e.stufe > TIER_MAX)) throw new RangeError('Begleiter');
    liste.push({ zeit: wann, e });
  }
  return liste;
}

// ------------------------------------------------------------------ Beute: nur Änderungen, dafür zuverlässig
/** Merkt sich, was die Gäste schon wissen. */
export class Beutebuch {
  constructor() { this.bekannt = new Map(); }
  /** Pakete mit allem, was sich seit dem letzten Aufruf geändert hat. */
  schreibe(beute, lauf) {
    const da = new Set(), aus = []; let s = null;
    const platz = () => { if (s && s.n > 8000) { aus.push(s.fertig()); s = null; } return (s ||= kopf(new Schreiber(1024), ART.beute, lauf)); };
    for (const b of beute) {
      da.add(b.nid); const k = this.bekannt.get(b.nid);
      if (!k) platz().u8(0).u32(b.nid).u8(nummer(BEUTE, b.art)).u8(b.wert || 0).ort(b.x).ort(b.y).i16(b.vx * 1000).i16(b.vy * 1000);
      if (b.zieht && k !== 2) platz().u8(1).u32(b.nid);
      this.bekannt.set(b.nid, b.zieht ? 2 : 1);
    }
    for (const nid of this.bekannt.keys()) if (!da.has(nid)) { platz().u8(2).u32(nid); this.bekannt.delete(nid); }
    if (s) aus.push(s.fertig());
    return aus;
  }
}
function liesBeute(l) {
  const liste = [];
  while (l.rest) {
    const was = l.u8(), nid = l.u32(); if (was > 2) throw new RangeError('Beute');
    const b = !was && { nid, art: l.aus(BEUTE), wert: l.u8(), x: l.ort(), y: l.ort(), vx: l.i16() / 1000, vy: l.i16() / 1000, t: 0 };
    if (b && b.art === 'stern' && !KRAEFTE[b.wert]) throw new RangeError('Kraft');
    liste.push(was ? { was, nid } : { was, nid, b });
  }
  return liste;
}

// ------------------------------------------------------------------ Eingaben des Gastes
/**
 * e: { nr, x, y, zielt, zielX, zielY, rolle, q, r, druck: { x, y, zielX, zielY } }. rolle/q/r zählen Tastendrücke, damit
 * ein verlorenes Paket keinen verschluckt; druck ist die Eingabe beim letzten davon, damit beide Seiten gleich springen.
 */
export function schreibeEingabe(e, lauf) {
  return new Schreiber(32).u8(ART.eingabe).u8(lauf.nr).u8(lauf.abschnitt).u32(e.nr).i8(e.x * 127).i8(e.y * 127).u8(e.zielt ? 1 : 0).ort(e.zielX).ort(e.zielY).u8(e.rolle & 255).u8(e.q & 255).u8(e.r & 255).i8(e.druck.x * 127).i8(e.druck.y * 127).ort(e.druck.zielX).ort(e.druck.zielY).fertig();
}
export function liesEingabe(bytes) {
  const l = new Leser(bytes); if (l.u8() !== ART.eingabe) throw new RangeError('Art');
  const richtung = () => { const x = l.i8() / 127, y = l.i8() / 127, w = Math.max(1, Math.hypot(x, y)); return { x: x / w, y: y / w }; };
  const o = { lauf: l.u8(), abschnitt: l.u8(), nr: l.u32(), ...richtung(), zielt: l.u8() === 1, zielX: l.ort(), zielY: l.ort(), rolle: l.u8(), q: l.u8(), r: l.u8() };
  o.druck = { ...richtung(), zielX: l.ort(), zielY: l.ort() }; l.ende();
  return o;
}

// ------------------------------------------------------------------ Lesen
/** Liest ein Paket des Gastgebers: { art, lauf, abschnitt, zeit, ... }. Wirft bei allem Unerwarteten. */
export function liesPaket(bytes) {
  const l = new Leser(bytes), nr = l.u8(), art = Object.keys(ART).find((k) => ART[k] === nr), o = { art, lauf: l.u8(), abschnitt: l.u8(), zeit: l.u32() / 1000 };
  if (LISTEN[art]) {
    o.von = l.u32(); o.bis = l.u32(); o.liste = [];
    while (l.rest) { const nid = o.von + l.u16(), e = LISTEN[art].lies(l); e.nid = nid; o.liste.push(e); }
  } else if (art === 'welt') { o.welt = liesWelt(l); l.ende(); } else if (art === 'ereignisse') o.liste = liesEreignisse(l, o.zeit); else if (art === 'beute') o.liste = liesBeute(l);
  else if (art === 'punkte') { o.liste = []; while (l.rest) o.liste.push([l.i8() / GROB, l.i8() / GROB]); } else throw new RangeError('unbekannte Nachricht');
  return o;
}
