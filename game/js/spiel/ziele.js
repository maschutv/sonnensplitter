// Wohin es gerade geht: Ziele für den Wegweiser am Bildschirm, die Pfeile am Boden und die Karte.

import { AUFTRAEGE } from '../daten/auftraege.js';
import { KRAEFTE } from '../daten/kraefte.js';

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

/** [{ id, x, y, name, farbe, eilig }]: das Hauptziel und eine liegende Sternschnuppe. */
export function ziele(G) {
  const l = [], h = hauptziel(G), stern = G.beute.find((b) => b.art === 'stern' && !b.zieht);
  if (h) l.push({ id: 'haupt', ...h });
  if (stern) { const k = KRAEFTE[stern.wert]; l.push({ id: 'stern', x: stern.x, y: stern.y, name: k.name, farbe: k.farbe }); }
  return l;
}
