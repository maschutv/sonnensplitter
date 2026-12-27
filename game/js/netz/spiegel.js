// Das Spiel aus Sicht eines Gastes.
//
// Der Gastgeber rechnet, der Gast zeigt: Er hält denselben Spielzustand `G` wie sonst auch, füllt ihn aber aus den
// empfangenen Abbildern. Drei Zeiten spielen zusammen:
//   Gegner und Mitspieler   leicht verzögert (`uhr`), damit zwischen zwei Abbildern weich überblendet werden kann
//   die eigene Figur        sofort, aus den eigenen Eingaben vorausberechnet und sanft an den Gastgeber angeglichen
//   Geschosse, Warnungen    etwas voraus: so, wie sie stehen, wenn die eigene Eingabe beim Gastgeber ankommt

import { clamp, damp, lerp, turnTo } from '../core/util.js';
import { BOSSE, GEGNER } from '../daten/gegner.js';
import { createGame, naechsteWelt, bewegeBeute } from '../spiel/spiel.js';
import { werteFuer } from '../spiel/aufstieg.js';
import { bewegeFigur, bewegeGeist, rolle, ahneQ } from '../spiel/held.js';
import { emit } from '../spiel/kampf.js';
import { schiebeHeraus, untergrund } from '../spiel/gelaende.js';
import { naechsteFigur } from '../spiel/spieler.js';
import { LISTENNAMEN, TAKT, liesPaket, schreibeEingabe } from './abbild.js';
import { ORT_MAX } from './puffer.js';

const VERZUG_MIN = 0.07, VERZUG_MAX = 0.3, VORAUS_MAX = 0.28, SPRUNG = 2.5, HALTE = 8;
const EINGABE_TAKT = 1 / 40;

export class Spiegel {
  /** start: { lauf, seed, modus, spieler: [{ name, held, gekauft }], du }; latenz(): Hin- und Rückweg in Millisekunden */
  constructor(start, latenz = () => 0) {
    this.lauf = { nr: start.lauf, abschnitt: 0 }; this.latenz = latenz;
    const G = (this.G = createGame(start.spieler.map((s) => s.held), start.spieler[start.du].gekauft, start.seed, start.modus, { spieler: start.spieler }));
    G.ich = this.ich = G.spieler[start.du]; this.zaehler = { nr: 0, rolle: 0, q: 0, r: 0 }; this.druck = { x: 0, y: 0, zielX: 0, zielY: 0 }; this.jetzt = 0; this.sendeIn = 0; this.leere();
  }

  leere() {
    this.dinge = Object.fromEntries(LISTENNAMEN.map((k) => [k, new Map()])); this.beute = new Map(); this.staende = []; this.wartend = [];
    this.uhr = this.G.zeit; this.abstaende = []; this.neuStellen = true; this.verlauf = []; this.gesendet = []; this.fehler = { x: 0, y: 0 }; this.summe = { x: 0, y: 0 }; this.aktionNr = 0; this.G.punkte = [];
  }
  /** Nach einer Pause: Die Zeit des Gastgebers stand still, unsere nicht. */
  weiter() { this.abstaende = []; this.neuStellen = true; this.verlauf = []; this.gesendet = []; }
  /** Nach der eigenen Kartenwahl: dort weiter, wo der Gastgeber die Figur hingestellt hat. Eine Rolle, die ihn zu spät erreichte, verfällt. */
  kehreZurueck() {
    const { p } = this.ich, h = this.staende.at(-1)?.figuren[this.ich.nr]; if (!h) return;
    Object.assign(p, { x: h.x, y: h.y, vx: 0, vy: 0, roll: 0, sprung: null, hoch: 0 }); this.verlauf = []; this.gesendet = []; this.fehler = { x: 0, y: 0 };
  }
  naechsterAbschnitt() { naechsteWelt(this.G); this.lauf.abschnitt = this.G.abschnitt; this.leere(); }

