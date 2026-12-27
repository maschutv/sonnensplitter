// Der Gastgeber einer Online-Runde: verwaltet die Sitze, rechnet das Spiel und schickt jedem Gast sein Abbild.
//
// Gäste liefern nur Eingaben und Wünsche (Karte, Pause). Alles davon ist geprüft (nachrichten.js, abbild.js), und was
// daraus wird, entscheidet allein dieser Rechner.
//
// tu, von der Oberfläche: { raum(), beginne(G) -> Promise, los(), wahl(s, hand), wahlFertig(), wartet(nrn, steht),
//   pause(nr | null), abschnitt() -> Promise, ausbau(), verlassen(name), ende(sieg, abgebrochen) }

import { createGame, update, naechsteWelt, verlasse } from '../spiel/spiel.js';
import { Austeilung, kehreZurueck, offeneKarten } from '../spiel/austeilung.js';
import { rolle, wirkeQ, wirkeR } from '../spiel/held.js';
import { als } from '../spiel/spieler.js';
import { Beutebuch, TAKT, betrifft, liesEingabe, nummeriere, schreibeEreignisse, schreibeListen, schreibePunkte, schreibeWelt } from './abbild.js';
import { FASSUNG, SITZE, liesVomGast } from './nachrichten.js';

const STILL = { x: 0, y: 0 }, STUMM_S = 0.6, GEDULD_S = 0.15; // so lange gilt die letzte Eingabe eines verstummten Gastes; so lange darf ein Tastendruck auf seine Ausführung warten
const HALLO_MS = 10000, LADEN_MS = 12000, WAHL_S = 25, JE_STARTKARTE_S = 5, KARTE_S = 8, UNSINN_MAX = 20;
const NACHLAUF = { gefallen: 1.9, welt: 0.5, sieg: 2.2 };

export class Gastgeber {
  /** ich: { name, held, gekauft } */
  constructor(ich, modus, tu, neueLeitung) {
    this.tu = tu; this.neueLeitung = neueLeitung; this.modus = modus; this.sitze = [{ ...ich, leitung: null }]; this.zustand = 'raum'; // 'raum' | 'laedt' | 'spiel' | 'pause' | 'ende'
    this.einladung = null; this.G = null; this.laufNr = (Math.random() * 256) | 0; this.jetzt = 0; this.kennung = { n: 0 };
  }

  gaeste() { return this.sitze.filter((s) => s.leitung?.offen && !s.weg); }
  anAlle(o) { for (const s of this.gaeste()) s.leitung.sende(o); }

  // ---------------------------------------------------------------- Raum
  get frei() { return this.sitze.length < SITZE; }

  /** Neue Einladung; liefert den Code. Es gibt immer nur eine offene. */
  async lade() {
    this.verwirf(); if (!this.frei || this.zustand !== 'raum') throw new Error('Kein Platz frei.');
    const e = (this.einladung = { leitung: null }), l = (e.leitung = this.neueLeitung('gastgeber', { offen: () => this.angekommen(e), json: (o) => this.json(e, o), fest: () => l.ende('regel'), flink: (b) => this.eingabe(e, b), weg: () => this.verloren(e) }));
    return l.einladen((Math.random() * 65536) | 0);
  }
  async bestaetige(antwort) { if (!this.einladung) throw new Error('Erstelle zuerst eine Einladung.'); await this.einladung.leitung.annehmen(antwort); }
  verwirf() { this.einladung?.leitung?.ende(); this.einladung = null; }

  angekommen(e) { e.uhr = setTimeout(() => { if (!e.name) this.verloren(e); }, HALLO_MS); }
  begruesse(e, o) {
    if (e.name) return this.verstoss(e);
    clearTimeout(e.uhr); const grund = o.fassung !== FASSUNG ? 'fassung' : this.zustand !== 'raum' ? 'laeuft' : !this.frei ? 'voll' : null;
    if (grund) { e.leitung.sende({ t: 'abgelehnt', grund }); setTimeout(() => e.leitung.ende(), 500); if (this.einladung === e) this.einladung = null; this.tu.raum(grund); return; }
    Object.assign(e, { name: o.name, held: o.held, gekauft: o.gekauft, unsinn: 0 }); if (this.einladung === e) this.einladung = null;
    this.sitze.push(e); this.meldeRaum();
  }
  meldeRaum() {
    const sitze = this.sitze.map(({ name, held }) => ({ name, held }));
    this.sitze.forEach((s, du) => s.leitung?.sende({ t: 'raum', sitze, modus: this.modus, du })); this.tu.raum();
  }
  /** gekauft: Käufe dieses Helden im Sonnenschrein */
  waehleHeld(held, gekauft) { Object.assign(this.sitze[0], { held, gekauft }); this.meldeRaum(); }
  waehleModus(modus) { this.modus = modus; this.meldeRaum(); }

