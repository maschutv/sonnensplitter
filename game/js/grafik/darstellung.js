// Zeigt den Spielzustand: Figuren, Beute, Geschosse, Zonen. Übersetzt Ereignisse in Effekte.
// Spielkoordinaten (x, y) liegen in der Szene auf (x, z); die Höhe kommt aus dem Gelände.

import { sternOrt } from '../spiel/relikte.js';
import { THREE, ladeModell, Figurenschar, Dinge, uniformen, ton } from './modelle.js';
import { Partikel, Bodenzeichen, Linien, Zahlen, Balken, baueAtlas, FORM, ZEICHEN } from './partikel.js';
import { baueWelt } from './boden.js';
import { ABSTAND } from './buehne.js';
import { standHoehe } from '../spiel/gelaende.js';
import { MAX_GEGNER } from '../spiel/schwarm.js';
import { rollAnteil } from '../spiel/held.js';
import { berechneMitte, blick } from '../spiel/spieler.js';
import { GEGNER, BOSSE as FUERSTEN } from '../daten/gegner.js';
import { LOHN, PRUEFUNGEN } from '../daten/titanen.js';
import { WAFFEN } from '../daten/waffen.js';
import { HELDEN as HELDENDATEN } from '../daten/helden.js';
import { ALPHAS } from '../daten/alphas.js';
import { KRAEFTE, hatKraft } from '../daten/kraefte.js';
import { BEGLEITER, TIER_MAX } from '../daten/begleiter.js';
import { AUFTRAEGE } from '../daten/auftraege.js';
import { ziele, NAH } from '../spiel/ziele.js';
import { rnd, TAU, damp } from '../core/util.js';

/** Kennfarben der Spieler im Koop. */
export const SPIELERFARBEN = ['#ffc23a', '#4fb8ff', '#8dff6a', '#ff7ad0'];

/** Modell eines Helden: Mit der zweiten und dritten Waffe hat er ein eigenes (bram, bram1, bram2). */
const figur = (held) => held.id + (held.waffe || '');
const HELDEN = Object.entries(WAFFEN).flatMap(([id, w]) => w.map((_, waffe) => figur({ id, waffe }))), ARTEN = Object.keys(GEGNER), BOSSE = Object.keys(FUERSTEN);
const TIERE = BEGLEITER.slice(1).flatMap((b) => Array.from({ length: TIER_MAX }, (_, i) => b.id + (i + 1)));
const WELTTEILE = ['laubbaum', 'laubbaum2', 'strauch', 'findling', 'findling2', 'halmbund', 'stachelkraut', 'leuchtpilz', 'huette', 'turmruine', 'bogen', 'mauer', 'laterne', 'blume', 'baum_tot', 'basalt', 'schmiede', 'lavaschlot', 'rippen', 'kristallgruppe', 'kristallbaum', 'monolith', 'tempel', 'sternwarte', 'schwebestein', 'bruecke', 'altar'];
const SACHEN = { edelstein: 460, herz: 20, magnet: 12, muenze: 160, truhe: 12, splitter: 320, kugel: 620, sichel: 140, meteor: 40, mine: 70, dorn: 260, irrlicht: 14, waldherz: 4, wurfhammer: 24, wurfaxt: 32, stachelkugel: 8, feder: 220, turm: 24, zahnrad: 60, leuchtpilz: 24, sonnenkeim: 2, stern: 6, sternenei: 2, erz: 60, titanenstein: 8 };
const EIGENFARBE = new Set(['wurfhammer', 'zahnrad', 'wurfaxt', 'stachelkugel']); // bemalte Geschosse, die nicht eingefärbt werden
const XPTON = { 1: ton('#5ad8ff'), 5: ton('#7dff8a'), 25: ton('#ffb03a') }, KANN_OBEN = new Set(['attack1', 'attack2', 'attack3', 'cast']);
const drehung = (a) => Math.PI / 2 - a; // Spielwinkel -> Drehung um die Hochachse (Modelle blicken nach +z)

export class Darstellung {
  constructor(buehne) { this.b = buehne; this.szene = buehne.szene; this.zeit = 0; }

  /** Effektstärke aus den Einstellungen: weniger Funken, Rauch und Blitzlicht. Warnflächen und Geschosse bleiben immer voll sichtbar. */
  stelle({ effekte }) { this.b.blitzkraft = effekte; for (const topf of [this.licht, this.staub]) if (topf) topf.menge = 0.12 + 0.88 * effekte; }

  async lade(fortschritt) {
    const namen = [...HELDEN, ...TIERE, ...ARTEN, ...BOSSE, ...WELTTEILE, ...Object.keys(SACHEN)]; let n = 0; this.m = {};
    await Promise.all(namen.map(async (k) => { this.m[k] = await ladeModell(k); fortschritt?.(++n / namen.length); }));
    const S = this.szene; this.scharen = {}; this.sachen = {};
    for (const k of HELDEN) this.scharen[k] = new Figurenschar(S, this.m[k], 10, { umrissBreite: 0.024, umrissFarbe: '#2a1430', rand: '#ffe2b0', randStaerke: 0.55 });
    for (const k of TIERE) this.scharen[k] = new Figurenschar(S, this.m[k], 4, { umrissBreite: 0.02, rand: '#fff0c8', randStaerke: 0.5, glut: 1.8 });
    for (const k of ARTEN) this.scharen[k] = new Figurenschar(S, this.m[k], GEGNER[k].schwarm ? MAX_GEGNER + 60 : 260, { rand: '#a9b4ff', randStaerke: 0.75, umrissFarbe: '#16071c', umrissBreite: 0.034, glut: 1.9 });
    for (const k of BOSSE) this.scharen[k] = new Figurenschar(S, this.m[k], 2, { rand: '#ffb0a0', randStaerke: 0.6, umrissFarbe: '#1a0612', umrissBreite: 0.05, glut: 2.1 });
    for (const k in SACHEN) this.sachen[k] = new Dinge(S, this.m[k], SACHEN[k], { schatten: ['truhe', 'dorn', 'meteor', 'waldherz', 'turm', 'leuchtpilz', 'sonnenkeim', 'stern', 'sternenei', 'titanenstein'].includes(k), glut: ['splitter', 'kugel', 'sichel', 'feder'].includes(k) ? 2.6 : 1.8 });
    const atlas = baueAtlas();
    this.licht = new Partikel(S, 5200, true, atlas); this.staub = new Partikel(S, 1300, false, atlas); this.zeichen = new Bodenzeichen(S, 620); this.linien = new Linien(S, 900); this.zahlen = new Zahlen(S, 700); this.balken = new Balken(S, 40);
    this.leeren();
  }

  leeren() { Object.assign(this, { leichen: [], wellen: [], hiebe: [], strahlen: [], dornen: [], meteore: [], fall: [], flecken: [], steine: {}, sturm: null }); this.licht?.leer(); this.staub?.leer(); if (this.linien) this.linien.liste = []; if (this.zahlen) this.zahlen.liste = []; this.figuren = []; this.tiere = []; }

  betrete(G) {
    this.welt?.weg(); this.leeren(); this.T = G.T; this.b.stimmung(G.welt); this.welt = baueWelt(this.szene, G.T, this.m);
    berechneMitte(G); const m = blick(G); for (const h of uniformen.uHelden.value) h.set(1e4, 0, 1e4); this.b.folge(m.x, 0, m.y, 0, 0, ABSTAND, 1, true); this.umgebungTon = ton(G.welt.schweben); this.welt.zeige(...this.b.sichtfeld());
  }