  /** Verbesserungen eines Mitspielers oder die eigenen. */
  ausbau({ nr, faehigkeiten, wege, passive, evo, bund, relikte }) {
    const s = this.G.spieler[nr]; if (!s) return;
    Object.assign(s, { faehigkeiten, wege, passive, evo, bund, relikte }); s.stats = werteFuer(this.G, s);
  }

  // ---------------------------------------------------------------- Empfangen
  /** Wirft bei unverständlichen Daten; Pakete eines früheren Abschnitts werden übergangen. */
  empfange(bytes) {
    const o = liesPaket(bytes); if (o.lauf !== this.lauf.nr || o.abschnitt !== this.lauf.abschnitt) return;
    if (o.art === 'welt') this.nimmWelt(o);
    else if (o.art === 'ereignisse') for (const w of o.liste) this.wartend.push(w);
    else if (o.art === 'beute') this.wartend.push({ zeit: o.zeit, beute: o.liste });
    else if (o.art === 'punkte') this.G.punkte = o.liste;
    else this.nimmListe(o);
    if (this.wartend.length > 4000) this.wartend.splice(0, 2000);
  }

  nimmListe({ art, zeit, von, bis, liste }) {
    const alle = this.dinge[art], da = new Set();
    for (const e of liste) {
      da.add(e.nid); const alt = alle.get(e.nid);
      if (!alt) { alle.set(e.nid, { nid: e.nid, spur: [{ zeit, ...e }], seit: zeit, clipT: 0, ende: Infinity }); continue; }
      if (zeit <= alt.spur.at(-1).zeit) continue; // überholtes Paket
      alt.spur.push({ zeit, ...e }); if (alt.spur.length > HALTE) alt.spur.shift(); alt.ende = Infinity;
    }
    for (const [nid, d] of alle) if (nid >= von && nid < bis && !da.has(nid) && d.spur.at(-1).zeit < zeit) d.ende = Math.min(d.ende, zeit);
  }

  nimmWelt({ zeit, welt }) {
    // Wie weit ist der Gastgeber? Die schnellsten Pakete der letzten Zeit geben den besten Anhalt.
    this.abstaende.push(zeit - this.jetzt); if (this.abstaende.length > 40) this.abstaende.shift();
    if (this.staende.length && zeit <= this.staende.at(-1).zeit) return;
    if (welt.figuren.length !== this.G.spieler.length) throw new RangeError('Spielerzahl');
    this.staende.push({ zeit, ...welt }); if (this.staende.length > 12) this.staende.shift();
    this.gleicheAn(welt);
  }

  // ---------------------------------------------------------------- Eigene Figur
  /** Vergleicht den Ort beim Gastgeber mit dem, wo wir zur selben Eingabe waren; der Unterschied wird weich ausgeglichen. */
  gleicheAn({ ack, seit, figuren }) {
    const wir = this.gesendet.find((g) => g.nr === ack); if (!wir || !this.verlauf.length) return;
    this.gesendet = this.gesendet.filter((g) => g.nr >= ack);
    const t = wir.zeit + seit; if (t < this.verlauf[0].zeit) return; let v = this.verlauf[0]; for (const w of this.verlauf) { if (w.zeit > t) break; v = w; }
    const h = figuren[this.ich.nr]; if (ack < this.aktionNr || h.roll > 0 || h.sprung || v.schnell) return; // mitten in Rolle oder Sprung wäre jede Hundertstel ein halber Meter
    this.fehler = { x: h.x - v.x - (this.summe.x - v.sx), y: h.y - v.y - (this.summe.y - v.sy) };
  }