  /** Ein Gast hat die Verbindung verloren oder ist gegangen. */
  verloren(e) {
    clearTimeout(e.uhr); e.leitung.ende(); if (this.einladung === e) { this.einladung = null; this.tu.raum('verloren'); }
    const nr = this.sitze.indexOf(e); if (nr < 1 || e.weg) return;
    if (this.zustand === 'raum' || this.zustand === 'ende') { this.sitze.splice(nr, 1); if (this.zustand === 'raum') this.meldeRaum(); this.tu.verlassen(e.name); return; }
    e.weg = true; const s = this.G.spieler[nr]; verlasse(this.G, s); this.anAlle({ t: 'verlaesst', nr }); this.tu.verlassen(e.name);
    this.austeilung?.raus(s); this.fristen.delete(nr); if (this.zustand === 'pause' && this.pauseVon === nr) this.pause(null); if (this.zustand === 'laedt') this.pruefeGeladen();
  }
  verstoss(e) { if (++e.unsinn > UNSINN_MAX || !e.name) this.verloren(e); }

  // ---------------------------------------------------------------- Nachrichten der Gäste
  json(e, roh) {
    const o = liesVomGast(roh); if (!o) return this.verstoss(e);
    if (o.t === 'hallo') return this.begruesse(e, o);
    const nr = this.sitze.indexOf(e); if (nr < 1 || e.weg) return;
    const s = this.G?.spieler[nr];
    if (o.t === 'tschuess') this.verloren(e);
    else if (o.t === 'held') { if (this.zustand === 'raum') { Object.assign(e, { held: o.held, gekauft: o.gekauft }); this.meldeRaum(); } }
    else if (o.t === 'geladen') { if (this.zustand === 'laedt' && o.lauf === this.laufNr && o.abschnitt === this.G.abschnitt) { e.geladen = true; this.pruefeGeladen(); } }
    else if (o.t === 'pause') { if (o.an) this.pause(nr); else if (this.pauseVon === nr) this.pause(null); }
    else if (this.zustand === 'spiel' || this.zustand === 'pause') { if (o.t === 'karte') this.austeilung.nimm(s, o.i, o.hand); else if (o.t === 'mische') this.austeilung.mische(s, o.hand); else if (o.t === 'merke') this.austeilung.merke(s, o.i, o.hand); else if (o.t === 'verbanne') this.austeilung.verbanne(s, o.i, o.hand); else if (o.t === 'auslosen') this.austeilung.auslosen(s, o.hand); }
  }

  eingabe(e, bytes) {
    let o; try { o = liesEingabe(bytes); } catch { return this.verstoss(e); }
    if (e.weg || !this.G || o.lauf !== this.laufNr || o.abschnitt !== this.G.abschnitt || (e.ein && o.nr <= e.ein.nr)) return;
    // Zähler statt Tastendrücke: Auch wenn das Paket mit dem Druck verloren ging, zeigt das nächste ihn noch an
    for (const k of ['rolle', 'q', 'r']) if (o[k] !== (e.ein?.[k] ?? 0)) e.druck.set(k, { ein: o.druck, bis: this.jetzt + GEDULD_S });
    e.ein = o; e.seit = this.jetzt;
  }

  // ---------------------------------------------------------------- Lauf
  async starte() {
    if (this.zustand !== 'raum' && this.zustand !== 'ende') return;
    this.verwirf(); this.sitze = this.sitze.filter((s) => !s.weg); this.laufNr = (this.laufNr + 1) % 256;
    const seed = (Math.random() * 1e9) | 0, spieler = this.sitze.map(({ name, held, gekauft }) => ({ name, held, gekauft }));
    this.G = createGame(spieler.map((s) => s.held), this.sitze[0].gekauft, seed, this.modus, { spieler });
    this.austeilung = this.neueAusteilung();
    this.sitze.forEach((s, du) => s.leitung?.sende({ t: 'start', lauf: this.laufNr, seed, modus: this.modus, spieler, du }));
    await this.baueAuf(() => this.tu.beginne(this.G));
  }
  async weiterZiehen() { naechsteWelt(this.G); this.anAlle({ t: 'abschnitt', lauf: this.laufNr, nr: this.G.abschnitt }); await this.baueAuf(() => this.tu.abschnitt()); }

