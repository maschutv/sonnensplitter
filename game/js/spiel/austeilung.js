// Karten austeilen: Jeder wählt aus seiner eigenen Hand. An einem PC öffnen sich alle Hände zugleich, online jede für sich.
// Gilt für alle Spielformen; wer die Karten zeigt (dieser Bildschirm oder der eines Mitspielers), entscheidet `tu`.

import { angeboteFuer, gleicheKarte, merkbar, nimmAngebot, naechsteKarte, verbannbar } from './aufstieg.js';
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
  /**
   * Eine Hand: { id, art, angebote, stufe, startkarten, neuMischen, merken, verbannen, gemerkt }. Die Kennung schützt vor Antworten
   * auf eine alte Hand. gemerkt: Nummer der Karte mit der Nadel; sie bleibt beim Mischen liegen oder kommt in der nächsten Hand wieder.
   */
  ziehe(s, art) {
    const hand = { id: ++laufend, art, angebote: als(this.G, s, () => angeboteFuer(this.G, art)), stufe: s.p.stufe - s.stufenOffen, startkarten: s.startkarten, neuMischen: s.neuMischen, gemerkt: null };
    if (hand.angebote.some((a) => gleicheKarte(a, s.gemerkt))) s.gemerkt = null; // liegt jetzt auf der Hand
    this.haende.set(s.nr, hand); this.zeige(s, hand);
  }
  zeige(s, hand) { Object.assign(hand, { merken: s.merken, verbannen: s.verbannen }); this.tu.zeige(s, hand); }

  hand(s, id) { const h = this.haende.get(s.nr); return h && (id === undefined || h.id === id) ? h : null; }
  nimm(s, i, id) {
    const h = this.hand(s, id), a = h?.angebote[i]; if (!a) return;
    if (h.gemerkt !== i) this.behalte(s, h);
    als(this.G, s, () => nimmAngebot(this.G, a)); this.tu.genommen(s); this.naechste(s);
  }
  /** Die Karte mit der Nadel für die nächste passende Hand zurücklegen. Erst jetzt kostet das Merken etwas. */
  behalte(s, h) { const a = h.angebote[h.gemerkt]; if (!a || s.merken <= 0) return; s.merken--; s.gemerkt = { art: a.art, id: a.id }; }
  mische(s, id) { const h = this.hand(s, id); if (!h || s.neuMischen <= 0) return; s.neuMischen--; this.behalte(s, h); this.ziehe(s, h.art); }
  /** Nadel setzen, versetzen oder abnehmen. */
  merke(s, i, id) {
    const h = this.hand(s, id), a = h?.angebote[i]; if (!a || s.merken <= 0 || !merkbar(a)) return;
    h.gemerkt = h.gemerkt === i ? null : i; this.zeige(s, h);
  }
  /** Diese Karte kommt im ganzen Lauf nicht mehr; an ihrer Stelle liegt sofort eine andere. */
  verbanne(s, i, id) {
    const h = this.hand(s, id), a = h?.angebote[i]; if (!a || s.verbannen <= 0 || !verbannbar(a) || h.angebote.length < 2) return;
    s.verbannen--; s.verbannt[a.id] = 1; const neu = als(this.G, s, () => angeboteFuer(this.G, h.art, 6)).find((b) => !h.angebote.some((c) => gleicheKarte(b, c)));
    h.angebote = neu ? h.angebote.with(i, neu) : h.angebote.toSpliced(i, 1); if (h.gemerkt === i) h.gemerkt = null; else if (!neu && h.gemerkt > i) h.gemerkt--;
    this.zeige(s, h);
  }
  /** Diese Hand und alle weiteren Karten zu Beginn dem Zufall überlassen. */
  auslosen(s, id) {
    let h = this.hand(s, id); if (!h) return;
    do { als(this.G, s, () => nimmAngebot(this.G, h.angebote[0])); h = { angebote: als(this.G, s, () => angeboteFuer(this.G, 'start')) }; } while (s.startkarten > 0 && naechsteKarte(s));
    this.tu.genommen(s); this.naechste(s);
  }
  /** Ein Spieler ist weg. */
  raus(s) { if (this.haende.delete(s.nr) && !this.haende.size) this.tu.alle(); }
}