  /** Einmal je Bild: Eingabe auswerten und die eigene Figur sofort bewegen. */
  bewege(dt, ein) {
    const { G, ich } = this, p = ich.p, neu = this.staende.at(-1); if (!neu) return;
    const h = neu.figuren[ich.nr], bestaetigt = neu.ack >= this.aktionNr;
    Object.assign(p, { stufe: h.stufe, ult: h.ult, schutz: h.schutz, rAktiv: h.rAktiv, rMax: h.rMax || p.rMax, unten: h.unten, rettung: h.rettung, hp: h.hp });
    if (bestaetigt) Object.assign(p, { qCd: Math.max(0, h.qCd - (this.kopfzeit - neu.zeit)), qMax: h.qMax, qFrei: h.qFrei, rollen: h.rollen, rollLaden: h.rollLaden }); else p.qCd = Math.max(0, p.qCd - dt);
    p.zielX = ein.zielX ?? p.x + Math.cos(p.face) * 6; p.zielY = ein.zielY ?? p.y + Math.sin(p.face) * 6;
    p.angriff = h.angriff && h.angriff.t + this.kopfzeit - neu.zeit < h.angriff.dauer ? { ...h.angriff, t: h.angriff.t + this.kopfzeit - neu.zeit } : null;
    const geist = p.unten && p.hp <= 0, gelenkt = (p.hp <= 0 && !geist) || (ich.held.id === 'liss' && h.rAktiv > 0) || G.ergebnis; // Tausend Schnitte: der Gastgeber springt mit uns
    if (gelenkt) {
      Object.assign(p, { roll: 0, sprung: null, hoch: 0, mx: h.mx, my: h.my, face: h.face, x: damp(p.x, h.x, 22, dt), y: damp(p.y, h.y, 22, dt) });
      this.verlauf = []; this.fehler = { x: 0, y: 0 }; return;
    }
    if (geist) Object.assign(p, { roll: 0, sprung: null, hoch: 0, angriff: null });
    p.imFluss = !geist && !p.sprung && untergrund(G.T, p.x, p.y) === 'fluss';
    if (geist) bewegeGeist(G, dt, ein); else bewegeFigur(G, dt, ein);
    const weit = Math.hypot(this.fehler.x, this.fehler.y), k = weit > SPRUNG ? 1 : 1 - Math.exp(-9 * dt), dx = this.fehler.x * k, dy = this.fehler.y * k;
    p.x += dx; p.y += dy; this.summe.x += dx; this.summe.y += dy; this.fehler.x -= dx; this.fehler.y -= dy; if (!p.sprung && !geist) schiebeHeraus(G.T, p);
    this.verlauf.push({ zeit: this.jetzt, x: p.x, y: p.y, sx: this.summe.x, sy: this.summe.y, schnell: p.roll > 0 || !!p.sprung }); while (this.verlauf[0].zeit < this.jetzt - 1.5) this.verlauf.shift();
  }

  /** Tastendruck: Rolle und Sprung sofort zeigen, entscheiden wird der Gastgeber. */
  aktion(name, ein) {
    const { G, ich } = this; if (ich.p.hp <= 0 || G.ergebnis || !this.staende.length) return;
    const p = ich.p, druck = { x: ein.x, y: ein.y, zielX: clamp(ein.zielX ?? p.zielX, -ORT_MAX, ORT_MAX), zielY: clamp(ein.zielY ?? p.zielY, -ORT_MAX, ORT_MAX) }; p.zielX = druck.zielX; p.zielY = druck.zielY;
    if (name === 'rolle' ? !rolle(G, ein) : name === 'q' ? !ahneQ(G, ein) : p.ult < 100 || p.rAktiv > 0) return;
    if (name === 'rolle') { druck.x = Math.cos(p.rollA); druck.y = Math.sin(p.rollA); } // aus dem Stand zählt die Blickrichtung, und die kennt der Gastgeber nur verspätet
    this.druck = druck; this.zaehler[name]++; this.aktionNr = this.zaehler.nr + 1; this.sendeIn = 0; // sofort losschicken
  }

  /** Bytes für den Gastgeber oder null, wenn gerade keine fällig sind. */
  eingabe(dt, ein) {
    if ((this.sendeIn -= dt) > 0 || !this.staende.length) return null;
    this.sendeIn = EINGABE_TAKT; const { p } = this.ich, nr = ++this.zaehler.nr; this.gesendet.push({ nr, zeit: this.jetzt }); if (this.gesendet.length > 120) this.gesendet.shift();
    return schreibeEingabe({ ...this.zaehler, nr, druck: this.druck, x: ein.x, y: ein.y, zielt: ein.zielt, zielX: clamp(p.zielX, -ORT_MAX, ORT_MAX), zielY: clamp(p.zielY, -ORT_MAX, ORT_MAX) }, this.lauf);
  }