  /** Alle bauen die Welt auf; erst wenn jeder fertig ist (oder zu lange braucht), geht es los. */
  async baueAuf(eigenes) {
    this.zustand = 'laedt'; this.buch = new Beutebuch(); this.merk = []; this.sendeIn = 0; this.punkteIn = 0; this.nachlauf = 0; this.selbstGeladen = false; const lauf = this.laufNr;
    for (const s of this.sitze) Object.assign(s, { geladen: !s.leitung, ein: null, druck: new Map(), seit: 0 });
    clearTimeout(this.ladeUhr); this.ladeUhr = setTimeout(() => { for (const s of this.sitze) s.geladen = true; this.pruefeGeladen(); }, LADEN_MS);
    await eigenes(); if (lauf === this.laufNr) { this.selbstGeladen = true; this.pruefeGeladen(); }
  }
  pruefeGeladen() {
    if (this.zustand !== 'laedt' || !this.selbstGeladen || !this.sitze.every((s) => s.geladen || s.weg)) return;
    clearTimeout(this.ladeUhr); this.zustand = 'spiel'; this.anAlle({ t: 'los' }); this.tu.los();
  }

  /** Einmal je Bild, auch in Pausen (für Fristen). eingabe: die des Gastgebers. */
  schritt(dt, eingabe) {
    this.jetzt += dt; if (this.zustand === 'spiel' || this.zustand === 'pause') this.pruefeFristen(dt);
    if (this.zustand !== 'spiel') return;
    const stand = this.steht; this.pruefeWahl(); if (this.steht) { if (!stand) { this.sendeIn = 0; this.sende(0); } return; } // letzter Stand vor dem Stillstand
    const { G } = this, eingaben = this.sitze.map((s, i) => (i === 0 ? eingabe : this.vonGast(s, G.spieler[i])));
    update(G, dt, eingaben); this.sende(dt);
    if (G.ergebnis) { if ((this.nachlauf += dt) >= NACHLAUF[G.ergebnis]) { if (G.ergebnis === 'welt') this.weiterZiehen(); else this.beende(G.ergebnis === 'sieg'); } }
  }
  /** Wendet Tastendrücke eines Gastes an und liefert seine Laufrichtung. */
  vonGast(e, s) {
    if (e.weg || !e.ein) return STILL; if (s.waehlt) { e.druck.clear(); return STILL; }
    for (const [k, { ein, bis }] of e.druck) als(this.G, s, () => {
      const { p } = s; p.zielX = ein.zielX; p.zielY = ein.zielY;
      if ((k === 'rolle' ? rolle(this.G, ein) : k === 'q' ? wirkeQ(this.G, ein) : wirkeR(this.G)) || this.jetzt >= bis) e.druck.delete(k); // noch mitten im letzten Sprung: gleich noch einmal
    });
    return this.jetzt - e.seit > STUMM_S ? { ...e.ein, x: 0, y: 0 } : e.ein;
  }
  /** Tastendruck des Gastgebers selbst. */
  aktion(name, ein) { const s = this.G.spieler[0]; if (this.zustand !== 'spiel' || s.waehlt || s.p.hp <= 0) return; als(this.G, s, () => { if (name === 'rolle') rolle(this.G, ein); else if (name === 'q') wirkeQ(this.G, ein); else wirkeR(this.G); }); }

  sende(dt) {
    const { G } = this; for (const e of G.ev) if (e.t !== 'welt') this.merk.push({ e, zeit: G.zeit });
    if ((this.sendeIn -= dt) > 0) return;
    this.sendeIn = Math.max(0, this.sendeIn + TAKT); nummeriere(G, this.kennung);
    const lauf = { nr: this.laufNr, abschnitt: G.abschnitt, zeit: G.zeit }, beute = this.buch.schreibe(G.beute, lauf), karte = (this.punkteIn -= TAKT) <= 0; if (karte) this.punkteIn = 0.25;
    this.sitze.forEach((e, i) => {
      if (i === 0 || e.weg) return; const s = G.spieler[i], l = e.leitung, ereignisse = schreibeEreignisse(this.merk, lauf, s);
      l.sendeFlink(schreibeWelt(G, lauf, { nr: e.ein?.nr ?? 0, seit: this.jetzt - e.seit })); for (const b of schreibeListen(G, lauf, s.p)) l.sendeFlink(b); for (const b of ereignisse.flink) l.sendeFlink(b);
      for (const b of [...beute, ...ereignisse.fest]) l.sendeFest(b); if (karte) l.sendeFlink(schreibePunkte(G, lauf, s.p));
    });
    this.merk = [];
  }
  /** Was der Gastgeber selbst sieht und hört. */
  get ereignisse() { return this.G.ev.filter((e) => betrifft(e, this.G.spieler[0])); }

