// Wegweiser zum Ziel: am Bildrand, solange das Ziel außerhalb liegt, sonst über dem Ziel selbst.

import { neu } from './symbole.js';
import { blick } from '../spiel/spieler.js';
import { NAH } from '../spiel/ziele.js';

const SEITE = 110, OBEN = 200, UNTEN = 190, UEBER = 118; // Abstand zum Bildrand und über dem Ziel, in Pixeln
const ECKE = [270, 430], KASTEN = [350, 300]; // rechts oben: Karte, Zähler, Rausch; Mitte oben: Auftrag und Fürst (halbe Breite, Höhe)
const klemme = (w, a, b) => Math.max(a, Math.min(Math.max(a, b), w));

export class Wegweiser {
  constructor(feld) { this.feld = feld; this.marken = new Map(); }

  leere() { this.feld.replaceChildren(); this.marken.clear(); }

  marke(id) {
    let m = this.marken.get(id);
    if (!m) {
      const el = neu('div', `wegmarke ${id}`), spitze = neu('i', 'spitze'), weite = neu('b'), name = neu('span'); el.append(neu('i', 'puls'), spitze, weite, name); el.hidden = true; this.feld.append(el);
      this.marken.set(id, (m = { el, spitze, weite, name, alt: {} }));
    }
    return m;
  }

  /** ziele: Liste aus spiel/ziele.js; b: Bühne (Bildmaße, Kamera) */
  zeige(G, ziele, b) {
    const von = blick(G);
    for (const [id, m] of this.marken) if (!ziele.some((z) => z.id === id)) this.setze(m, 'da', false, (v) => { m.el.hidden = !v; });
    for (const z of ziele) {
      const m = this.marke(z.id), dx = z.x - von.x, dy = z.y - von.y, d = Math.hypot(dx, dy); this.setze(m, 'da', d > NAH, (v) => { m.el.hidden = !v; });
      if (d <= NAH) continue;
      const o = this.ort(b, z, dx, dy);
      m.el.style.translate = `${o.x.toFixed(1)}px ${o.y.toFixed(1)}px`; m.spitze.style.transform = `rotate(${o.a.toFixed(3)}rad)`;
      this.setze(m, 'hoch', Math.sin(o.a) < -0.35, (v) => m.el.classList.toggle('hoch', v)); // zeigt die Spitze nach oben, rutscht der Name darunter
      this.setze(m, 'weite', `${Math.round(d)} m`, (v) => { m.weite.textContent = v; }); this.setze(m, 'name', z.name, (v) => { m.name.textContent = v; });
      this.setze(m, 'farbe', z.farbe, (v) => m.el.style.setProperty('--weg', v)); this.setze(m, 'eilig', !!z.eilig, (v) => m.el.classList.toggle('eilig', v));
    }
  }

  /** Platz und Richtung der Spitze. Im Bild steht die Marke über dem Ziel und zeigt nach unten. */
  ort(b, z, dx, dy) {
    const links = SEITE, rechts = b.w - SEITE, unten = b.h - UNTEN, q = b.aufBild(z.x, 0, z.y), oben = q && Math.abs(q.x - b.w / 2) < KASTEN[0] ? KASTEN[1] : OBEN;
    if (q && q.x > links && q.x < rechts && q.y > oben + UEBER && q.y < b.h - 60) return { x: q.x, y: q.y - UEBER, a: Math.PI / 2 };
    const mx = b.w / 2, my = b.h / 2, vx = q ? q.x - mx : dx, vy = q ? q.y - my : dy, a = Math.atan2(vy, vx);
    const k = Math.min((rechts - mx) / Math.abs(Math.cos(a) || 1e-6), ((vy < 0 ? my - oben : unten - my)) / Math.abs(Math.sin(a) || 1e-6));
    let x = klemme(mx + Math.cos(a) * k, links, rechts), y = klemme(my + Math.sin(a) * k, oben, unten);
    if (y < ECKE[1]) x = Math.min(x, b.w - ECKE[0]);
    if (Math.abs(x - mx) < KASTEN[0]) y = Math.max(y, Math.min(KASTEN[1], my));
    return { x, y, a: q ? Math.atan2(q.y - y, q.x - x) : a };
  }

  /** Schreibt nur ins DOM, wenn sich der Wert geändert hat. */
  setze(m, k, wert, fn) { if (m.alt[k] !== wert) { m.alt[k] = wert; fn(wert); } }
}