  // ---------------------------------------------------------------- Je Bild
  schritt(dt, ein) {
    this.jetzt += dt; const { G } = this; G.shake = Math.max(0, G.shake - dt * 1.9);
    if (!this.abstaende.length) return; // noch kein Abbild seit dem Start oder der letzten Pause
    this.stelleUhr(dt); this.bewege(dt, ein); this.zeigeWelt(dt);
    const verteile = (name, baue) => { const l = []; for (const [nid, d] of this.dinge[name]) { if (this.uhr >= d.ende || this.uhr - d.spur.at(-1).zeit > 0.6) { this.dinge[name].delete(nid); continue; } if (this.uhr >= d.seit) l.push(baue(d)); } G[name] = l; };
    verteile('gegner', (d) => this.gegner(d, dt)); verteile('schuesse', (d) => this.vor(d, this.uhr)); verteile('minen', (d) => this.vor(d, this.uhr));
    const bald = this.uhr + this.voraus, fluege = (d) => this.vor(d, bald); verteile('feindschuesse', fluege); verteile('warnungen', fluege); verteile('zonen', (d) => this.vor(d, d.spur.at(-1).feind ? bald : this.uhr));
    G.gitter.rebuild(G.gegner); this.loeseEin(); this.bewegeBeute(dt);
  }

  stelleUhr(dt) {
    const l = [...this.abstaende].sort((a, b) => b - a), schnell = l[Math.min(l.length - 1, 1)], langsam = l[Math.floor(l.length * 0.92)] ?? schnell;
    this.verzug = clamp(TAKT + 0.015 + (schnell - langsam), VERZUG_MIN, VERZUG_MAX);
    this.kopfzeit = schnell + this.jetzt; const soll = this.kopfzeit - this.verzug;
    this.uhr += dt; const ab = soll - this.uhr;
    if (this.neuStellen || Math.abs(ab) > 0.6) { this.uhr = soll; this.neuStellen = false; } else this.uhr += clamp(ab, -0.25 * dt, 0.25 * dt) + ab * Math.min(1, dt * 1.5);
    this.voraus = Math.min(VORAUS_MAX, this.verzug + this.latenz() / 1000); this.G.zeit = this.uhr;
  }

  /** Zwei Stände um den Zeitpunkt t und wie weit wir dazwischen sind; nach dem letzten geht es kurz geradeaus weiter. */
  um(spur, t) {
    let i = spur.length - 1; while (i > 0 && spur[i].zeit > t) i--;
    const a = spur[i], b = spur[i + 1]; if (b) return [a, b, clamp((t - a.zeit) / (b.zeit - a.zeit), 0, 1)];
    return i > 0 && t > a.zeit ? [spur[i - 1], a, 1 + Math.min(1.6, (t - a.zeit) / Math.max(TAKT, a.zeit - spur[i - 1].zeit))] : [a, a, 0];
  }

