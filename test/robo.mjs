// Einfacher Spielautomat für Tests und Balance: weicht aus, sammelt, nutzt Fähigkeiten, wählt Karten.
import { createGame, update, naechsteWelt } from '../game/js/spiel/spiel.js';
import { angeboteFuer, nimmAngebot, naechsteKarte } from '../game/js/spiel/aufstieg.js';
import { rolle, wirkeQ, wirkeR } from '../game/js/spiel/held.js';
import { inWarnung } from '../game/js/spiel/kampf.js';
import { als } from '../game/js/spiel/spieler.js';

import { flussMitte, untergrund, FLUSS_BREITE } from '../game/js/spiel/gelaende.js';

const RANG = { weg: -1, relikt: 0, begleiter: Math.random(), evo: 0, bund: 0, faehigkeit: 1, passiv: 2, gold: 3, heilung: 4 };

/** Als Geist zum nächsten, der noch steht. */
function schwebe(G) {
  const { p } = G, z = G.spieler.filter((s) => s.p.hp > 0).map((s) => s.p).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], d = z && Math.hypot(z.x - p.x, z.y - p.y);
  return d > 1 ? { x: (z.x - p.x) / d, y: (z.y - p.y) / d } : null;
}

const nahe = (p, l) => l.reduce((a, b) => (Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a));

export function steuere(G) {
  const p = G.p; let x = 0, y = 0;
  const weg = (qx, qy, k, reich) => { const dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy) || 0.1; if (d < reich) { x += (dx / d) * k * (1 - d / reich); y += (dy / d) * k * (1 - d / reich); } };
  G.gitter.query(p.x, p.y, 6, (e) => e.typ !== 'erzader' && weg(e.x, e.y, e.boss ? 4 : 1.5, 5 + e.r));
  for (const s of G.feindschuesse) weg(s.x + s.vx * 0.25, s.y + s.vy * 0.25, 2.5, 2.6);
  let gefahr = false;
  for (const w of G.warnungen) if (inWarnung(w, p.x, p.y, 0.7)) { gefahr = w.dauer - w.t < 0.3; weg(w.x + Math.cos(w.a || 0) * 0.1, w.y + 0.05, 8, 12); }
  const freund = G.spieler.find((s) => s.p.unten)?.p; // Gefallene zuerst holen
  // Lava: Beute darin oder dahinter liegen lassen, zu Zielen am anderen Ufer über die Brücke
  const lava = G.welt.fluss.schaden > 0, ufer = (qx, qy) => Math.sign(qy - flussMitte(G.T, qx));
  let zx = null, zy = null, bd = 1e9;
  if (G.portal && (!G.beute.length || G.portal.t > 0 || G.zeit > (G.portal.robo ??= G.zeit + 8))) { zx = G.portal.x; zy = G.portal.y; }
  else if (!freund && G.beute.some((b) => b.art === 'stern')) { const b = G.beute.find((q) => q.art === 'stern'); zx = b.x; zy = b.y; }
  else if (G.auftrag && !freund) { const A = G.auftrag, a = A.art === 'geleit' ? 0 : G.zeit * 0.5, r = { schuetzen: 2.5, geleit: 1.2, pfaehle: 2.4, dieb: 0, ei: 3.2 }[A.art]; zx = A.x + Math.cos(a) * r; zy = A.y + Math.sin(a) * r; }
  else if (G.altar) { zx = G.altar.x + 1.6; zy = G.altar.y; }
  else if (freund) { zx = freund.x; zy = freund.y; }
  else if (G.jagd?.steine.length) ({ x: zx, y: zy } = G.jagd.steine[0]);
  else if (G.jagd?.proben.length && !G.jagd.laeuft.length && p.hp > G.stats.hp * 0.5) ({ x: zx, y: zy } = nahe(p, G.jagd.proben));
  else if (G.adern.length && !G.boss && Math.hypot(nahe(p, G.adern).x - p.x, nahe(p, G.adern).y - p.y) < 14) { const e = nahe(p, G.adern), w = Math.atan2(p.y - e.y, p.x - e.x); zx = e.x + Math.cos(w) * 1.6; zy = e.y + Math.sin(w) * 1.6; }
  else for (const b of G.beute) { if (lava && (ufer(b.x, b.y) !== ufer(p.x, p.y) || Math.abs(b.y - flussMitte(G.T, b.x)) < FLUSS_BREITE * 0.6)) continue; const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < bd) { bd = d; zx = b.x; zy = b.y; } }
  if (lava && zx !== null && ufer(zx, zy) !== ufer(p.x, p.y)) { const br = [...G.T.bruecken].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (Math.abs(p.x - br.x) > 1) { zx = br.x; zy = br.y + ufer(p.x, p.y) * 8; } else { zx = br.x; zy = br.y - ufer(p.x, p.y) * 9; } }
  if (zx !== null) { const d = Math.hypot(zx - p.x, zy - p.y) || 1; x += ((zx - p.x) / d) * 0.9; y += ((zy - p.y) / d) * 0.9; }
  const heim = G.stein ? 0.07 : 0.004; x -= p.x * heim; y -= p.y * heim; // beim Kristall bleiben
  // Hängt er an einem Hindernis, geht er eine Weile schräg daran vorbei
  const k = (p.robo ||= { x: p.x, y: p.y, t: G.zeit, umweg: 0, seite: 1 });
  if (G.zeit - k.t > 1) { if (Math.hypot(p.x - k.x, p.y - k.y) < 1.2 && zx !== null && Math.hypot(zx - p.x, zy - p.y) > 2) { k.umweg = G.zeit + 1.3; k.seite = -k.seite; } Object.assign(k, { x: p.x, y: p.y, t: G.zeit }); }
  if (G.zeit < k.umweg) { const q = x; x = x * 0.25 - y * k.seite; y = y * 0.25 + q * k.seite; }
  const l = Math.hypot(x, y); if (l > 0.05) { x /= l; y /= l; } else x = y = 0;
  if (lava && untergrund(G.T, p.x + x * 1.6, p.y + y * 1.6) === 'fluss') { const s = ufer(p.x, p.y); y = s * 0.8; x *= 0.6; }
  const z = G.gitter.nearest(p.x, p.y, 10), ein = { x, y, zielt: false, zielX: z ? z.x : p.x + 3, zielY: z ? z.y : p.y };
  if (gefahr || (p.hp < G.stats.hp * 0.35 && G.gitter.nearest(p.x, p.y, 1.2))) rolle(G, ein);
  if (z) { wirkeQ(G); if (G.gegner.length > 15 || G.boss) wirkeR(G); }
  return ein;
}