  // ---------------------------------------------------------------- Effekte aus Bausteinen
  funken(x, y, z, f, n, kraft = 6, gross = 0.09, zeit = 0.45, hoch = 0.6) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = kraft * rnd(0.35, 1); this.licht.neu({ x, y, z, vx: Math.cos(a) * v, vy: rnd(0.1, 1) * v * hoch, vz: Math.sin(a) * v, zeit: zeit * rnd(0.6, 1.2), s0: gross * rnd(0.7, 1.3), farbe: f, form: FORM.funke, zug: 14, brems: 2.2 }); }
  }
  glut(x, y, z, f, s, zeit = 0.2, a = 0.8) { this.licht.neu({ x, y, z, zeit, s0: s, s1: s * 0.4, farbe: f, a, form: FORM.glut }); }
  wolke(x, z, n, f, s = 0.6, kraft = 2.6, a = 0.4) { for (let i = 0; i < n; i++) { const w = rnd(0, TAU), v = kraft * rnd(0.4, 1); this.staub.neu({ x: x + Math.cos(w) * 0.2, y: rnd(0.1, 0.4), z: z + Math.sin(w) * 0.2, vx: Math.cos(w) * v, vy: rnd(0.3, 1.3), vz: Math.sin(w) * v, zeit: rnd(0.45, 0.9), s0: s * 0.5, s1: s * rnd(1.2, 1.9), farbe: f, a, form: FORM.rauch, brems: 3.2 }); } }
  welle(x, z, r, f, zeit = 0.42, h = 0.07) { if (this.wellen.length < 60) this.wellen.push({ x, z, r, f, zeit, t: 0, h }); }

  knall(x, z, r, f, gross) {
    const h = this.hoehe(x, z);
    this.welle(x, z, r * 1.12, f, gross ? 0.55 : 0.4); if (gross) this.welle(x, z, r * 1.6, f, 0.8);
    this.glut(x, h + 0.6, z, f, r * 0.75, 0.22, 0.5); this.glut(x, h + 0.6, z, [1, 0.95, 0.85], r * 0.34, 0.11, 0.7);
    this.funken(x, h + 0.3, z, f, gross ? 34 : 13, 4 + r * 2.4, 0.1 + r * 0.012, 0.55, 0.9); this.wolke(x, z, gross ? 16 : 6, [0.2, 0.18, 0.2], 0.45 + r * 0.16, 2 + r, 0.4);
    if (this.flecken.length < 46) this.flecken.push({ x, z, r: r * 0.8, t: 0, dreh: rnd(0, TAU) });
    this.b.lichtblitz(x, h + 1.6, z, f, gross ? 160 : 60, gross ? 0.45 : 0.25, r * 3.4);
  }

  hoehe(x, z) { return standHoehe(this.T, x, z); }

  ereignis(G, e) {
    const L = this.licht, mein = !G.frei || e.nr === G.ich.nr, f = e.farbe ? ton(e.farbe) : null, y = e.x !== undefined && this.T ? this.hoehe(e.x, e.y) : 0;
    switch (e.t) {
      case 'treffer': {
        const h = y + 0.5 + e.r * 0.8;
        if (!e.still) { L.neu({ x: e.x, y: h, z: e.y, zeit: 0.12, s0: e.crit ? 0.85 : 0.5, s1: 0.1, farbe: f, form: FORM.stern }); this.funken(e.x, h, e.y, f, e.crit ? 8 : 3, 5.5, 0.075, 0.3); }
        if (!e.still || Math.random() < 0.4) this.zahlen.neu(e.x, h + 0.7, e.y, e.d >= 10000 ? Math.round(e.d / 1000) + 'K' : Math.round(e.d), e.crit ? ton('#ffd23a') : e.still ? f : [1, 1, 1], e.crit ? 1.5 : e.still ? 0.72 : 0.95);
        break; }
      case 'tod': {
        const boss = e.boss; this.leichen.push({ typ: e.typ, x: e.x, z: e.y, h: y, vx: e.vx, vz: e.vy, vh: boss ? 0 : rnd(3, 5.2), rx: 0, face: e.face, s: e.s, dreh: rnd(-7, 7), boss, clip: e.clip, clipT: e.zeit, t: 0, zeit: boss ? 1.9 : 0.42 }); if (this.leichen.length > 130) this.leichen.shift();
        const g = ton(e.farbe); this.funken(e.x, y + 0.5, e.y, g, e.elite ? 26 : 6, 5, 0.09, 0.55); this.glut(e.x, y + 0.5, e.y, g, e.r * 2.4, 0.18, 0.5); this.wolke(e.x, e.y, 2, [g[0] * 0.25, g[1] * 0.2, g[2] * 0.35], 0.6, 1.6, 0.5);
        // zerspringt in helle Splitter
        for (let i = 0; i < (e.elite ? 16 : 6); i++) { const a = rnd(0, TAU), v = rnd(2.5, 6); this.staub.neu({ x: e.x, y: y + rnd(0.3, 0.9), z: e.y, vx: Math.cos(a) * v + (e.vx || 0) * 0.4, vy: rnd(2, 6), vz: Math.sin(a) * v + (e.vy || 0) * 0.4, zeit: rnd(0.35, 0.65), s0: rnd(0.14, 0.26), s1: 0.03, farbe: i % 3 ? [1, 0.98, 0.94] : g, a: 1, form: FORM.splitter, zug: 15, brems: 1 }); }
        if (e.frost) for (let i = 0; i < 9; i++) L.neu({ x: e.x, y: y + 0.6, z: e.y, vx: rnd(-6, 6), vy: rnd(1, 6), vz: rnd(-6, 6), zeit: 0.6, s0: 0.2, farbe: ton('#9fe8ff'), form: FORM.splitter, zug: 14, a: 0.8 });
        if (e.elite) this.knall(e.x, e.y, 3, g, true); break; }
      case 'hieb': this.hiebe.push({ x: e.x, z: e.y, h: y + 0.85, a: e.a, r: e.r, w: e.breit / 2, s: e.richtung, f, t: 0, zeit: e.r > 6 ? 0.38 : 0.25 }); break;
      case 'beben': this.knall(e.x, e.y, e.r, f, e.gross); if (e.gross) this.b.stoss = 0.7; break;
      case 'platzer': this.glut(e.x, y + 0.6, e.y, f, (e.r || 0.8) * 0.9, 0.18, 0.7); this.welle(e.x, e.y, e.r || 0.8, f, 0.3); this.funken(e.x, y + 0.5, e.y, f, 7, 5, 0.08, 0.35); break;
      case 'muendung': L.neu({ x: e.x, y: y + 1, z: e.y, zeit: 0.07, s0: 0.6, farbe: f, form: FORM.stern }); break;
      case 'blitz': this.linien.blitz(e.x0, this.hoehe(e.x0, e.y0) + 0.9, e.y0, e.x1, this.hoehe(e.x1, e.y1) + 0.7, e.y1, f, e.dick ? 0.2 : 0.12); this.glut(e.x1, this.hoehe(e.x1, e.y1) + 0.7, e.y1, f, 0.8, 0.12); break;
      case 'einschlag': this.linien.blitz(e.x + rnd(-1.5, 1.5), 13, e.y - 2, e.x, y, e.y, f, 0.3); this.welle(e.x, e.y, 2.1, f, 0.3); this.funken(e.x, y + 0.2, e.y, f, 10, 7, 0.1, 0.4); this.b.lichtblitz(e.x, 1.5, e.y, f, 90, 0.16, 9); break;
      case 'schnitt': { const h = 0.95; this.linien.strecke([e.x0, h, e.y0], [e.x1, h, e.y1], 0.34, f, 0.26, 0.1); this.linien.strecke([e.x0, h, e.y0], [e.x1, h, e.y1], 0.08, [1, 1, 1], 0.34, 0.02); break; }
      case 'dampf': for (let i = 0; i < 5; i++) { const a = e.a + rnd(-0.5, 0.5) * e.breit, v = e.r * rnd(2.2, 3.2); L.neu({ x: e.x, y: y + 0.95, z: e.y, vx: Math.cos(a) * v, vy: rnd(0, 1.2), vz: Math.sin(a) * v, zeit: rnd(0.28, 0.42), s0: 0.3, s1: rnd(0.9, 1.5), farbe: i % 2 ? f : ton('#ff6a1a'), a: 0.55, form: FORM.flamme, brems: 1.2 }); } this.staub.neu({ x: e.x + Math.cos(e.a) * e.r * 0.8, y: y + 1, z: e.y + Math.sin(e.a) * e.r * 0.8, vx: Math.cos(e.a) * 2, vy: 1.6, vz: Math.sin(e.a) * 2, zeit: 0.6, s0: 0.5, s1: 1.6, farbe: [0.62, 0.58, 0.56], a: 0.22, form: FORM.rauch, brems: 2 }); break;
      case 'erz': this.funken(e.x, y + 0.9, e.y, ton('#7fe4ff'), 7, 3.5, 0.09, 0.5, 1.2); break;
      case 'spur': for (let i = 0; i < 3; i++) L.neu({ x: e.x + rnd(-0.4, 0.4), y: rnd(0.3, 1.5), z: e.y + rnd(-0.4, 0.4), vy: 0.8, zeit: 0.4, s0: 0.22, farbe: f, form: FORM.glut }); break;
      case 'strahl': this.strahlen.push({ ...e, z: e.y, f, zt: 0, zeit: 0.34, h: 0.55 }); for (let i = 0; i < 12; i++) { const d = rnd(0, e.len); L.neu({ x: e.x + Math.cos(e.a) * d, y: 0.6, z: e.y + Math.sin(e.a) * d, vx: rnd(-2, 2), vy: rnd(0.5, 3), vz: rnd(-2, 2), zeit: 0.5, s0: 0.1, farbe: f, form: FORM.glut }); } break;
      case 'frost': this.welle(e.x, e.y, e.r, ton('#9fe8ff'), 0.5); this.welle(e.x, e.y, e.r * 0.8, ton('#e8fbff'), 0.36); for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU, v = e.r * 2.6; L.neu({ x: e.x, y: y + 0.3, z: e.y, vx: Math.cos(a) * v, vy: rnd(0.5, 2.4), vz: Math.sin(a) * v, zeit: 0.55, s0: 0.24, s1: 0.05, farbe: ton('#9fe8ff'), form: FORM.splitter, brems: 3, a: 0.75 }); } this.b.lichtblitz(e.x, 1.5, e.y, ton('#8fdcff'), 60, 0.35, 14); break;
      case 'dorn': this.dornen.push({ x: e.x, z: e.y, y, s: e.s * rnd(0.85, 1.15), a: rnd(0, TAU), t: 0 }); if (this.dornen.length > 250) this.dornen.shift(); this.wolke(e.x, e.y, 2, [0.26, 0.2, 0.14], 0.5, 1.6, 0.5); this.funken(e.x, y + 0.2, e.y, ton('#b8f06a'), 3, 4, 0.07, 0.4); break;
      case 'wurzeln': for (let i = 0; i < 26; i++) { const a = i * 2.4, d = e.r * Math.sqrt(i / 26); this.dornen.push({ x: e.x + Math.cos(a) * d, z: e.y + Math.sin(a) * d, y, s: rnd(0.8, 1.35), a, t: -i * 0.008, halt: 2.6 }); } this.welle(e.x, e.y, e.r, ton('#a8f05a'), 0.5); this.wolke(e.x, e.y, 14, [0.25, 0.2, 0.13], 0.8, 5, 0.5); break;
      case 'meteor': this.meteore.push({ x: e.x, z: e.y, y, t: 0, zeit: e.dauer, s: e.r * 0.32, feind: e.feind }); if (!e.feind) this.wellen.push({ x: e.x, z: e.y, r: e.r, f: ton('#ff8a4a'), zeit: e.dauer, t: 0, h: 0.06, rueck: true }); break;
      case 'stern': this.fall.push({ x: e.x, z: e.y, y, t: 0, zeit: e.dauer, f }); this.wellen.push({ x: e.x, z: e.y, r: 3.5, f, zeit: e.dauer, t: 0, h: 0.06, rueck: true }); break;
      case 'kraft': { for (const r of [3, 6, 10]) this.welle(e.x, e.y, r, f, 0.4 + r * 0.05); this.funken(e.x, y + 1, e.y, f, 70, 12, 0.16, 0.9, 1); this.b.lichtblitz(e.x, 2.5, e.y, f, 240, 0.8, 22); if (mein) this.b.stoss = 0.8; break; }
      case 'waechst': { this.welle(e.x, e.y, 3.2, f, 0.6); this.welle(e.x, e.y, 1.8, [1, 1, 1], 0.4); this.funken(e.x, y + 0.8, e.y, f, 46, 7, 0.13, 0.9, 1.2); this.funken(e.x, y + 0.8, e.y, ton('#ffe89a'), 20, 5, 0.1, 1, 1.3); this.b.lichtblitz(e.x, 2, e.y, f, 130, 0.7, 14); break; }
      case 'licht': { const h1 = this.hoehe(e.x1, e.y1) + 1, dx = e.x1 - e.x0, dy = e.y1 - e.y0, h0 = this.hoehe(e.x0, e.y0) + 0.6; for (let i = 0; i < 3; i++) L.neu({ x: e.x0, y: h0, z: e.y0, vx: dx / 0.5, vy: (h1 - h0) / 0.5, vz: dy / 0.5, zeit: 0.5 - i * 0.05, s0: 0.3 - i * 0.07, s1: 0.1, farbe: ton('#ffe89a'), form: FORM.glut }); break; }
      case 'rolle': this.wolke(e.x, e.y, 6, [0.42, 0.4, 0.38], 0.55, 2.4, 0.35); break;
      case 'knapp': L.neu({ x: e.x, y: y + 1, z: e.y, zeit: 0.25, s0: 0.9, farbe: [1, 1, 1], form: FORM.stern }); break;
      case 'autsch': if (mein) this.b.schaden = 1; this.zahlen.neu(e.x, y + 2, e.y, Math.round(e.d), ton('#ff4a4a'), 1.35); this.funken(e.x, y + 1, e.y, ton('#ff5a5a'), 14, 6, 0.1); break;
      case 'heilung': this.zahlen.neu(e.x, y + 2, e.y, '+' + Math.round(e.d), ton('#7dff8a'), 1.1); for (let i = 0; i < 12; i++) L.neu({ x: e.x + rnd(-0.6, 0.6), y: y + rnd(0, 0.8), z: e.y + rnd(-0.6, 0.6), vy: rnd(1, 2.5), zeit: 0.8, s0: 0.12, farbe: ton('#7dff8a'), form: FORM.glut }); break;
      case 'gerettet': case 'stufe': { const g = ton('#ffd45a'); this.welle(e.x, e.y, 3.4, g, 0.6); this.b.lichtblitz(e.x, 2, e.y, g, 90, 0.6, 14); for (let i = 0; i < 40; i++) { const a = rnd(0, TAU), r = rnd(0.5, 1.1); L.neu({ x: e.x + Math.cos(a) * r, y, z: e.y + Math.sin(a) * r, vy: rnd(3, 8), zeit: rnd(0.5, 1), s0: 0.13, farbe: g, form: FORM.funke, brems: 1.5 }); } break; }
      case 'wirkt': { const g = ton(HELDENDATEN.find((h) => h.id === e.held).farbe); this.welle(e.x, e.y, e.art === 'r' ? 9 : 2.4, g, e.art === 'r' ? 0.7 : 0.35); if (e.art === 'r') { if (mein) { this.b.weiss = 0.28; this.b.stoss = 1; } this.b.lichtblitz(e.x, 2.5, e.y, g, 260, 0.8, 24); this.funken(e.x, y + 1, e.y, g, 60, 13, 0.15, 0.8, 0.9); } break; }
      case 'boss': case 'wut': { const g = ton(e.farbe || G.boss?.farbe || '#ff6a5a'); this.welle(e.x, e.y, 14, g, 1); this.welle(e.x, e.y, 9, g, 0.7); this.b.lichtblitz(e.x, 3, e.y, g, 220, 1.1, 26); this.wolke(e.x, e.y, 26, [0.22, 0.18, 0.24], 1.5, 8, 0.55); this.b.stoss = 1; break; }
      case 'bossTot': this.b.weiss = 0.55; this.b.stoss = 1; for (let i = 0; i < 3; i++) this.welle(e.x, e.y, 8 + i * 6, f, 0.7 + i * 0.3); this.funken(e.x, 2, e.y, f, 120, 16, 0.2, 1.2, 0.9); this.funken(e.x, 2, e.y, ton('#ffd45a'), 80, 11, 0.16, 1.4, 1.1); this.b.lichtblitz(e.x, 3, e.y, ton('#ffd45a'), 420, 1.6, 34); break;
      case 'altar': this.linien.strecke([e.x, 0, e.y], [e.x, 26, e.y], 1.2, ton('#ffd45a'), 1.4, 0.4); break;
      case 'truhe': this.funken(e.x, y + 0.6, e.y, ton('#ffd45a'), 40, 8, 0.12, 0.9, 1); this.welle(e.x, e.y, 3, ton('#ffd45a'), 0.5); break;
      case 'sog': this.welle(e.x, e.y, 18, ton('#8aa8ff'), 0.6); break;
      case 'gefallen': if (mein) this.b.schaden = 1.6; break;
      default:
    }
  }

  // ---------------------------------------------------------------- je Bild
  zeige(G, dt) {
    for (const k in this.scharen) this.scharen[k].start(); for (const k in this.sachen) this.sachen[k].start();
    this.zeichen.start(); this.balken.start(); this.zeit += dt; const t = this.zeit, Z = this.zeichen;
    for (const e of G.ev) this.ereignis(G, e);
    for (const s of G.spieler) if (!s.weg) this.held(G, s, dt);
    this.kamera(G, dt); this.gegner(G, dt); this.umwelt(G, dt);

    const S = this.sachen;
    for (const b of G.beute) {
      const y = this.hoehe(b.x, b.y), hup = Math.sin(t * 3 + b.x * 2) * 0.08 + (b.t < 0.35 ? Math.sin((b.t / 0.35) * Math.PI) * 0.8 : 0);
      if (b.art === 'xp') S.edelstein.dazu(b.x, y + 0.2 + hup, b.y, t * 2 + b.x, b.wert >= 25 ? 1.9 : b.wert >= 5 ? 1.5 : 1.15, XPTON[b.wert >= 25 ? 25 : b.wert >= 5 ? 5 : 1]);
      else if (b.art === 'truhe') { S.truhe.dazu(b.x, y, b.y, Math.sin(t * 2) * 0.15, 1.15 + Math.sin(t * 5) * 0.03); Z.dazu(ZEICHEN.rune, b.x, y + 0.05, b.y, 1.7, 1.7, 0, ton('#ffd45a'), 0.7, 0); if (Math.random() < 0.3) this.licht.neu({ x: b.x + rnd(-0.6, 0.6), y: 0.3, z: b.y + rnd(-0.6, 0.6), vy: rnd(1, 3), zeit: 1, s0: 0.1, farbe: ton('#ffd45a'), form: FORM.glut }); }
      else if (b.art === 'stern') this.stern(b, y, dt);
      else if (b.art === 'erz') { S.erz.dazu(b.x, y + 0.2 + hup, b.y, t * 2 + b.x, 1.7); this.glut(b.x, y + 0.5, b.y, ton('#4fc8ff'), 1, 0.05, 0.3); }
      else S[b.art].dazu(b.x, y + 0.35 + hup, b.y, t * 2.4 + b.x, 1.15);
    }
    for (const s of G.schuesse) {
      const y = this.hoehe(s.x, s.y) + s.h, f = ton(s.farbe), a = Math.atan2(s.vy, s.vx);
      S[s.modell].dazu(s.x, y, s.y, drehung(a) + (s.spin ? t * s.spin : s.modell === 'sichel' ? -Math.PI / 2 : 0), s.s, EIGENFARBE.has(s.modell) ? undefined : f);
      if (Math.random() < dt * 38) this.licht.neu({ x: s.x, y, z: s.y, vx: rnd(-0.4, 0.4), vz: rnd(-0.4, 0.4), zeit: 0.26, s0: 0.24 * s.s, farbe: f, a: 0.55, form: FORM.glut });
    }
    for (const s of G.feindschuesse) { const y = this.hoehe(s.x, s.y) + 0.75, f = ton(s.farbe), w = 1 + Math.sin(t * 18 + s.x) * 0.1; S.kugel.dazu(s.x, y, s.y, 0, (s.r / 0.2) * w * 0.8, [0.9, 0.5 + f[1] * 0.2, 0.5 + f[2] * 0.2]); // heller Kern in dunkelrotem Hof: Gefahr, auf jedem Boden zu sehen
      this.staub.neu({ immer: true, x: s.x, y: y - 0.05, z: s.y, zeit: 0.05, s0: s.r * 2.7, s1: s.r * 2.6, farbe: [0.62, 0.015, 0.05 + f[2] * 0.12], a: 1, form: FORM.glut }); Z.dazu(ZEICHEN.schatten, s.x, y - 0.7, s.y, 0.4, 0.4, 0, f, 0.8, 1); }
    for (const m of G.minen) S.mine.dazu(m.x, this.hoehe(m.x, m.y), m.y, m.x, Math.min(1, m.t * 5) * (1 + Math.sin(t * 9 + m.x) * 0.06));
    for (const s of G.spieler) { this.begleiter(s, dt); if (s.begleiter && !s.weg) this.tier(s, dt); if (s.kraft && !s.weg) this.kraft(s, dt); }
    this.wegpfeile(G);
    if (G.stein) this.kristall(G.stein);

    for (const z of G.zonen) {
      const y = this.hoehe(z.x, z.y) + 0.06, k = Math.min(1, z.t * 5) * Math.min(1, (z.dauer - z.t) * 2.5), dreh = z.x * 3;
      if (z.art === 'gift') Z.dazu(ZEICHEN.gift, z.x, y, z.y, z.r * 1.15, z.r * 1.15, dreh, ton('#a8e83a'), 0.9, k);
      else if (z.art === 'feuer' || z.art === 'lava') { Z.dazu(ZEICHEN.feuer, z.x, y, z.y, z.r * 1.2, z.r * 1.2, dreh, ton(z.feind ? '#ff3a1a' : '#ff7a1a'), 0.95, k); if (Math.random() < dt * 9 * k) { const a = rnd(0, TAU), d = rnd(0, z.r); this.licht.neu({ x: z.x + Math.cos(a) * d, y: 0.2, z: z.y + Math.sin(a) * d, vy: rnd(1, 2.4), zeit: 0.6, s0: rnd(0.25, 0.5), s1: 0.05, farbe: ton('#ff8a2a'), a: 0.6, form: FORM.flamme, dreh: 0 }); } }
      else if (z.art === 'turm') { S.turm.dazu(z.x, y - 0.06, z.y, drehung(z.a || 0), 1.05 * Math.max(0.05, k)); Z.dazu(ZEICHEN.rune, z.x, y, z.y, 1.1, 1.1, 0, ton('#ffc86a'), 0.5 * k, 0); }
      else if (z.art === 'pilz') { const reif = z.t / z.dauer; S.leuchtpilz.dazu(z.x, y - 0.06, z.y, dreh, (z.r / 3.3) * Math.min(1, z.t * 4) * (0.62 + reif * 0.3 + Math.sin(t * (6 + reif * 26)) * 0.05 * reif)); Z.dazu(ZEICHEN.kreis, z.x, y, z.y, z.r * 0.85, z.r * 0.85, 0, ton('#ff8a9a'), 0.4, reif); }
      else if (z.art === 'magnet') Z.dazu(ZEICHEN.sog, z.x, y, z.y, z.r, z.r, 0, ton('#58d8ff'), 0.9, k);
      else if (z.art === 'bluete') Z.dazu(ZEICHEN.rune, z.x, y, z.y, z.r, z.r, 0, ton('#ff9ac0'), 0.6 * k, 1);
      else if (z.art === 'sturm') { Z.dazu(ZEICHEN.sog, z.x, y, z.y, z.r, z.r, 0, ton('#5ff0c8'), 0.6 * k, k); for (let i = 0; i < 3; i++) { const h = Math.random(), a = t * 9 + i * 2.1 + h * 5, r = z.r * (0.25 + h * 0.75); this.licht.neu({ x: z.x + Math.cos(a) * r, y: h * 3.4 * (z.r / 2), z: z.y + Math.sin(a) * r, vx: -Math.sin(a) * 11, vz: Math.cos(a) * 11, vy: 1, zeit: 0.2, s0: 0.2, farbe: ton('#7ff0d8'), a: 0.6 * k, form: FORM.funke }); } if (Math.random() < 0.35) this.wolke(z.x, z.y, 1, [0.3, 0.42, 0.4], 0.8, 3, 0.35); }
    }
    for (const w of G.warnungen) {
      const y = this.hoehe(w.x, w.y) + 0.09, k = Math.min(1, w.t / w.dauer), f = ton(w.farbe), a = w.sanft ? 0.55 : 0.95;
      if (w.form === 'kreis') Z.dazu(ZEICHEN.kreis, w.x, y, w.y, w.r, w.r, 0, f, a, k);
      else if (w.form === 'linie') Z.dazu(ZEICHEN.linie, w.x, y, w.y, w.laenge / 2, w.breite / 2, w.a, f, a, k);
      else Z.dazu(ZEICHEN.kegel, w.x, y, w.y, w.r, w.r, w.a, f, w.winkel / 2, k);
    }
    if (G.auftrag) this.auftrag(G.auftrag, dt);
    if (G.jagd) this.jagd(G.jagd, dt);
    if (G.riss) this.riss(G.riss, dt);
    if (G.altar) { const A = G.altar; Z.dazu(ZEICHEN.rune, A.x, 0.08, A.y, A.r, A.r, 0, ton('#ffd45a'), 1, A.laden / 7); this.linien.strecke([A.x, 0, A.y], [A.x, 24, A.y], 0.55 + Math.sin(t * 3) * 0.1, ton('#ffb83a'), dt * 1.6 + 0.01, 0.15); if (Math.random() < 0.5) { const a = rnd(0, TAU); this.licht.neu({ x: A.x + Math.cos(a) * A.r, y: 0.1, z: A.y + Math.sin(a) * A.r, vy: rnd(1, 3), zeit: 1, s0: 0.12, farbe: ton('#ffd45a') }); } S.edelstein.dazu(A.x, 1.5 + Math.sin(t * 2) * 0.15, A.y, t, 2.4, ton('#ffc23a')); }
    if (G.portal) { const q = G.portal, k = 1; Z.dazu(ZEICHEN.portal, q.x, 0.1, q.y, 2.1, 2.1, 0, ton('#ffc23a'), 1, k); if (Math.random() < 0.8) { const a = rnd(0, TAU), r = rnd(0.4, 2); this.licht.neu({ x: q.x + Math.cos(a) * r, y: 0.1, z: q.y + Math.sin(a) * r, vy: rnd(2, 6), zeit: 0.9, s0: 0.14, farbe: ton('#ffd45a'), form: FORM.funke }); } this.linien.strecke([q.x, 0, q.y], [q.x, 20, q.y], 0.8, ton('#ffc86a'), dt * 1.6 + 0.01, 0.2); }

    this.verlauf(dt);
    for (const k in this.scharen) this.scharen[k].ende(); for (const k in this.sachen) this.sachen[k].ende();
    this.licht.bewege(dt); this.staub.bewege(dt); this.linien.bewege(dt); this.zahlen.seite.value = this.b.w / this.b.h; this.zahlen.bewege(dt); this.balken.ende(); Z.ende(t);
  }

  /** Was einen Helden begleitet: Klingen, Irrlichter, Schwenkstrahlen, Waldblüte. */
  begleiter(s, dt) {
    const S = this.sachen, Z = this.zeichen, t = this.zeit;
    for (const k of s.klingen) { S.sichel.dazu(k.x, 0.85, k.y, drehung(k.a) - Math.PI / 2, 1.05 * s.stats.area, ton('#ffd45a')); if (Math.random() < dt * 30) this.licht.neu({ x: k.x, y: 0.85, z: k.y, zeit: 0.22, s0: 0.3, farbe: ton('#ffb83a'), a: 0.5, form: FORM.glut }); }
    s.lichter.forEach((l) => { const y = 1.5 + Math.sin(t * 3 + l.x) * 0.15; S.irrlicht.dazu(l.x, y, l.y, drehung(l.a), 1); if (Math.random() < dt * 24) this.licht.neu({ x: l.x, y, z: l.y, vy: 0.6, zeit: 0.5, s0: 0.3, farbe: ton('#8fc8ff'), a: 0.4 }); });
    if (s.bluete) { const b = s.bluete, k = Math.min(1, b.t * 3) * Math.min(1, (b.dauer - b.t) * 3), pl = k < 1 ? k * (1 + Math.sin(k * 3.1) * 0.3) : 1 + Math.sin(t * 4) * 0.03; S.waldherz.dazu(b.x, 0, b.y, b.t * 0.4, 1.5 * pl); }
    const R = s.relikte, lebt = s.p.hp > 0 && !s.weg;
    if (R.sternfreund && lebt) { const o = sternOrt(s.p, t), y = 1.6 + Math.sin(t * 4) * 0.12; S.edelstein.dazu(o.x, y, o.y, t * 3, 1.15, ton('#ffd45a')); if (Math.random() < dt * 20) this.licht.neu({ x: o.x, y, z: o.y, vy: 0.5, zeit: 0.45, s0: 0.26, farbe: ton('#ffe27a'), a: 0.5 }); }
    if (R.lichtschild && lebt && s.schildIn <= 0) Z.dazu(ZEICHEN.rune, s.p.x, this.hoehe(s.p.x, s.p.y) + 0.08, s.p.y, 1.15, 1.15, 0, ton('#ffe27a'), 0.6, 1);
    for (const q of s.strahlen) Z.dazu(ZEICHEN.strahl, s.p.x, 0.6, s.p.y, q.len / 2, q.breite, q.a, ton(q.farbe), 0.95, 0.12 + Math.sin(t * 40) * 0.05);
  }

  /** Begleiter aus dem Sternenei. Ob er läuft, sagt sein Weg seit dem letzten Bild. */
  tier(s, dt) {
    const b = s.begleiter, D = BEGLEITER[b.art], f = ton(D.farbe), t = this.zeit, T = (this.tiere[s.nr] ||= { x: b.x, y: b.y, v: 0, takt: 0 }), fliegt = D.id === 'sternkauz';
    if (dt > 0) T.v = damp(T.v, Math.min(14, Math.hypot(b.x - T.x, b.y - T.y) / dt), 10, dt); T.x = b.x; T.y = b.y; T.takt += dt * (T.v > 0.8 ? Math.max(0.6, T.v / 7) : 1);
    const y = this.hoehe(b.x, b.y), h = fliegt ? 1.25 + Math.sin(t * 2.4) * 0.12 : 0, clip = b.an > 0 ? 'attack' : T.v > 0.8 ? 'move' : 'idle', gross = [1.15, 1.35, 1.55][b.stufe - 1];
    this.scharen[D.id + b.stufe].dazu({ x: b.x, y: y + h, z: b.y, dreh: drehung(b.face), s: gross, clip, t: b.an > 0 ? 0.34 - b.an : T.takt });
    this.zeichen.dazu(ZEICHEN.schatten, b.x, y + 0.04, b.y, 0.5 * gross, 0.5 * gross, 0, [0, 0, 0], fliegt ? 0.6 : 0.4, 1);
    if (Math.random() < dt * 5 * b.stufe) this.licht.neu({ x: b.x + rnd(-0.3, 0.3), y: y + h + rnd(0.2, 0.7), z: b.y + rnd(-0.3, 0.3), vy: rnd(0.4, 1.2), zeit: 0.7, s0: rnd(0.08, 0.16), s1: 0.02, farbe: f, form: D.id === 'glutfuchs' ? FORM.flamme : fliegt ? FORM.stern : FORM.glut, dreh: 0 });
  }

  /** Liegende Sternschnuppe in der Farbe ihrer Kraft; kurz vor dem Verglühen flackert sie. */
  stern(b, y, dt) {
    const t = this.zeit, f = ton(KRAEFTE[b.wert].farbe), an = b.t > 22 && Math.sin(t * 14) < 0 ? 0.35 : 1, auf = Math.min(1, b.t * 4);
    this.sachen.stern.dazu(b.x, y + 1.35 + Math.sin(t * 2.6) * 0.16, b.y, Math.sin(t * 1.9) * 0.6, 2.7 * auf, f.map((k) => (0.12 + k * 0.95) * an), -0.45); this.zeichen.dazu(ZEICHEN.rune, b.x, y + 0.07, b.y, 1.9, 1.9, 0, f, 0.95 * an, Math.max(0, 1 - b.t / 28));
    this.linien.strecke([b.x, y + 3, b.y], [b.x, 22, b.y], 0.5 + Math.sin(t * 4) * 0.1, f, dt * 1.6 + 0.01, 0.12); this.glut(b.x, y + 1.35, b.y, f, 2.6, 0.05, 0.16);
    if (Math.random() < dt * 24) { const a = rnd(0, TAU); this.licht.neu({ x: b.x + Math.cos(a), y, z: b.y + Math.sin(a), vy: rnd(1.5, 4), zeit: 0.9, s0: 0.13, farbe: f, form: FORM.funke }); }
  }

  /** Aura eines Helden mit Sternenkraft; der Ring läuft mit der Restzeit ab. */
  kraft(s, dt) {
    const { p } = s, K = KRAEFTE[s.kraft.art], f = ton(K.farbe), y = this.hoehe(p.x, p.y), t = this.zeit, riese = K.id === 'riese', r = riese ? 2.6 : 1.7;
    this.zeichen.dazu(ZEICHEN.rune, p.x, y + 0.07, p.y, r, r, 0, f, 1, s.kraft.t / K.dauer); if (K.id === 'stille') this.zeichen.dazu(ZEICHEN.sog, p.x, y + 0.06, p.y, 9, 9, 0, f, 0.35, 1);
    this.glut(p.x, y + (riese ? 2 : 1), p.y, f, 1.6, 0.05, riese ? 0.08 : 0.2);
    if (Math.random() < dt * 60) { const a = rnd(0, TAU), w = r * rnd(0.3, 0.8); this.licht.neu({ x: p.x + Math.cos(a) * w, y: y + rnd(0, 1), z: p.y + Math.sin(a) * w, vy: rnd(2, 5), zeit: 0.6, s0: rnd(0.1, 0.24), farbe: f, form: Math.random() < 0.3 ? FORM.stern : FORM.funke }); }
  }

  /** Pfeile am Boden vor den Füßen: Dort schaut man im Kampf hin. */
  wegpfeile(G) {
    for (const [i, z] of ziele(G).entries()) if (!z.leise) for (const { p } of G.frei ? [G.ich] : G.spieler) {
      const dx = z.x - p.x, dy = z.y - p.y; if (p.hp <= 0 || Math.hypot(dx, dy) < NAH + 1) continue;
      const a = Math.atan2(dy, dx), f = ton(z.farbe), gross = i ? 0.42 : 0.62;
      for (let k = 0; k < 3; k++) { const w = (this.zeit * (z.eilig ? 1.5 : 0.8) + k / 3) % 1, r = 1.5 + w * 2.6, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; this.zeichen.dazu(ZEICHEN.pfeil, x, this.hoehe(x, y) + 0.11, y, gross, gross, a, f, Math.min(1, Math.sin(w * Math.PI) * 1.5), 1); }
    }
  }

  /** Ziele des laufenden Auftrags. Nachtpfähle und der Dieb selbst werden mit den Gegnern gezeichnet. */
  auftrag(A, dt) {
    const S = this.sachen, Z = this.zeichen, t = this.zeit, y = this.hoehe(A.x, A.y), gold = ton('#ffd45a');
    const saeule = (x, z, f, breite = 0.45) => this.linien.strecke([x, 0, z], [x, 22, z], breite + Math.sin(t * 3) * 0.08, f, dt * 1.6 + 0.01, 0.15);
    const funke = (x, h, z, mehr) => this.licht.neu({ x, y: y + h, z, zeit: 0.8, s0: 0.13, farbe: gold, ...mehr });
    if (A.art === 'schuetzen') {
      const w = A.blitz * Math.sin(t * 55) * 0.09, gr = 1.5 + A.stand * 1.1;
      S.sonnenkeim.dazu(A.x + w, y, A.y, t * 0.25, gr * (1 + Math.sin(t * 2.4) * 0.025)); Z.dazu(ZEICHEN.rune, A.x, y + 0.08, A.y, 3.4, 3.4, 0, A.blitz > 0.1 ? ton('#ff7a5a') : gold, 0.9, A.stand);
      if (!A.an) saeule(A.x, A.y, ton('#ffb83a'));
      if (Math.random() < dt * (8 + A.stand * 40)) { const a = rnd(0, TAU); funke(A.x + Math.cos(a) * 0.5, rnd(0.6, 1.4) * gr * 0.7, A.y + Math.sin(a) * 0.5, { vy: rnd(0.6, 1.8) }); }
    } else if (A.art === 'geleit') {
      S.irrlicht.dazu(A.x, y + 1.5 + Math.sin(t * 3) * 0.15, A.y, t, 2.3); Z.dazu(ZEICHEN.rune, A.x, y + 0.08, A.y, 4.6, 4.6, 0, ton(A.an ? '#8fdcff' : '#b0a8d8'), A.an ? 0.7 : 0.45, A.stand);
      Z.dazu(ZEICHEN.portal, A.zx, this.hoehe(A.zx, A.zy) + 0.1, A.zy, 1.7, 1.7, 0, ton('#8fdcff'), 0.9, 1); saeule(A.zx, A.zy, ton('#7ac8ff'));
      if (Math.random() < dt * 40) funke(A.x + rnd(-0.3, 0.3), 1.4, A.y + rnd(-0.3, 0.3), { vy: 0.7, s0: 0.3, farbe: ton('#8fc8ff'), a: 0.5 });
    } else if (A.art === 'ei') { // je wärmer, desto unruhiger
      const r = AUFTRAEGE.ei.kreis, w = Math.sin(t * (4 + A.stand * 22)) * 0.09 * A.stand;
      S.sternenei.dazu(A.x + w * 0.6, y, A.y, w * 2, 1.35 + A.stand * 0.35 + Math.abs(w) * 0.5); const f = ton(A.an ? '#ffd45a' : '#b8a0ff'); Z.dazu(ZEICHEN.kreis, A.x, y + 0.07, A.y, r, r, 0, f, 0.38, A.stand); Z.dazu(ZEICHEN.rune, A.x, y + 0.08, A.y, 2, 2, 0, f, 0.9, A.stand); if (!A.an) saeule(A.x, A.y, ton('#b8a0ff'));
      this.glut(A.x, y + 0.9, A.y, ton('#ffe89a'), 2.2, 0.05, 0.08 + A.stand * 0.3); if (Math.random() < dt * (10 + A.stand * 40)) { const a = rnd(0, TAU); funke(A.x + Math.cos(a) * 0.6, rnd(0.2, 1.4), A.y + Math.sin(a) * 0.6, { vy: rnd(0.8, 2.4), farbe: ton('#c8b0ff'), form: FORM.stern }); }
    } else if (A.art === 'pfaehle') saeule(A.x, A.y, ton('#d25aff'), 0.3);
    else { Z.dazu(ZEICHEN.rune, A.x, y + 0.08, A.y, 1.1, 1.1, t, gold, 0.8, 1); if (Math.random() < dt * 30) funke(A.x, 0.8, A.y, { vx: rnd(-1, 1), vz: rnd(-1, 1), vy: rnd(0.5, 2), form: FORM.funke }); }
  }

  /** Titanensteine zur Wahl der Beute und Prüfsteine, die sie wecken. Der Bodenring füllt sich, solange jemand dabeisteht. */
  jagd(J, dt) {
    const t = this.zeit, Z = this.zeichen, alt = this.steine, da = (this.steine = {}); // online kommen die Steine mit jedem Abbild neu, darum zählt ihr Ort
    const stein = (q, gross, innen, aussen) => {
      const y = this.hoehe(q.x, q.y), k = Math.min(1, q.laden), w = Math.sin(t * 50) * 0.04 * k, ort = `${Math.round(q.x * 4)},${Math.round(q.y * 4)}`, seit = (alt[ort] ?? 0) + dt, auf = Math.min(1, seit * 2.2); da[ort] = seit; // wächst aus dem Boden
      this.sachen.titanenstein.dazu(q.x + w, y - (1 - auf) * 2.6 * gross, q.y, 0.25, gross, innen.map((c) => 0.45 + c * 0.75)); Z.dazu(ZEICHEN.rune, q.x, y + 0.07, q.y, 2.3, 2.3, 0, aussen, 1, k); Z.dazu(ZEICHEN.sog, q.x, y + 0.05, q.y, 1.7, 1.7, 0, innen, 0.35 + k * 0.5, 1);
      this.linien.strecke([q.x, y + 2.2 * gross, q.y], [q.x, y + 20, q.y], 0.42 + k * 0.5 + Math.sin(t * 3 + q.x) * 0.07, innen, dt * 1.6 + 0.01, 0.14); this.glut(q.x, y + 0.2, q.y - 0.6, innen, 2.2 + k, 0.05, 0.05 + k * 0.25);
      if (Math.random() < dt * (10 + k * 70)) { const a = rnd(0, TAU), r = rnd(0.6, 2.2); this.licht.neu({ x: q.x + Math.cos(a) * r, y, z: q.y + Math.sin(a) * r, vy: rnd(1.5, 4), zeit: 0.8, s0: 0.13, farbe: aussen, form: FORM.funke }); }
    };
    for (const q of J.steine) stein(q, 1.35, ton(FUERSTEN[q.typ].farbe), ton(LOHN[q.lohn].farbe));
    for (const q of J.proben) { const f = ton(PRUEFUNGEN[q.art].farbe); stein(q, 0.95, f, f); }
  }

  /** Der Nachtriss neben dem Sonnentor: Hier geht es in die Zugabe. */
  riss(q, dt) {
    const t = this.zeit, f = ton('#a24dff'), y = this.hoehe(q.x, q.y) + 0.09, k = Math.min(1, q.laden); this.zeichen.dazu(ZEICHEN.portal, q.x, y, q.y, 2, 2, 0, f, 1, 0.9); this.zeichen.dazu(ZEICHEN.rune, q.x, y + 0.02, q.y, 2.5, 2.5, 0, ton('#ff6ad8'), 1, k);
    for (let i = 0; i < 2; i++) this.linien.blitz(q.x + rnd(-0.4, 0.4), y, q.y, q.x + rnd(-0.8, 0.8), y + rnd(2.5, 4.5), q.y + rnd(-0.3, 0.3), f, 0.09); this.glut(q.x, y + 1.6, q.y, f, 3 + Math.sin(t * 4) * 0.3 + k, 0.05, 0.22);
    if (Math.random() < dt * 40) { const a = rnd(0, TAU), r = rnd(1, 2.4); this.licht.neu({ x: q.x + Math.cos(a) * r, y: rnd(0.2, 2.5), z: q.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 1.6, vz: -Math.sin(a) * r * 1.6, vy: 0.5, zeit: 0.6, s0: 0.2, farbe: f, form: FORM.funke }); }
  }

  /** Zustände der Titanen: Kristallschale, Weg unter der Erde, Sturzflug. */
  titan(e, y, dt) {
    const f = ton(e.farbe), t = this.zeit;
    if (e.schirm > 0) { this.zeichen.dazu(ZEICHEN.rune, e.x, y + 0.08, e.y, e.r * 2.3, e.r * 2.3, 0, f, 1, 1); this.glut(e.x, y + 1.8, e.y, f, 6.5, 0.05, 0.4); for (let i = 0; i < 7; i++) { const a = t * 1.8 + (i / 7) * TAU; this.sachen.erz.dazu(e.x + Math.cos(a) * e.r * 1.7, y + 1.2 + Math.sin(t * 3 + i) * 0.3, e.y + Math.sin(a) * e.r * 1.7, -a, 2.6, f); } }
    if (e.tief) { this.zeichen.dazu(ZEICHEN.fleck, e.x, y + 0.05, e.y, 2.4, 2.4, t, [0.12, 0.08, 0.1], 0.9, 1); if (Math.random() < dt * 40) this.wolke(e.x, e.y, 2, [0.28, 0.22, 0.2], 0.9, 3.4, 0.55); }
    if (e.typ === 'korvath') { const alt = this.sturm ?? [e.x, e.y], weg = Math.hypot(e.x - alt[0], e.y - alt[1]); if (weg > 0.35 && weg < 6) this.linien.strecke([alt[0], y + 1.6, alt[1]], [e.x, y + 1.6, e.y], 1.5, f, 0.35, 0.1); this.sturm = [e.x, e.y]; if (Math.random() < dt * 5) this.linien.blitz(e.x + rnd(-2, 2), y + 2.2, e.y + rnd(-0.5, 0.5), e.x + rnd(-3, 3), y, e.y + rnd(-2, 2), f, 0.08); }
  }

  /** Der Sonnenkristall der Sonnenwacht; je schwächer, desto röter und unruhiger. */
  kristall(q) {
    const t = this.zeit, k = q.hp / q.maxHp, not = 1 - k, y = 2.3 + Math.sin(t * 1.6) * 0.12, z = q.blitz * 0.12;
    if (k <= 0) return;
    const f = [0.62 + q.blitz * 0.3, 0.42 * (1 - not * 0.7) + q.blitz * 0.2, 0.1 + q.blitz * 0.2];
    this.sachen.edelstein.dazu(q.x + Math.sin(t * 60) * z, y, q.y, t * (0.5 + not * 1.5), 5.2 + Math.sin(t * (3 + not * 9)) * 0.14, f);
    this.zeichen.dazu(ZEICHEN.rune, q.x, 0.07, q.y, 3.2, 3.2, 0, f, 0.75, k);
    if (Math.random() < 0.35) { const a = rnd(0, TAU); this.licht.neu({ x: q.x + Math.cos(a) * 2, y: 0.2, z: q.y + Math.sin(a) * 2, vy: rnd(1, 3), zeit: 1, s0: 0.12, farbe: f }); }
  }

  /** Abklingende Effekte, die nicht mehr zum Spielzustand gehören. */
  verlauf(dt) {
    const Z = this.zeichen, S = this.sachen;
    for (const w of this.wellen) { w.t += dt; const k = Math.min(1, w.t / w.zeit), y = this.hoehe(w.x, w.z) + w.h; if (w.rueck) Z.dazu(ZEICHEN.kreis, w.x, y, w.z, w.r, w.r, 0, w.f, 0.4, k); else Z.dazu(ZEICHEN.welle, w.x, y, w.z, w.r, w.r, 0, w.f, 1, 1 - (1 - k) ** 2.2); }
    this.wellen = this.wellen.filter((w) => w.t < w.zeit);
    for (const f of this.flecken) { f.t += dt; Z.dazu(ZEICHEN.fleck, f.x, this.hoehe(f.x, f.z) + 0.035, f.z, f.r, f.r, f.dreh, [0.12, 0.08, 0.1], 0.9, Math.max(0, 1 - f.t / 5)); }
    this.flecken = this.flecken.filter((f) => f.t < 5);
    for (const h of this.hiebe) { h.t += dt; const k = Math.min(1, h.t / h.zeit); Z.dazu(ZEICHEN.hieb, h.x, h.h, h.z, h.r, h.r * h.s, h.a, h.f, h.w, k); }
    this.hiebe = this.hiebe.filter((h) => h.t < h.zeit);
    for (const s of this.strahlen) { s.zt += dt; Z.dazu(ZEICHEN.strahl, s.x, s.h, s.z, s.len / 2, s.breite, s.a, s.f, 1, Math.min(1, s.zt / s.zeit)); }
    this.strahlen = this.strahlen.filter((s) => s.zt < s.zeit);
    for (const d of this.dornen) { d.t += dt; if (d.t < 0) continue; const h = d.halt || 0.55, k = d.t < 0.1 ? d.t / 0.1 : d.t > h ? 1 - (d.t - h) / 0.25 : 1 + Math.sin(d.t * 26) * 0.08 * Math.exp(-d.t * 9); S.dorn.dazu(d.x, d.y, d.z, d.a, d.s, undefined, 0, 0, Math.max(0.01, d.s * k)); }
    this.dornen = this.dornen.filter((d) => d.t < (d.halt || 0.55) + 0.25);
    for (const m of this.meteore) { m.t += dt; const k = m.t / m.zeit, h = 11 * (1 - k); S.meteor.dazu(m.x + h * 0.34, m.y + h + 0.3, m.z - h * 0.6, m.t * 7, m.s * 0.95, undefined, m.t * 9); for (let i = 0; i < 2; i++) this.licht.neu({ x: m.x + h * 0.34 + rnd(-0.2, 0.2), y: m.y + h + 0.4, z: m.z - h * 0.6, vx: 2, vy: 4, vz: -3, zeit: 0.32, s0: m.s * 0.8, s1: 0.1, farbe: ton(m.feind ? '#ff4a1a' : '#ff8a2a'), a: 0.5, form: FORM.flamme, dreh: 0 }); }
    this.meteore = this.meteore.filter((m) => m.t < m.zeit);
    for (const m of this.fall) { m.t += dt; const h = 19 * (1 - m.t / m.zeit), x = m.x - h * 0.7, y = m.y + h + 0.8, z = m.z - h * 0.35; S.stern.dazu(x, y, z, m.t * 9, 2, m.f.map((k) => 0.3 + k)); this.glut(x, y, z, m.f, 1.9, 0.06, 0.6); for (let i = 0; i < 3; i++) this.licht.neu({ x: x + rnd(-0.3, 0.3), y: y + rnd(-0.3, 0.3), z, vx: -3, vy: 4, vz: -1.5, zeit: rnd(0.4, 0.9), s0: rnd(0.25, 0.6), s1: 0.04, farbe: m.f, a: 0.7, form: i ? FORM.glut : FORM.stern }); }
    this.fall = this.fall.filter((m) => m.t < m.zeit);
    for (const l of this.leichen) {
      l.t += dt; const k = l.t / l.zeit;
      if (!l.boss) { l.vh -= 16 * dt; l.h = Math.max(0.05, l.h + l.vh * dt); l.x += l.vx * dt * 1.1; l.z += l.vz * dt * 1.1; l.rx -= dt * 5.5; }
      this.scharen[l.typ].dazu({ x: l.x, y: l.h, z: l.z, dreh: drehung(l.face) + (l.boss ? 0 : l.dreh * l.t * 0.5), rx: l.rx, s: l.s * (1 - k * 0.15), clip: l.boss ? 'death' : l.clip, t: l.boss ? l.t : l.clipT, blitz: Math.max(0, 0.9 - l.t * 5), loesung: Math.max(0.002, l.boss ? (k - 0.55) * 2.2 : k * 1.05) });
    }
    this.leichen = this.leichen.filter((l) => l.t < l.zeit);
  }

  gegner(G, dt) {
    const hell = G.welt.wesen && [G.welt.wesen, G.welt.wesen, G.welt.wesen];
    for (const e of G.gegner) {
      const s = this.scharen[e.typ], y = e.fliegt ? Math.max(0, this.hoehe(e.x, e.y)) : this.hoehe(e.x, e.y), auf = e.boss ? 1 : e.auftritt;
      const kalt = e.frost > 0, gift = e.brennt > 0;
      const tonwert = kalt ? [0.55, 1.1, 1.5] : e.elite ? this.alphaTon(e) : gift ? (e.gift ? [0.85, 1.25, 0.6] : [1.35, 0.85, 0.65]) : hell;
      s.dazu({ x: e.x, y: y - (1 - auf) * 0.9, z: e.y, dreh: drehung(e.face), s: e.s, clip: e.clip, t: e.clipT, blitz: Math.max(kalt ? 0.3 : 0, e.blitz * Math.min(1, 1.6 / Math.sqrt(e.masse)) * (e.boss ? 0.8 : 1)), ton: tonwert, loesung: auf < 1 ? (1 - auf) * 0.8 : 0, stauch: e.boss ? 0 : (e.blitz * 0.16) / Math.sqrt(e.masse) });
      if (e.boss) this.titan(e, y, dt);
      if (e.typ === 'erzader' && Math.random() < dt * 5) this.licht.neu({ x: e.x + rnd(-0.6, 0.6), y: y + rnd(0.4, 1.3), z: e.y + rnd(-0.6, 0.6), vy: 0.5, zeit: 0.9, s0: 0.2, farbe: ton('#9fe8ff'), form: FORM.stern });
      if (e.fliegt || e.boss) this.zeichen.dazu(ZEICHEN.schatten, e.x, y + 0.04, e.y, e.r * 1.5, e.r * 1.5, 0, [0, 0, 0], 0.8, 1);
      if (e.elite) {
        const f = ton(ALPHAS[e.alpha]?.farbe ?? '#ff5a4a'); this.balken.dazu(e.x, y + e.r * 2.6 + 0.9, e.y, 0.95, ton('#ff5a5a'), e.leben ?? e.hp / e.maxHp); this.glut(e.x, y + e.r * 0.8, e.y, ton('#ffc23a'), e.r * 2.6, 0.05, 0.22); this.zeichen.dazu(ZEICHEN.rune, e.x, y + 0.05, e.y, e.r * 2.1, e.r * 2.1, 0, f, 1, e.schirm > 0 ? 1 : 0);
        if (e.schirm > 0) { this.glut(e.x, y + e.r, e.y, f, e.r * 3.4, 0.05, 0.5); this.zeichen.dazu(ZEICHEN.welle, e.x, y + e.r * 1.4, e.y, e.r * 2, e.r * 2, 0, f, 1, 0.55); }
        if (Math.random() < 0.35) this.licht.neu({ x: e.x + rnd(-e.r, e.r), y: y + rnd(0.2, 1.6), z: e.y + rnd(-e.r, e.r), vy: rnd(1, 2.6), zeit: 0.7, s0: 0.2, farbe: f, a: 0.8, form: ALPHAS[e.alpha]?.id === 'glut' ? FORM.flamme : FORM.glut, dreh: 0 });
      }
      if (e.auftritt < 0.2 && Math.random() < 0.3) this.wolke(e.x, e.y, 1, [0.16, 0.1, 0.25], 0.7, 1, 0.5);
      if (gift && Math.random() < 0.05) this.licht.neu({ x: e.x + rnd(-0.3, 0.3), y: y + rnd(0.3, 1), z: e.y, vy: 1.4, zeit: 0.45, s0: 0.24, farbe: ton(e.gift ? '#b8f04a' : '#ff8a2a'), a: 0.7, form: e.gift ? FORM.glut : FORM.flamme, dreh: 0 });
    }
  }

  /** Alphawesen tragen die Farbe ihrer Eigenschaft. */
  alphaTon(e) { const f = ALPHAS[e.alpha] && ton(ALPHAS[e.alpha].farbe); return f ? f.map((k) => 0.72 + k * 0.75) : [1.35, 1.0, 0.72]; }

  /** Kamera hält alle Figuren im Bild. */
  kamera(G, dt) {
    berechneMitte(G); const m = blick(G), allein = G.frei || G.spieler.length === 1, p = G.p, ult = allein ? p.rAktiv > 0 : G.spieler.some((s) => s.p.rAktiv > 0), boss = G.boss && Math.hypot(G.boss.x - m.x, G.boss.y - m.y) < 40, h = this.hoehe(m.x, m.y);
    const breit = 0.329 * (this.b.w / this.b.h), weit = allein ? 0 : Math.max((m.wx + 3) / breit, (m.wy + 3.2) / 0.36);
    this.b.folge(m.x, h, m.y, allein ? p.mx : 0, allein ? p.my : 0, Math.max(weit, ABSTAND + (boss ? 4 : ult ? 2 : 0)), dt); this.welt.zeige(...this.b.sichtfeld());
    const farbe = ton(G.held.farbe), L = this.b.heldLicht; L.position.set(m.x, h + 3.6 + m.weit * 0.3, m.y + 1.4);
    L.color.setRGB(1, 0.84 + farbe[1] * 0.08, 0.6 + farbe[2] * 0.2); L.intensity = (ult ? 24 : 15) * (1 + m.weit * 0.12) * (1 + Math.sin(this.zeit * 9) * 0.04);
    uniformen.uZeit.value = this.zeit; uniformen.uHeld.value.set(p.x, this.hoehe(p.x, p.y), p.y);
  }

  held(G, spieler, dt) {
    const { p, held, nr } = spieler, id = held.id, s = this.scharen[figur(held)], geist = p.unten && G.spieler.length > 1 && !G.ergebnis;
    const A = (this.figuren[nr] ||= { clip: 'idle', t: 0, alt: null, misch: 1, oben: 0, neigX: 0, neigZ: 0, geist: 0 }), v = Math.hypot(p.mx, p.my);
    A.geist = geist ? Math.min(1, A.geist + dt / 1.3) : 0; const schwebt = A.geist > 0.6; // erst fallen, dann als Geist aufsteigen
    const y = this.hoehe(p.x, p.y) + (p.hoch || 0) + (schwebt ? (A.geist - 0.6) * 1.2 + Math.sin(this.zeit * 2.6) * 0.1 : 0);
    // Zustand -> Bewegung; Wechsel werden weich überblendet
    let clip, t; A.t += dt;
    if (p.hp <= 0) { clip = schwebt ? 'idle' : 'death'; } else if (G.ergebnis) clip = 'win'; else if (p.sprung) { clip = p.sprung.art === 'wurf' ? 'cast' : 'attack3'; if (!s.modell.clips[clip]) clip = 'cast'; } else if (p.roll > 0) clip = 'dash'; else clip = v > 0.8 ? 'run' : 'idle';
    if (clip !== A.clip) { A.alt = { clip: A.clip, t: A.t }; A.clip = clip; A.t = 0; A.misch = 0; }
    A.misch = Math.min(1, A.misch + dt * (clip === 'dash' ? 16 : 9));
    t = clip === 'run' ? (A.lauf = (A.lauf || 0) + dt * Math.max(0.45, v / (held.speed * 1.02))) : clip === 'dash' ? rollAnteil(p) * 0.34 : clip === 'cast' && p.sprung ? (p.sprung.t / p.sprung.dauer) * 0.42 : clip === 'attack3' && p.sprung ? (p.sprung.t / p.sprung.dauer) * 0.42 : A.t;
    let bild = [...s.bilder(clip, t, [0, 0, 0])]; if (bild[2] > 0.5) bild = [bild[1], bild[0], 1 - bild[2]];
    if (A.misch < 1 && A.alt) { const q = s.bilder(A.alt.clip, A.alt.t, [0, 0, 0]); bild = [bild[0], q[2] > 0.5 ? q[1] : q[0], 1 - A.misch]; if (bild[2] > 0.99) bild[2] = 0.99; }
    const an = p.angriff, soll = an && p.hp > 0 && !p.sprung && p.roll <= 0 ? 1 : 0; A.oben = damp(A.oben, soll, soll ? 34 : 13, dt); if (an) A.ang = { clip: 'attack' + (an.n + 1), t: (an.t / an.dauer) * (s.modell.clips['attack' + (an.n + 1)].frames / 30) };
    // In Bewegung neigt sich der Körper in die Kurve
    const nl = -((p.my * Math.cos(p.face) - p.mx * Math.sin(p.face)) / 9); A.neigZ = damp(A.neigZ, v > 1 ? nl * 0.22 : 0, 8, dt);
    const riese = hatKraft(spieler, 'riese'), gross = riese ? 2.1 : p.rAktiv > 0 && id === 'bram' ? 1.32 : 1; A.gross = damp(A.gross || 1, gross, 8, dt);
    const blink = p.schutz > 0 && p.hp > 0 && !p.rAktiv && !riese && p.roll <= 0 && Math.sin(this.zeit * 45) > 0.3 ? 0.35 : 0;
    const o = { x: p.x, y, z: p.y, dreh: drehung(p.face), rz: A.neigZ, s: 1.12 * A.gross, bild, blitz: blink, oben: KANN_OBEN.has(A.ang?.clip) ? { ...A.ang, w: A.oben > 0.02 ? A.oben : 0 } : null, ton: schwebt ? [0.5, 0.95, 1.5] : riese ? [1.2, 1.08, 0.82] : p.rAktiv ? [1.1, 1.06, 1] : undefined };
    if (schwebt) Object.assign(o, { blitz: 0.22 + Math.sin(this.zeit * 3) * 0.06, loesung: 0.08, rx: Math.min(0.35, v * 0.05) });
    s.dazu(o);
    // Schnelle Bewegung zieht ein Lichtband hinter sich her
    const gf = ton(held.farbe), alt = A.ort || [p.x, y, p.y], weg = Math.hypot(p.x - alt[0], p.y - alt[2]);
    if ((p.roll > 0 || p.sprung) && weg > 0.02 && weg < 3) {
      this.linien.strecke([alt[0], alt[1] + 0.8, alt[2]], [p.x, y + 0.8, p.y], 0.5, gf, 0.24);
      for (let i = 0; i < 2; i++) this.licht.neu({ x: p.x + rnd(-0.3, 0.3), y: y + rnd(0.2, 1.4), z: p.y + rnd(-0.3, 0.3), vy: 0.6, zeit: rnd(0.25, 0.5), s0: rnd(0.08, 0.2), farbe: gf, form: FORM.glut });
    }
    A.ort = [p.x, y, p.y];
    // Schritte wirbeln Staub oder Wasser auf
    const phase = Math.floor((A.lauf || 0) / (s.modell.clips.run.frames / 60)); if (clip === 'run' && phase !== A.phase) { A.phase = phase; if (p.imFluss) { this.welle(p.x, p.y, 0.9, ton(G.welt.fluss.farbe[1]), 0.5, 0.36); this.funken(p.x, y + 0.4, p.y, ton(G.welt.fluss.farbe[1]), 5, 3, 0.07, 0.4, 1); } else this.wolke(p.x, p.y, 1, [0.4, 0.38, 0.36], 0.4, 0.8, 0.28); }
    if (p.rAktiv > 0) { if (Math.random() < 0.7) this.licht.neu({ x: p.x + rnd(-0.5, 0.5), y: y + rnd(0, 1.2), z: p.y + rnd(-0.5, 0.5), vy: rnd(1.5, 4), zeit: 0.6, s0: rnd(0.2, 0.42), s1: 0.03, farbe: gf, a: 0.6, form: id === 'bram' ? FORM.flamme : FORM.glut, dreh: 0 }); }
    uniformen.uHelden.value[nr].set(p.x, y, p.y);
    if (p.hp > 0 && !G.ergebnis && !this.b.nah) this.balken.dazu(p.x, y - 0.1, p.y + 1.05, 0.85, ton(p.hp / spieler.stats.hp < 0.3 ? '#ff5a4a' : '#7dff6a'), p.hp / spieler.stats.hp);
    const boden = this.hoehe(p.x, p.y) + 0.05, koop = G.spieler.length > 1, kf = koop ? ton(SPIELERFARBEN[nr]) : gf;
    if (schwebt) { const f = ton('#9fe8ff'); this.glut(p.x, y + 0.9, p.y, f, 2.2, 0.05, 0.22); if (Math.random() < dt * 34) this.licht.neu({ x: p.x + rnd(-0.35, 0.35), y: y + rnd(-0.1, 1.2), z: p.y + rnd(-0.35, 0.35), vy: rnd(-0.6, 0.3), zeit: 0.9, s0: rnd(0.1, 0.24), s1: 0.02, farbe: f, a: 0.6, form: FORM.glut }); this.zeichen.dazu(ZEICHEN.sog, p.x, boden, p.y, 3.2, 3.2, 0, f, 0.28, 1); }
    if (p.unten) { // gefallen: Säule zeigt, wo Hilfe nötig ist, der Kreis füllt sich beim Aufhelfen
      this.zeichen.dazu(ZEICHEN.rune, p.x, boden, p.y, 2.4, 2.4, 0, kf, 1, p.rettung);
      this.linien.strecke([p.x, 0, p.y], [p.x, 14, p.y], 0.4 + Math.sin(this.zeit * 5) * 0.1, kf, dt * 1.6 + 0.01, 0.12);
    } else if (spieler.waehlt) { // wählt gerade Karten und ist so lange geschützt
      const f = ton('#ffe27a'); this.zeichen.dazu(ZEICHEN.rune, p.x, boden, p.y, 1.7, 1.7, 0, f, 1, 1); this.glut(p.x, y + 1, p.y, f, 3.2, 0.05, 0.3); if (Math.random() < 0.25) this.licht.neu({ x: p.x + rnd(-0.9, 0.9), y: y + rnd(0, 0.6), z: p.y + rnd(-0.9, 0.9), vy: rnd(1, 2.2), zeit: 0.9, s0: 0.14, s1: 0.02, farbe: f, form: FORM.funke });
    } else this.zeichen.dazu(ZEICHEN.rune, p.x, boden, p.y, koop ? 1.1 : 0.85, koop ? 1.1 : 0.85, 0, kf, koop ? 0.95 : 0.55, 0);
  }

  /** Schwebende Lichter in der Luft. */
  umwelt(G, dt) {
    const m = blick(G), blatt = ton(G.welt.blatt);
    // Blätter treiben mit dem Wind quer durchs Bild
    if (Math.random() < dt * 9) { const h = rnd(1.5, 6); this.staub.neu({ x: m.x + rnd(-24, 14), y: h, z: m.y + rnd(-15, 10), vx: rnd(1.2, 2.6), vy: -h / 7, vz: rnd(-0.3, 0.7), zeit: rnd(4, 6.5), s0: rnd(0.11, 0.19), s1: 0.09, farbe: blatt, a: 0.95, form: FORM.blatt }); }
    if (Math.random() < dt * 26) this.licht.neu({ x: m.x + rnd(-19, 19), y: rnd(0.4, 5), z: m.y + rnd(-15, 11), vx: rnd(-0.5, 0.5), vy: G.welt.id === 'asche' ? rnd(0.5, 1.6) : rnd(-0.15, 0.3), vz: rnd(-0.5, 0.5), zeit: rnd(2.5, 4.5), s0: rnd(0.04, 0.1), s1: 0.02, farbe: this.umgebungTon, a: 0.9, form: FORM.glut });
  }
}
