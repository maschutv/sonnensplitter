// Karten austeilen: Jeder wählt aus seiner eigenen Hand. An einem PC öffnen sich alle Hände zugleich, online jede für sich.
// Gilt für alle Spielformen; wer die Karten zeigt (dieser Bildschirm oder der eines Mitspielers), entscheidet `tu`.

import { angeboteFuer, nimmAngebot, naechsteKarte } from './aufstieg.js';
import { als } from './spieler.js';
import { emit } from './kampf.js';

export const offeneKarten = (s) => (s.weg ? 0 : s.startkarten + s.eiOffen + s.reliktOffen + s.stufenOffen + s.segenOffen);
let laufend = 0;

/** Die Figur bleibt geschützt stehen, solange ihr Spieler wählt. */
function trittZurueck(G, s) { s.waehlt = true; s.wahlSeit = G.zeit; Object.assign(s.p, { vx: 0, vy: 0, mx: 0, my: 0, angriff: null }); }
const PLATZ = 5, SCHONZEIT = 1.5, KURZ = 0.4;
/** Zurück im Spiel: Wer inzwischen herangekommen ist, wird weggeschoben, denn das eigene Bild stand still. */
export function kehreZurueck(G, s) {
  s.waehlt = false; const { p } = s; if (p.hp <= 0) return;
  if (G.zeit - s.wahlSeit < KURZ) { p.schutz = Math.max(p.schutz, 0.6); return; } // die Welt stand die meiste Zeit mit still
  p.schutz = Math.max(p.schutz, SCHONZEIT);
  for (const e of G.gegner) { const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1; if (!e.boss && d < PLATZ) { e.vx += (dx / d) * 14 / e.masse; e.vy += (dy / d) * 14 / e.masse; } }
  emit(G, 'platzer', { x: p.x, y: p.y, r: 2.6, farbe: '#ffe27a' });
}

export class Austeilung {
  /** tu: { zeige(spieler, hand), genommen(spieler), fertig(spieler), alle() }; wer: wessen Hände sich sofort öffnen */
  constructor(G, tu, wer = G.spieler.filter((s) => !s.weg)) {
    this.G = G; this.tu = tu; this.haende = new Map(wer.map((s) => [s.nr, null]));
    for (const s of wer) this.naechste(s);
  }
  /** Öffnet die Hand eines Spielers, während die anderen weiterspielen. */
  dazu(s) { trittZurueck(this.G, s); this.haende.set(s.nr, null); this.naechste(s); }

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
