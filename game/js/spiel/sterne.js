// Sternschnuppen: Ab und zu fällt eine in der Nähe herunter. Wer sie holt, bekommt kurz eine Sternenkraft.
// s.kraft: { art (Nummer in KRAEFTE), t (Rest), takt } oder null.

import { rnd, TAU } from '../core/util.js';
import { KRAEFTE, hatKraft } from '../daten/kraefte.js';
import { emit, haerte, flaeche, spaeter, stelle, wucht } from './kampf.js';
import { anker } from './spieler.js';

export const ERSTER_STERN = 40;
const FALL = 1.4, LIEGT = 28;

/** Läuft je Schritt: lässt Sternschnuppen fallen und liegen gebliebene verglühen. */
export function sternschnuppen(G, dt) {
  for (const b of G.beute) if (b.art === 'stern' && !b.zieht && b.t > LIEGT) b.weg = true;
  if (G.bossTot || (G.sternTakt -= dt) > 0) return;
  G.sternTakt = rnd(44, 60);
  if (!G.sternTopf?.length) G.sternTopf = KRAEFTE.map((_, i) => i).slice(1); // erst alle vier, dann von vorn
  const [art] = G.sternTopf.splice((Math.random() * G.sternTopf.length) | 0, 1), { x, y } = stelle(G, anker(G), rnd(7, 10)), { farbe } = KRAEFTE[art];
  emit(G, 'stern', { x, y, dauer: FALL, farbe }); emit(G, 'ansage', { text: 'Eine Sternschnuppe fällt', art: 'altar' });
  spaeter(G, FALL, (g) => {
    flaeche(g, x, y, 3.5, 90 * haerte(g, 'hp'), { src: 'stern', farbe, kick: 16, weg: true }); emit(g, 'beben', { x, y, r: 3.5, farbe }); wucht(g, 0, 0.25);
    g.beute.push({ art: 'stern', wert: art, x, y, vx: 0, vy: 0, t: 0 });
  });
}

/** Der Spieler G.ich nimmt die Sternschnuppe mit der Kraft `art` auf. */
export function gibKraft(G, art) {
  const { p } = G, K = KRAEFTE[art]; G.ich.kraft = { art, t: K.dauer, takt: 0 };
  emit(G, 'kraft', { x: p.x, y: p.y, art, farbe: K.farbe }); wucht(G, 0.08, 0.5);
  if (K.id === 'stille') G.feindschuesse = [];
}

/** Läuft je Schritt im Namen des Spielers G.ich. */
export function wirkeKraft(G, dt) {
  const s = G.ich, k = s.kraft; if (!k) return;
  const { p } = s, staerke = 1 + p.stufe * 0.09;
  if ((k.t -= dt) <= 0) { s.kraft = null; p.schutz = Math.max(p.schutz, 0.8); return; } // kurz Zeit, sich in Sicherheit zu bringen
  if (hatKraft(s, 'riese')) p.schutz = Math.max(p.schutz, 0.2);
  if ((k.takt -= dt) > 0) return;
  if (hatKraft(s, 'riese')) { k.takt = 0.25; flaeche(G, p.x, p.y, 2.5, 32 * staerke, { src: 'stern', farbe: '#ffd23a', kick: 15, weg: true }); } else if (hatKraft(s, 'stille')) {
    k.takt = 0.2; for (const e of G.gegner) if (!e.boss) e.frost = Math.max(e.frost, 0.35);
  } else if (hatKraft(s, 'regen')) {
    k.takt = 0.17; const l = []; G.gitter.query(p.x, p.y, 13, (e) => l.push(e));
    const z = l.length ? l[(Math.random() * l.length) | 0] : { x: p.x + Math.cos(rnd(0, TAU)) * 6, y: p.y + Math.sin(rnd(0, TAU)) * 6 };
    emit(G, 'einschlag', { x: z.x, y: z.y, farbe: '#c79bff' }); flaeche(G, z.x, z.y, 1.9, 52 * staerke, { src: 'stern', farbe: '#d8b8ff', kick: 7, weg: true });
  } else k.takt = 1;
}
