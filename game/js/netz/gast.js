// Ein Gast in einer Online-Runde: schickt Eingaben und Wünsche, zeigt, was der Gastgeber schickt.
//
// tu, von der Oberfläche: { raum(), beginne(G) -> Promise, los(), wahl(s, hand), wahlFertig(), wartet(nrn, steht),
//   pause(nr | null), abschnitt() -> Promise, ausbau(), verlassen(name), ende(sieg, abgebrochen), getrennt(grund) }

import { Spiegel } from './spiegel.js';
import { FASSUNG, liesVomGastgeber } from './nachrichten.js';

const UNSINN_MAX = 20;

export class Gast {
  /** ich: { name, held, gekauft } */
  constructor(ich, tu, neueLeitung) {
    this.ich = ich; this.tu = tu; this.zustand = 'sucht'; this.sitze = []; this.du = 0; this.modus = null; this.spiegel = null; this.steht = false; this.unsinn = 0; // 'sucht' | 'raum' | 'laedt' | 'spiel' | 'pause' | 'ende'
    this.leitung = neueLeitung('gast', { offen: () => this.leitung.sende({ t: 'hallo', fassung: FASSUNG, ...this.ich }), json: (o) => this.json(o), fest: (b) => this.bytes(b), flink: (b) => this.bytes(b), weg: (grund) => this.trenne(grund) });
  }
  get G() { return this.spiegel?.G ?? null; }

  /** Liefert den Antwortcode, den der Gastgeber braucht. */
  beitreten(code) { return this.leitung.beitreten(code); }
  /** gekauft: Käufe dieses Helden im Sonnenschrein */
  waehleHeld(held, gekauft) { Object.assign(this.ich, { held, gekauft }); this.leitung.sende({ t: 'held', held, gekauft }); }

  trenne(grund) { if (this.zustand === 'getrennt') return; this.zustand = 'getrennt'; this.leitung.ende(); this.tu.getrennt(grund); }
  schliesse() { if (this.zustand === 'getrennt') return; this.zustand = 'getrennt'; this.leitung.sende({ t: 'tschuess' }); setTimeout(() => this.leitung.ende(), 200); }
  verstoss() { if (++this.unsinn > UNSINN_MAX) this.trenne('regel'); }

  bytes(b) { if (!this.spiegel || this.zustand === 'getrennt') return; try { this.spiegel.empfange(b); } catch (e) { if (!(e instanceof RangeError || e instanceof TypeError)) throw e; this.verstoss(); } }

  json(roh) {
    if (this.zustand === 'getrennt') return;
    const o = liesVomGastgeber(roh); if (!o) return this.verstoss();
    const { G } = this;
    switch (o.t) {
      case 'abgelehnt': return this.trenne(o.grund);
      case 'tschuess': return this.trenne('zu');
      case 'raum': if (o.du >= o.sitze.length) return this.verstoss(); Object.assign(this, { sitze: o.sitze, modus: o.modus, du: o.du }); if (this.zustand === 'sucht') this.zustand = 'raum'; return this.tu.raum();
      case 'start': return this.starte(o);
      default:
    }
    if (!G) return this.verstoss();
    switch (o.t) {
      case 'abschnitt': if (o.lauf !== this.spiegel.lauf.nr || o.nr !== G.abschnitt + 1) return this.verstoss(); this.spiegel.naechsterAbschnitt(); return this.lade(() => this.tu.abschnitt());
      case 'los': if (this.zustand !== 'laedt') return; this.zustand = 'spiel'; this.steht = false; this.spiegel.weiter(); return this.tu.los();
      case 'ausbau': this.spiegel.ausbau(o); if (o.nr === this.du) this.tu.ausbau(); return;
      case 'hand': { const s = G.spieler[this.du]; s.p.stufe = Math.max(s.p.stufe, o.stufe); s.neuMischen = o.neuMischen; return this.tu.wahl(s, { ...o, id: o.hand }); }
      case 'fertig': this.spiegel.kehreZurueck(); return this.tu.wahlFertig();
      case 'wartet': for (const s of G.spieler) s.waehlt = o.nrn.includes(s.nr); if (this.steht && !o.steht) this.spiegel.weiter(); this.steht = o.steht; return this.tu.wartet(o.nrn.filter((n) => n < G.spieler.length), o.steht);
      case 'pause': this.zustand = o.von === null ? 'spiel' : 'pause'; if (o.von === null) this.spiegel.weiter(); return this.tu.pause(o.von);
      case 'verlaesst': { const s = G.spieler[o.nr]; if (!s || o.nr === this.du) return this.verstoss(); s.weg = true; return this.tu.verlassen(s.name); }
      case 'ende': { this.zustand = 'ende'; const w = this.spiegel.staende.at(-1); if (w) Object.assign(G, { zeit: w.zeit, kills: w.kills, staub: w.staub, erz: w.erz, welle: w.welle, zugabe: w.zugabe }); G.siegZeit = o.siegZeit; G.quellen = o.quellen; G.schaden = o.schaden.reduce((a, b) => a + b, 0); G.spieler.forEach((s, i) => { s.schaden = o.schaden[i] ?? 0; }); G.rausch.best = o.rausch; return this.tu.ende(o.sieg, o.abgebrochen); }
      case 'zumRaum': this.zustand = 'raum'; this.spiegel = null; return; // die neue Sitzordnung folgt sofort
      default:
    }
  }

  async starte(o) {
    if (o.du >= o.spieler.length) return this.verstoss();
    this.modus = o.modus; this.du = o.du; this.spiegel = new Spiegel(o, () => this.leitung.latenz);
    await this.lade(() => this.tu.beginne(this.G));
  }
  async lade(eigenes) {
    this.zustand = 'laedt'; const { spiegel } = this; await eigenes();
    if (this.spiegel === spiegel && this.zustand === 'laedt') this.leitung.sende({ t: 'geladen', lauf: spiegel.lauf.nr, abschnitt: spiegel.lauf.abschnitt });
  }

  /** Läuft auch während der eigenen Kartenwahl weiter, damit das Bild danach sofort stimmt. */
  schritt(dt, ein) {
    if (this.zustand !== 'spiel' || this.steht) return;
    this.spiegel.schritt(dt, ein); const b = this.spiegel.eingabe(dt, ein); if (b) this.leitung.sendeFlink(b);
  }
  aktion(name, ein) { if (this.zustand === 'spiel' && !this.steht && !this.G.ich.waehlt) this.spiegel.aktion(name, ein); }
  get ereignisse() { return this.G.ev; }

  // ---------------------------------------------------------------- Wünsche
  karte(hand, i) { this.leitung.sende({ t: 'karte', hand: hand.id, i }); }
  mische(hand) { this.leitung.sende({ t: 'mische', hand: hand.id }); }
  merke(hand, i) { this.leitung.sende({ t: 'merke', hand: hand.id, i }); }
  verbanne(hand, i) { this.leitung.sende({ t: 'verbanne', hand: hand.id, i }); }
  auslosen(hand) { this.leitung.sende({ t: 'auslosen', hand: hand.id }); }
  pause(an) { this.leitung.sende({ t: 'pause', an }); }
}
