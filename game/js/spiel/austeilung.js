// Karten austeilen: Alle offenen Aufstiege werden gleichzeitig gewählt, jeder aus seiner eigenen Hand.
// Gilt für alle Spielformen; wer die Karten zeigt (dieser Bildschirm oder der eines Mitspielers), entscheidet `tu`.

import { angeboteFuer, nimmAngebot, naechsteKarte } from './aufstieg.js';
import { als } from './spieler.js';

export const offeneKarten = (s) => (s.weg ? 0 : s.startkarten + s.reliktOffen + s.stufenOffen + s.segenOffen);
let laufend = 0;

export class Austeilung {
  /** tu: { zeige(spieler, hand), genommen(spieler), fertig(spieler), alle() } */
  constructor(G, tu) {
    this.G = G; this.tu = tu;
    const wer = G.spieler.filter((s) => !s.weg); this.haende = new Map(wer.map((s) => [s.nr, null]));
    for (const s of wer) this.naechste(s);
  }

  naechste(s) {
    const art = naechsteKarte(s);
    if (art) return this.ziehe(s, art);
    this.haende.delete(s.nr); this.tu.fertig(s);
    if (!this.haende.size) this.tu.alle();
  }
  /** Eine Hand: { id, art, angebote, stufe, startkarten, neuMischen }. Die Kennung schützt vor Antworten auf eine alte Hand. */
  ziehe(s, art) {
    const hand = { id: ++laufend, art, angebote: als(this.G, s, () => angeboteFuer(this.G, art)), stufe: s.p.stufe - s.stufenOffen, startkarten: s.startkarten, neuMischen: s.neuMischen };
    this.haende.set(s.nr, hand); this.tu.zeige(s, hand);
  }

  hand(s, id) { const h = this.haende.get(s.nr); return h && (id === undefined || h.id === id) ? h : null; }
  nimm(s, i, id) {
    const a = this.hand(s, id)?.angebote[i]; if (!a) return;
    als(this.G, s, () => nimmAngebot(this.G, a)); this.tu.genommen(s); this.naechste(s);
  }
  mische(s, id) { const h = this.hand(s, id); if (!h || s.neuMischen <= 0) return; s.neuMischen--; this.ziehe(s, h.art); }
  /** Diese Hand und alle weiteren Karten zu Beginn dem Zufall überlassen. */
  auslosen(s, id) {
    let h = this.hand(s, id); if (!h) return;
    do { als(this.G, s, () => nimmAngebot(this.G, h.angebote[0])); h = { angebote: als(this.G, s, () => angeboteFuer(this.G, 'start')) }; } while (s.startkarten > 0 && naechsteKarte(s));
    this.tu.genommen(s); this.naechste(s);
  }
  /** Ein Spieler ist weg. */
  raus(s) { if (this.haende.delete(s.nr) && !this.haende.size) this.tu.alle(); }
}