/** Ein ganzer Lauf ohne Bild. helden: Kennung oder Liste, ein Eintrag je Spieler. */
export function lauf(helden, { gekauft = {}, seed = 1, modus, maxZeit = 1500, dt = 1 / 30, proSchritt } = {}) {
  const G = createGame(helden, gekauft, seed, modus), welten = [];
  let t0 = 0;
  while (G.zeit < maxZeit) {
    waehleKarten(G);
    update(G, dt, G.spieler.map((s) => als(G, s, () => (s.p.hp > 0 ? steuere(G) : schwebe(G)))));
    proSchritt?.(G);
    G.ev.length = 0;
    if (G.ergebnis) {
      welten.push({ welt: G.welt.id, zeit: Math.round(G.zeit - t0), stufe: G.p.stufe, hp: Math.round(G.p.hp) + '/' + G.stats.hp, kills: G.kills, welle: G.welle, ende: G.ergebnis }); t0 = G.zeit;
      if (G.ergebnis !== 'welt') break;
      naechsteWelt(G);
    }
  }
  return { G, welten };
}

/** Nimmt immer die Karte mit dem höchsten Rang; an einer Gabelung den Weg `weg` ('a', 'b' oder ausgelost). */
export function waehleKarten(G, weg = Math.random() < 0.5 ? 'a' : 'b') {
  for (const s of G.spieler) for (let art; (art = naechsteKarte(s));) als(G, s, () => nimmAngebot(G, angeboteFuer(G, art).filter((a) => a.art !== 'weg' || a.weg === weg).sort((a, b) => RANG[a.art] - RANG[b.art] || b.stufe - a.stufe)[0]));
}
