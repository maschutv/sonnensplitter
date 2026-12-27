// Zählt über alle Läufe mit, was für Erfolge wichtig ist, und vergibt sie. Der Stand liegt im Spielstand (stand.taten, stand.erfolge).

import { ERFOLGE } from '../daten/erfolge.js';
import { HELDEN } from '../daten/helden.js';
import { TIER_MAX } from '../daten/begleiter.js';

export class Taten {
  constructor(stand) { this.stand = stand; this.G = null; this.kills = 0; this.buende = 0; }

  /** Einmal je Bild, solange G.ev noch gefüllt ist. Online zählt, was dieser Spieler sieht und tut. */
  zaehle(G) {
    const T = this.stand.taten; if (this.G !== G) { this.G = G; this.kills = 0; this.buende = 0; }
    T.kills += Math.max(0, G.kills - this.kills); this.kills = G.kills;
    const meine = G.frei ? [G.ich] : G.spieler, n = meine.reduce((s, q) => s + Object.keys(q.bund).length, 0); T.buende += Math.max(0, n - this.buende); this.buende = n;
    T.stufe = Math.max(T.stufe, G.p.stufe); T.rausch = Math.max(T.rausch, G.rausch.best);
    for (const e of G.ev) {
      if (e.t === 'tod') { if (e.elite) T.alphas++; } else if (e.t === 'bossTot') T.fuersten++; else if (e.t === 'erfuellt') T.auftraege++;
      else if (e.t === 'kraft' && (!G.frei || e.nr === G.ich.nr)) { T.sterne++; T.kraefte |= 1 << (e.art - 1); } else if (e.t === 'waechst' && e.stufe === TIER_MAX && (!G.frei || e.nr === G.ich.nr)) T.tiere |= 1 << (e.art - 1);
    }
  }

  /** Ein gewonnener Lauf mit diesen Helden. */
  sieg(helden, modus = {}) { this.stand.taten.pakte = Math.max(this.stand.taten.pakte, modus.pakte?.length ?? 0); for (const id of helden) this.stand.taten.sieger |= 1 << HELDEN.findIndex((h) => h.id === id); }

  /** Vergibt, was neu geschafft ist, samt Sonnenstaub für jeden Helden. Liefert die neuen Erfolge. */
  vergib() {
    const { stand } = this, neu = ERFOLGE.filter((e) => !stand.erfolge.includes(e.id) && e.wert(stand) >= e.ziel);
    for (const e of neu) { stand.erfolge.push(e.id); for (const id in stand.schrein) stand.schrein[id].staub += e.lohn; }
    return neu;
  }
}