  gegner(d, dt) {
    const [a, b, k] = this.um(d.spur, this.uhr), weit = Math.hypot(b.x - a.x, b.y - a.y) > 4, q = weit ? b : a, jetzt = k >= 1 ? b : a;
    const e = (d.e ||= { nid: d.nid, auftritt: 0, vx: 0, vy: 0, face: jetzt.face, hp: 1 }), daten = GEGNER[jetzt.typ] || BOSSE[jetzt.typ];
    if (weit && k > 0) e.auftritt = 0; // abgehängte Gegner tauchen neu auf
    const clip = jetzt.clip; if (e.clip !== clip) { e.clip = clip; e.clipT = clip === 'move' ? (d.nid * 0.37) % 3 : 0; }
    Object.assign(e, { typ: jetzt.typ, elite: jetzt.elite, alpha: jetzt.alpha, schirm: jetzt.schirm, leben: jetzt.leben, frost: jetzt.frost, brennt: jetzt.brennt, gift: jetzt.gift, langsam: jetzt.langsam, blitz: jetzt.blitz, s: jetzt.s, r: daten.r * jetzt.s, masse: daten.masse * (jetzt.elite ? 5 : 1), farbe: daten.farbe, tief: clip === 'cast' && daten.verhalten === 'graebt', fliegt: !!daten.fliegt, x: weit ? q.x : lerp(a.x, b.x, k), y: weit ? q.y : lerp(a.y, b.y, k) });
    e.face = turnTo(e.face, jetzt.face, 14 * dt); e.auftritt = Math.min(1, e.auftritt + dt * 3); if (!e.frost) e.clipT += dt * (e.langsam ? 0.6 : 1);
    const w = this.G.boss; e.boss = !!w && w.nid === d.nid; if (e.boss) Object.assign(e, { s: 1, r: daten.r, clipT: w.clipT, hp: w.hp, maxHp: w.maxHp, wut: w.wut, tief: w.tief, name: daten.name, titel: daten.titel }), (this.G.boss = e);
    return e;
  }

