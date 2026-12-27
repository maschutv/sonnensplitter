// Stufenaufstieg: Angebote ziehen, Verbesserungen anwenden, Werte des Helden berechnen.

import { FAEHIGKEITEN, PASSIVE, DAUERHAFT, MAX_STUFE } from '../daten/ausbau.js';
import { BAUM, WEG_AB } from '../daten/baum.js';
import { REGELN } from '../daten/modi.js';
import { RELIKTE } from '../daten/relikte.js';
import { BUENDE, BUND_AB, buendeVon } from '../daten/buende.js';
import { BEGLEITER, nummerVon } from '../daten/begleiter.js';
import { gibBegleiter } from './begleiter.js';

/** Erfahrung bis zur nächsten Stufe. In einem Level kommt man auf etwa zwölf Stufen; mehr Kraft geben die Relikte aus Aufträgen. */
export const xpFuer = (stufe) => Math.round(20 + stufe * 42 + stufe ** 2 * 6);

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
  for (const id in s.relikte) RELIKTE[id].werte?.(S);
  for (const id of G.modus.regeln || []) REGELN[id].werte?.(S);
  return S;
}

export const gleicheKarte = (a, b) => !!a && !!b && a.art === b.art && a.id === b.id && a.weg === b.weg;
/** Nur gewöhnliche Karten lassen sich merken oder verbannen; was jeder Held von Anfang an hat, lässt sich nicht verbannen. */
export const merkbar = (a) => ['faehigkeit', 'passiv', 'relikt'].includes(a.art);
export const verbannbar = (a) => merkbar(a) && !['held', 'q', 'r'].includes(a.id);

/** Ab dieser Stufe entwickelt sich der voll ausgebaute Grundangriff. */
export const EVO_AB = 10;

/** Welche Entwicklung ist bereit? Fähigkeit auf Höchststufe und passendes Passiv vorhanden. */
const evoBereit = (G, id) => G.faehigkeiten[id] >= MAX_STUFE && !G.evo[id] && (id === 'held' ? G.p.stufe >= EVO_AB : G.passive[FAEHIGKEITEN[id]?.passiv]);
/** Q oder R steht an der Gabelung, und der Weg ist noch offen. */
const wegOffen = (G, ast) => G.faehigkeiten[ast] >= WEG_AB && !G.wege[ast];

/** Bündnisse, deren beide Fähigkeiten weit genug sind. */
const offeneBuende = (G) => buendeVon(G.held.id).filter((id) => !G.bund[id] && BUENDE[id].paar.every((f) => G.faehigkeiten[f] >= BUND_AB));

/** Glanzkarten heben zwei Stufen auf einmal, Sternkarten drei. Truhen und Altäre bringen sie öfter; vor dem Aufbruch gibt es keine. */
const GLANZ = { stufe: 0.09, segen: 0.28, start: 0 }, STERNKARTE = 0.2;
function glanzFuer(G, art, frei) {
  if (frei < 2 || Math.random() >= (GLANZ[art] ?? 0)) return 0;
  return frei >= 3 && Math.random() < STERNKARTE ? 2 : 1;
}

/**
 * Zieht bis zu `n` Angebote aus dem Baum des Helden: { art: 'weg'|'evo'|'bund'|'faehigkeit'|'passiv'|'gold'|'heilung', id, stufe, glanz? }.
 * Eine offene Gabelung (beide Wege nebeneinander), bereite Entwicklungen und Bündnisse kommen immer zuerst, dann die gemerkte Karte.
 */
