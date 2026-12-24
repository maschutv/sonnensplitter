// Räumliches Gitter für schnelle Nachbarschaftsabfragen (Treffer, Abstand halten, Zielsuche).

const CELL = 2.5;
const key = (cx, cy) => (cx + 500) * 1000 + cy + 500;

export class Gitter {
  constructor() { this.cells = new Map(); this.maxR = 0; }

  rebuild(items) {
    for (const b of this.cells.values()) b.length = 0;
    this.maxR = 0;
    for (const e of items) if (!e.dead && !e.tief) this.insert(e); // Eingegrabene sind nicht zu treffen
  }

  insert(e) {
    const k = key(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    let b = this.cells.get(k);
    if (!b) this.cells.set(k, (b = []));
    b.push(e);
    if (e.r > this.maxR) this.maxR = e.r;
  }

  /** Ruft cb(e, abstand²) für jedes lebende Objekt auf, dessen Kreis den Kreis (x, y, r) berührt. */
  query(x, y, r, cb) {
    const R = r + this.maxR;
    const x1 = Math.floor((x + R) / CELL), y1 = Math.floor((y + R) / CELL);
    for (let cx = Math.floor((x - R) / CELL); cx <= x1; cx++) {
      for (let cy = Math.floor((y - R) / CELL); cy <= y1; cy++) {
        const b = this.cells.get(key(cx, cy));
        if (!b) continue;
        for (let i = 0; i < b.length; i++) {
          const e = b[i];
          if (e.dead) continue;
          const dx = e.x - x, dy = e.y - y, d2 = dx * dx + dy * dy, rr = r + e.r;
          if (d2 <= rr * rr) cb(e, d2);
        }
      }
    }
  }

  nearest(x, y, maxR, skip) {
    let best = null, bd = Infinity;
    this.query(x, y, maxR, (e, d2) => { if (d2 < bd && !(skip && skip.has(e))) { bd = d2; best = e; } });
    return best;
  }
}