  /** Dinge mit Geschwindigkeit fliegen von ihrem letzten Stand aus weiter, andere werden überblendet. */
  vor(d, t) {
    const n = d.spur.at(-1), e = (d.e ||= {});
    if (n.vx !== undefined && t > n.zeit) { const w = Math.min(0.5, t - n.zeit); return Object.assign(e, n, { x: n.x + n.vx * w, y: n.y + n.vy * w }); }
    const [a, b, k] = this.um(d.spur, t); Object.assign(e, b, { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
    if (n.t !== undefined) e.t = Math.max(0, n.t + t - n.zeit); // Alter läuft auch zwischen zwei Abbildern weiter
    return e;
  }

  zeigeWelt(dt) {
    const { G } = this, i = Math.max(0, this.staende.findLastIndex((q) => q.zeit <= this.uhr)), w = this.staende[i], b = this.staende[i + 1] ?? w, k = b === w ? 0 : clamp((this.uhr - w.zeit) / (b.zeit - w.zeit), 0, 1), seit = Math.max(0, this.uhr - w.zeit);
    Object.assign(G, { stageZeit: w.stageZeit + (w.boss || w.bossTot ? 0 : seit), xp: w.xp, kills: w.kills, staub: w.staub, erz: w.erz, jagd: w.jagd, riss: w.riss, zugabe: w.zugabe, adern: w.adern, welle: w.welle, bossTot: w.bossTot, siegIn: w.siegIn, altar: w.altar, auftrag: w.auftrag, portal: w.portal, ergebnis: w.ergebnis });
    G.rausch.n = w.rausch; G.rausch.best = w.rauschBest;
    G.boss = w.boss && { ...w.boss, clipT: w.boss.clipT + seit, name: BOSSE[w.boss.typ].name, titel: BOSSE[w.boss.typ].titel, farbe: BOSSE[w.boss.typ].farbe }; // die Figur dazu trägt gegner() nach
    if (G.stein && w.stein) Object.assign(G.stein, w.stein);
    G.spieler.forEach((s, nr) => {
      const a = w.figuren[nr], c = b.figuren[nr], p = s.p; Object.assign(s, { weg: a.weg, bluete: a.bluete, strahlen: a.strahlen, gerettet: a.gerettet, schildIn: a.schildIn, kraft: a.kraft });
      if (s !== this.ich) {
        const nah = Math.hypot(c.x - a.x, c.y - a.y) < 4;
        Object.assign(p, { x: nah ? lerp(a.x, c.x, k) : a.x, y: nah ? lerp(a.y, c.y, k) : a.y, mx: a.mx, my: a.my, face: turnTo(p.face, a.face, 16 * dt), hp: a.hp, stufe: a.stufe, ult: a.ult, schutz: a.schutz, unten: a.unten, rettung: a.rettung, imFluss: a.imFluss, rollen: a.rollen, rollLaden: a.rollLaden, qCd: Math.max(0, a.qCd - seit), qMax: a.qMax, rAktiv: a.rAktiv, rMax: a.rMax || 1, roll: Math.max(0, a.roll - seit), rollA: a.rollA ?? p.rollA });
        p.angriff = a.angriff && a.angriff.t + seit < a.angriff.dauer ? { ...a.angriff, t: a.angriff.t + seit } : null; p.sprung = a.sprung && { ...a.sprung, t: Math.min(a.sprung.dauer, a.sprung.t + seit) }; p.hoch = p.sprung ? Math.sin(Math.PI * (p.sprung.t / p.sprung.dauer)) * p.sprung.hoch : 0;
      }
      const gleich = a.klingen.length === c.klingen.length;
      s.klingen = a.klingen.map((q, j) => { const z = gleich ? c.klingen[j] : q; return { x: p.x + lerp(q.dx, z.dx, k), y: p.y + lerp(q.dy, z.dy, k), a: turnTo(q.a, z.a, 9 * k) }; });
      const wx = p.x - lerp(a.x, c.x, k), wy = p.y - lerp(a.y, c.y, k); // die eigene Figur ist dem Abbild voraus, ihre Begleiter ziehen mit
      s.lichter = a.lichter.map((q, j) => { const z = c.lichter[j] ?? q; return { x: lerp(q.x, z.x, k) + wx, y: lerp(q.y, z.y, k) + wy, a: q.a }; });
      s.begleiter = this.tier(s.begleiter, a.begleiter, c.begleiter, k, wx, wy, dt);
      if (s === this.ich) this.versatz = { x: wx, y: wy };
    });
  }

  /** Begleiter wie die Irrlichter: überblendet und mit der eigenen Figur nach vorn gezogen. `an` läuft hier selbst ab. */
  tier(alt, a, c, k, wx, wy, dt) {
    if (!a) return null; const z = c ?? a, nah = Math.hypot(z.x - a.x, z.y - a.y) < 4, an = a.an ? 0.34 : 0;
    return { ...a, x: (nah ? lerp(a.x, z.x, k) : a.x) + wx, y: (nah ? lerp(a.y, z.y, k) : a.y) + wy, face: turnTo(alt?.face ?? a.face, a.face, 14 * dt), an: Math.max(0, alt?.an > 0 ? alt.an - dt : an) };
  }

  // ---------------------------------------------------------------- Ereignisse und Beute, sobald ihre Zeit da ist
  loeseEin() {
    const { G, ich } = this, spaeter = [];
    for (const w of this.wartend) {
      if (w.zeit > this.uhr) { spaeter.push(w); continue; }
      if (w.beute) { this.nimmBeute(w.beute); continue; }
      const { e } = w; if (e.nr === ich.nr && e.t === 'rolle') continue; // haben wir schon gezeigt
      if (e.nr === ich.nr && AM_EIGENEN.has(e.t)) { e.x += this.versatz.x; e.y += this.versatz.y; }
      emit(G, e.t, e);
    }
    this.wartend = spaeter;
  }
  nimmBeute(liste) {
    for (const { was, nid, b } of liste) {
      if (was === 0) this.beute.set(nid, b); else if (was === 2) this.beute.delete(nid); else if (this.beute.has(nid)) this.beute.get(nid).zieht ||= 0.01;
    }
  }
  bewegeBeute(dt) {
    const l = [];
    for (const b of this.beute.values()) { if (b.da) continue; if (bewegeBeute(b, naechsteFigur(this.G, b.x, b.y), dt)) b.da = true; else l.push(b); } // angekommen: unsichtbar, bis der Gastgeber sie streicht
    this.G.beute = l;
  }
}
/** Diese Effekte hängen an der eigenen Figur und wandern deshalb mit ihr nach vorn. */
const AM_EIGENEN = new Set(['hieb', 'muendung', 'wirkt', 'heilung', 'autsch', 'spur', 'stufe']);