export function zieheAngebote(G, n = 3, art = 'stufe') {
  const out = [], B = BAUM[G.held.id], gabel = ['q', 'r'].find((ast) => wegOffen(G, ast));
  if (gabel) for (const weg of ['a', 'b']) out.push({ art: 'weg', id: gabel, weg, stufe: G.faehigkeiten[gabel] });
  for (const id in G.faehigkeiten) if (evoBereit(G, id) && out.length < n) out.push({ art: 'evo', id, stufe: MAX_STUFE });
  for (const id of offeneBuende(G)) if (out.length < n) out.push({ art: 'bund', id, stufe: 1 });
  const topf = [], eigene = B.faehigkeiten.filter((id) => G.faehigkeiten[id]);
  const rein = (art, id, stufe, gewicht) => { if (!G.ich.verbannt[id]) topf.push({ art, id, stufe, gewicht }); };
  for (const id in G.faehigkeiten) if (G.faehigkeiten[id] < MAX_STUFE && id !== gabel) rein('faehigkeit', id, G.faehigkeiten[id] + 1, id === 'q' || id === 'r' ? 1.5 : 2.2);
  for (const id in G.passive) if (G.passive[id] < MAX_STUFE) rein('passiv', id, G.passive[id] + 1, 1.4);
  for (const id of B.faehigkeiten) if (!G.faehigkeiten[id]) rein('faehigkeit', id, 1, eigene.length < 3 ? 2.8 : 1.2);
  for (const id of B.passive) if (!G.passive[id]) rein('passiv', id, 1, eigene.some((f) => FAEHIGKEITEN[f].passiv === id) ? 1.9 : 0.8); // eher anbieten, was eine Entwicklung öffnet
  const m = topf.findIndex((t) => gleicheKarte(t, G.ich.gemerkt)); if (m >= 0 && out.length < n) { const [t] = topf.splice(m, 1); out.push({ art: t.art, id: t.id, stufe: t.stufe }); }
  while (out.length < n && topf.length) {
    let z = Math.random() * topf.reduce((s, t) => s + t.gewicht, 0), i = 0;
    while (i < topf.length - 1 && (z -= topf[i].gewicht) > 0) i++;
    const [t] = topf.splice(i, 1);
    const glanz = glanzFuer(G, art, MAX_STUFE - t.stufe + 1);
    out.push({ art: t.art, id: t.id, stufe: t.stufe + glanz, ...(glanz && { glanz }) });
  }
  if (out.length < n) out.push({ art: 'heilung', id: 'heilung', stufe: 0 });
  if (out.length < n) out.push({ art: 'gold', id: 'gold', stufe: 0 });
  return out;
}

/** Bis zu drei Relikte, die dieser Held noch nicht hat. */
function zieheRelikte(G, n = 3) {
  const { relikte, verbannt, gemerkt } = G.ich, topf = Object.keys(RELIKTE).filter((id) => !relikte[id] && !verbannt[id]), out = [];
  if (gemerkt?.art === 'relikt' && topf.includes(gemerkt.id)) out.push({ art: 'relikt', id: topf.splice(topf.indexOf(gemerkt.id), 1)[0], stufe: 1 });
  while (out.length < n && topf.length) out.push({ art: 'relikt', id: topf.splice((Math.random() * topf.length) | 0, 1)[0], stufe: 1 });
  return out;
}
/** Angebote für eine Karte dieser Art (siehe naechsteKarte). */
export function angeboteFuer(G, art, n = 3) {
  if (art === 'ei') return BEGLEITER.slice(1).map(({ id }) => ({ art: 'begleiter', id, stufe: 1 }));
  const r = art === 'relikt' ? zieheRelikte(G, n) : []; return r.length ? r : zieheAngebote(G, n, art);
}

/** Nimmt die nächste offene Karte eines Spielers vom Stapel: 'start' | 'ei' | 'relikt' | 'stufe' | 'segen' | null. */
export function naechsteKarte(s) {
  for (const [feld, art] of [['startkarten', 'start'], ['eiOffen', 'ei'], ['reliktOffen', 'relikt'], ['stufenOffen', 'stufe'], ['segenOffen', 'segen']]) if (s[feld] > 0) { s[feld]--; return art; }
  return null;
}

export function nimmAngebot(G, a) {
  const p = G.p;
  if (a.art === 'evo') G.evo[a.id] = true;
  else if (a.art === 'weg') G.wege[a.id] = a.weg;
  else if (a.art === 'bund') G.bund[a.id] = 1;
  else if (a.art === 'begleiter') gibBegleiter(G, nummerVon(a.id));
  else if (a.art === 'faehigkeit') G.faehigkeiten[a.id] = a.stufe;
  else if (a.art === 'passiv' || a.art === 'relikt') {
    if (a.art === 'relikt') G.ich.relikte[a.id] = 1; else G.passive[a.id] = a.stufe;
    const alt = G.stats.hp;
    G.stats = werteFuer(G, G.ich);
    if (G.stats.hp > alt && !p.unten) p.hp += G.stats.hp - alt;
  } else if (a.art === 'heilung' && !p.unten) p.hp = Math.min(G.stats.hp, p.hp + G.stats.hp * 0.35);
  else if (a.art === 'gold') G.staub += 15;
}