  // ---------------------------------------------------------------- Kartenwahl
  // Jeder wählt für sich: Seine Figur steht so lange geschützt da, die anderen spielen weiter. Nur wenn niemand mehr
  // spielen könnte oder alle ihre Ausrüstung vor dem Aufbruch wählen, steht die Welt still (`steht`).
  neueAusteilung() {
    this.fristen = new Map(); this.steht = false; this.gemeldet = '';
    return new Austeilung(this.G, {
      zeige: (s, hand) => {
        const rest = Math.max(this.fristen.get(s.nr) ?? WAHL_S + hand.startkarten * JE_STARTKARTE_S, KARTE_S); this.fristen.set(s.nr, rest);
        if (s.nr === 0) this.tu.wahl(s, { ...hand, rest }); else this.sitze[s.nr].leitung.sende({ t: 'hand', hand: hand.id, art: hand.art, angebote: hand.angebote, startkarten: hand.startkarten, stufe: Math.max(0, hand.stufe), neuMischen: hand.neuMischen, merken: hand.merken, verbannen: hand.verbannen, gemerkt: hand.gemerkt, rest });
      },
      genommen: (s) => { this.anAlle({ t: 'ausbau', nr: s.nr, faehigkeiten: s.faehigkeiten, wege: s.wege, passive: s.passive, evo: s.evo, bund: s.bund, relikte: s.relikte }); if (s.nr === 0) this.tu.ausbau(); },
      fertig: (s) => { this.fristen.delete(s.nr); kehreZurueck(this.G, s); if (s.nr === 0) this.tu.wahlFertig(); else this.sitze[s.nr].leitung.sende({ t: 'fertig' }); },
      alle() {},
    }, []);
  }
  /** Öffnet fällige Hände und sagt allen, wer gerade wählt. */
  pruefeWahl() {
    const { G, austeilung: a } = this;
    if (!G.ergebnis) for (const s of G.spieler) if (!s.waehlt && offeneKarten(s) && s.p.roll <= 0 && !s.p.sprung) a.dazu(s);
    const lebend = G.spieler.filter((s) => s.p.hp > 0); this.steht = !G.ergebnis && a.haende.size > 0 && (lebend.every((s) => s.waehlt) || [...a.haende.values()].some((h) => h.art === 'start'));
    const nrn = [...a.haende.keys()], neu = `${this.steht} ${nrn}`; if (neu === this.gemeldet) return;
    this.gemeldet = neu; this.anAlle({ t: 'wartet', nrn, steht: this.steht }); this.tu.wartet(nrn, this.steht);
  }
  /** Wer zu lange braucht, bekommt zufällige Karten. */
  pruefeFristen(dt) {
    for (const [nr, rest] of [...this.fristen]) { this.fristen.set(nr, rest - dt); if (rest - dt > 0) continue; const s = this.G.spieler[nr]; for (let i = 0; i < 60 && this.austeilung.hand(s); i++) this.austeilung.auslosen(s); }
  }

  // ---------------------------------------------------------------- Pause und Ende
  /** Hält das Spiel für alle an; weiter geht es durch den, der angehalten hat, oder durch den Gastgeber. */
  pause(nr) {
    if (nr !== null) { if (this.zustand !== 'spiel' || this.G.ergebnis) return; this.zustand = 'pause'; this.pauseVon = nr; } else { if (this.zustand !== 'pause') return; this.zustand = 'spiel'; this.pauseVon = null; }
    this.anAlle({ t: 'pause', von: nr }); this.tu.pause(nr);
  }
  beende(sieg, abgebrochen = false) {
    if (this.zustand === 'ende' || !this.G) return; const { G } = this; this.zustand = 'ende'; this.fristen.clear(); sieg ||= G.siegZeit !== null; if (abgebrochen) G.ergebnis = sieg ? 'sieg' : 'gefallen';
    if (abgebrochen) this.sende(1); // letzter Stand, damit die Bilanz der Gäste stimmt
    this.anAlle({ t: 'ende', sieg, abgebrochen, quellen: G.quellen, schaden: G.spieler.map((s) => s.schaden), rausch: G.rausch.best, stufe: G.p.stufe, siegZeit: G.siegZeit }); this.tu.ende(sieg, abgebrochen);
  }
  zumRaum() { this.sitze = this.sitze.filter((s) => !s.weg); this.zustand = 'raum'; this.G = null; this.anAlle({ t: 'zumRaum' }); this.meldeRaum(); }
  schliesse() { clearTimeout(this.ladeUhr); this.anAlle({ t: 'tschuess' }); this.verwirf(); const l = this.sitze.map((s) => s.leitung).filter(Boolean); this.sitze.forEach((s) => { s.weg = true; }); setTimeout(() => l.forEach((q) => q.ende()), 200); }
}
