// Wohin es gerade geht: Ziele für den Wegweiser am Bildschirm, die Pfeile am Boden und die Karte.

import { AUFTRAEGE } from '../daten/auftraege.js';
import { KRAEFTE } from '../daten/kraefte.js';
import { BOSSE } from '../daten/gegner.js';
import { LOHN, PRUEFUNGEN } from '../daten/titanen.js';

const GOLD = '#ffd23a', NOT = '#ff5a4a';
export const NAH = 5; // Meter, ab denen kein Pfeil mehr nötig ist

function auftragsziel(A) {
  const D = AUFTRAEGE[A.art], heim = A.art === 'geleit' && A.an; // das Irrlicht ist bei uns: jetzt zählt der Weg
  return { x: heim ? A.zx : A.x, y: heim ? A.zy : A.y, name: heim ? D.heim : D.ziel, farbe: A.rest < 10 && !(A.keim && A.an) ? NOT : GOLD, eilig: A.rest < 10 && !(A.keim && A.an) };
}

/** Das Wichtigste zuerst: ein Mitspieler am Boden, dann das Tor, der Fürst, der Auftrag, der Altar, der Kristall. */
function hauptziel(G) {
  const freund = G.frei && G.spieler.find((s) => s !== G.ich && s.p.unten); if (freund) return { x: freund.p.x, y: freund.p.y, name: freund.name, farbe: '#7dff8a', eilig: true };
  if (G.portal) return { x: G.portal.x, y: G.portal.y, name: 'Sonnentor', farbe: GOLD };
  if (G.frei && G.boss) return { x: G.boss.x, y: G.boss.y, name: G.boss.name, farbe: NOT };
  if (G.auftrag) return auftragsziel(G.auftrag);
  if (G.altar) return { x: G.altar.x, y: G.altar.y, name: 'Sonnenaltar', farbe: GOLD };
  return G.stein && !G.siegIn ? { x: G.stein.x, y: G.stein.y, name: 'Kristall', farbe: GOLD } : null;
}

/** Wahl der Beute und Prüfsteine. immer: Name bleibt auch aus der Nähe stehen, leise: ohne Pfeile am Boden. */
function jagdziele(G) {
  const J = G.jagd, d = (q) => (q.x - G.ich.p.x) ** 2 + (q.y - G.ich.p.y) ** 2, nah = J.proben.reduce((a, q) => (!a || d(q) < d(a) ? q : a), null);
  return [...J.steine.map((q, i) => ({ id: `stein${i}`, x: q.x, y: q.y, name: BOSSE[q.typ].name, zusatz: LOHN[q.lohn].name, farbe: BOSSE[q.typ].farbe, immer: true, leise: true })),
    ...J.proben.map((q, i) => ({ id: `probe${i}`, x: q.x, y: q.y, name: PRUEFUNGEN[q.art].name, zusatz: `${PRUEFUNGEN[q.art].punkte} %`, farbe: PRUEFUNGEN[q.art].farbe, immer: true, leise: q !== nah }))];
}

/** [{ id, x, y, name, farbe, eilig, zusatz, immer, leise }]: das Hauptziel, Steine der Titanenjagd, der Nachtriss und eine liegende Sternschnuppe. */
export function ziele(G) {
  const l = [], h = hauptziel(G), stern = G.beute.find((b) => b.art === 'stern' && !b.zieht);
  if (h) l.push({ id: 'haupt', ...h });
  if (G.jagd) l.push(...jagdziele(G));
  if (G.riss) l.push({ id: 'riss', x: G.riss.x, y: G.riss.y, name: 'Nachtriss', zusatz: 'weiterkämpfen', farbe: '#c07aff', immer: true, leise: true });
  if (stern) { const k = KRAEFTE[stern.wert]; l.push({ id: 'stern', x: stern.x, y: stern.y, name: k.name, farbe: k.farbe }); }
  return l;
}
