// Stufenaufstieg: Angebote ziehen, Verbesserungen anwenden, Werte des Helden berechnen.

import { FAEHIGKEITEN, PASSIVE, DAUERHAFT, MAX_STUFE } from '../daten/ausbau.js';
import { BAUM, WEG_AB } from '../daten/baum.js';
import { REGELN } from '../daten/modi.js';

export const xpFuer = (stufe) => Math.round(5 + stufe * 4.2 + stufe ** 1.75 * 0.9);

/** Alle Werte aus Held, dauerhaften Käufen und Passiven. Wird nach jeder Änderung neu berechnet. */
export function berechneWerte(held, passive, gekauft = {}) {
  const S = { dmg: 1, cd: 1, area: 1, count: 0, speed: 1, hp: 1, regen: held.regen || 0, crit: 0.05 + (held.crit || 0), critDmg: 2, magnet: 1, armor: held.armor || 0, dur: 1, xp: 1, dash: 2, reroll: 2 };
  const plus = (stat, w) => { if (stat === 'cd') S.cd *= 1 - w; else S[stat] += w; };
  for (const k in gekauft) if (DAUERHAFT[k]) for (let i = 0; i < gekauft[k]; i++) plus(DAUERHAFT[k].stat, DAUERHAFT[k].wert);
  for (const k in passive) for (let i = 0; i < passive[k]; i++) { plus(PASSIVE[k].stat, PASSIVE[k].wert); if (PASSIVE[k].zusatz) plus(...PASSIVE[k].zusatz); }
  S.hp = Math.round(held.hp * S.hp);
  return S;
}

/** Werte eines Spielers samt Sonderregeln der Tagesprobe. */
export function werteFuer(G, s) {
  const S = berechneWerte(s.held, s.passive, s.gekauft);
  for (const id of G.modus.regeln || []) REGELN[id].werte?.(S);
  return S;
}

/** Welche Entwicklung ist bereit? Fähigkeit auf Höchststufe und passendes Passiv vorhanden. */
const evoBereit = (G, id) => G.faehigkeiten[id] >= MAX_STUFE && !G.evo[id] && (id === 'held' ? G.p.stufe >= 18 : G.passive[FAEHIGKEITEN[id]?.passiv]);
/** Q oder R steht an der Gabelung, und der Weg ist noch offen. */
const wegOffen = (G, ast) => G.faehigkeiten[ast] >= WEG_AB && !G.wege[ast];

/**
 * Zieht bis zu `n` Angebote aus dem Baum des Helden: { art: 'weg'|'evo'|'faehigkeit'|'passiv'|'gold'|'heilung', id, stufe }.
 * Eine offene Gabelung (beide Wege nebeneinander) und bereite Entwicklungen kommen immer zuerst.
 */
export function zieheAngebote(G, n = 3) {
  const out = [], B = BAUM[G.held.id], gabel = ['q', 'r'].find((ast) => wegOffen(G, ast));
  if (gabel) for (const weg of ['a', 'b']) out.push({ art: 'weg', id: gabel, weg, stufe: G.faehigkeiten[gabel] });
  for (const id in G.faehigkeiten) if (evoBereit(G, id) && out.length < n) out.push({ art: 'evo', id, stufe: MAX_STUFE });
  const topf = [], eigene = B.faehigkeiten.filter((id) => G.faehigkeiten[id]);
  const rein = (art, id, stufe, gewicht) => topf.push({ art, id, stufe, gewicht });
  for (const id in G.faehigkeiten) if (G.faehigkeiten[id] < MAX_STUFE && id !== gabel) rein('faehigkeit', id, G.faehigkeiten[id] + 1, id === 'q' || id === 'r' ? 1.5 : 2.2);
  for (const id in G.passive) if (G.passive[id] < MAX_STUFE) rein('passiv', id, G.passive[id] + 1, 1.4);
  for (const id of B.faehigkeiten) if (!G.faehigkeiten[id]) rein('faehigkeit', id, 1, eigene.length < 3 ? 2.8 : 1.2);
  for (const id of B.passive) if (!G.passive[id]) rein('passiv', id, 1, eigene.some((f) => FAEHIGKEITEN[f].passiv === id) ? 1.9 : 0.8); // eher anbieten, was eine Entwicklung öffnet
  while (out.length < n && topf.length) {
    let z = Math.random() * topf.reduce((s, t) => s + t.gewicht, 0), i = 0;
    while (i < topf.length - 1 && (z -= topf[i].gewicht) > 0) i++;
    const [t] = topf.splice(i, 1);
    out.push({ art: t.art, id: t.id, stufe: t.stufe });
  }
  if (out.length < n) out.push({ art: 'heilung', id: 'heilung', stufe: 0 });
  if (out.length < n) out.push({ art: 'gold', id: 'gold', stufe: 0 });
  return out;
}

/** Nimmt die nächste offene Karte eines Spielers vom Stapel: 'start' | 'stufe' | 'segen' | null. */
export function naechsteKarte(s) {
  for (const [feld, art] of [['startkarten', 'start'], ['stufenOffen', 'stufe'], ['segenOffen', 'segen']]) if (s[feld] > 0) { s[feld]--; return art; }
  return null;
}

export function nimmAngebot(G, a) {
  const p = G.p;
  if (a.art === 'evo') G.evo[a.id] = true;
  else if (a.art === 'weg') G.wege[a.id] = a.weg;
  else if (a.art === 'faehigkeit') G.faehigkeiten[a.id] = a.stufe;
  else if (a.art === 'passiv') {
    G.passive[a.id] = a.stufe;
    const alt = G.stats.hp;
    G.stats = werteFuer(G, G.ich);
    if (G.stats.hp > alt && !p.unten) p.hp += G.stats.hp - alt;
  } else if (a.art === 'heilung' && !p.unten) p.hp = Math.min(G.stats.hp, p.hp + G.stats.hp * 0.35);
  else if (a.art === 'gold') G.staub += 15;
}
