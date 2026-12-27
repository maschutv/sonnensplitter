// Spielstand und Einstellungen. Gelesene Werte werden geprüft und begrenzt: ein beschädigter
// oder veränderter Eintrag kann das Spiel nicht aus dem Tritt bringen.

import { DAUERHAFT } from '../daten/ausbau.js';
import { HELDEN } from '../daten/helden.js';
import { MAX_SCHAERFE, SCHAERFEPREIS, SCHMIEDEPREIS, WAFFEN_JE_HELD } from '../daten/waffen.js';
import { ERFOLGE } from '../daten/erfolge.js';
import { KRAEFTE } from '../daten/kraefte.js';
import { WELTEN } from '../daten/welten.js';
import { BEGLEITER } from '../daten/begleiter.js';
import { PAKT_IDS, reinePakte } from '../daten/pakte.js';
import { MODI, LEVEL } from '../daten/modi.js';
import { saubererText, NAME_MAX } from './text.js';

const SCHLUESSEL = 'sonnensplitter.1';
const GUETE = ['hoch', 'mittel', 'niedrig'];
const zahl = (v, a, b, std) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : std);
const ganz = (v, a, b, std) => Math.floor(zahl(v, a, b, std));

const objekt = (v) => (v && typeof v === 'object' ? v : {});
const reihe = (v, n, max) => Array.from({ length: n }, (_, i) => ganz(Array.isArray(v) ? v[i] : 0, 0, max, 0));

/** Bestwerte je Spielart; 0 = noch keiner. Zeiten in Sekunden, endlos in Wellen, wacht in Prozent des Kristalls. */
function pruefeBeste(b) {
  const T = 86400, tag = objekt(b.tag), alt = !Number.isFinite(b.jagdAlt); // seit 1.6.0 ist die Jagd schwerer: alte Zeiten zählen getrennt
  return {
    level: reihe(b.level, LEVEL.length, T), reise: ganz(b.reise, 0, T, 0), jagd: alt ? 0 : ganz(b.jagd, 0, T, 0), jagdAlt: ganz(alt ? b.jagd : b.jagdAlt, 0, T, 0), titan: ganz(b.titan, 0, T, 0), zugabe: ganz(b.zugabe, 0, T, 0), endlos: reihe(b.endlos, WELTEN.length, 1e5), wacht: reihe(b.wacht, WELTEN.length, 100),
    tag: { datum: /^\d{4}-\d\d-\d\d$/.test(tag.datum) ? tag.datum : '', zeit: ganz(tag.zeit, 0, T, 0) },
  };
}

/** Wie viele Level sind geschafft? Ältere Spielstände kennen nur die erreichte Welt der Reise. */
function pruefeLevel(r) {
  const alt = r.rekord?.siege > 0 ? 3 : ganz(r.rekord?.welt, 1, 3, 1) - 1;
  return ganz(r.level, 0, LEVEL.length, alt);
}

/** Käufe im Sonnenschrein: nur bekannte Gaben, nur mögliche Stufen. */
function pruefeGekauft(k) {
  const gekauft = {};
  for (const id in DAUERHAFT) { const n = ganz(k[id], 0, DAUERHAFT[id].max, 0); if (n) gekauft[id] = n; }
  return gekauft;
}

function pruefeWaffen(s) {
  const waffen = reihe(s.waffen, WAFFEN_JE_HELD, MAX_SCHAERFE + 1), waffe = ganz(s.waffe, 0, WAFFEN_JE_HELD - 1, 0); waffen[0] ||= 1;
  return { waffen, waffe: waffen[waffe] ? waffe : 0 };
}

/**
 * Sonnenschrein: Jeder Held hat seinen eigenen Staub, sein Sternerz, seine Käufe und Waffen { bram: { staub, erz, gekauft, waffen, waffe }, … }.
 * waffen: je Waffe 0 = noch nicht geschmiedet, sonst Schärfe + 1. waffe: welche er trägt.
 * Bis Version 1.2 galt beides für alle; ein solcher Spielstand geht an den zuletzt gespielten Helden.
 */
function pruefeSchrein(r, held) {
  const neu = r.schrein && typeof r.schrein === 'object';
  return Object.fromEntries(HELDEN.map(({ id }) => { const s = neu ? objekt(r.schrein[id]) : id === held ? r : {}; return [id, { staub: ganz(s.staub, 0, 1e7, 0), erz: ganz(s.erz, 0, 1e6, 0), gekauft: pruefeGekauft(objekt(s.gekauft)), ...pruefeWaffen(s) }]; }));
}

/** Zähler für Erfolge. Ältere Spielstände kennen nur Bestwerte; die Gegner des besten Laufs zählen als Anfang. */
function pruefeTaten(t, r) {
  const z = (k, max, std = 0) => ganz(t[k], 0, max, std);
  return { kills: z('kills', 1e9, ganz(r.rekord?.kills, 0, 1e7, 0)), alphas: z('alphas', 1e7), sterne: z('sterne', 1e7), auftraege: z('auftraege', 1e7), fuersten: z('fuersten', 1e7), stufe: z('stufe', 1e4), rausch: z('rausch', 1e7), kraefte: z('kraefte', 2 ** (KRAEFTE.length - 1) - 1), sieger: z('sieger', 2 ** HELDEN.length - 1), buende: z('buende', 1e7), tiere: z('tiere', 2 ** (BEGLEITER.length - 1) - 1), pakte: z('pakte', PAKT_IDS.length) };
}

export function pruefe(roh) {
  const r = roh && typeof roh === 'object' ? roh : {}, o = r.optionen && typeof r.optionen === 'object' ? r.optionen : {}, held = HELDEN.some((h) => h.id === r.held) ? r.held : 'bram';
  const level = pruefeLevel(r), w = objekt(r.wahl);
  return {
    level, beste: pruefeBeste(objekt(r.beste)), taten: pruefeTaten(objekt(r.taten), r), erfolge: ERFOLGE.map((e) => e.id).filter((id) => Array.isArray(r.erfolge) && r.erfolge.includes(id)),
    wahl: { art: MODI.some((m) => m.id === w.art) ? w.art : 'level', nr: ganz(w.nr, 0, Math.min(level, LEVEL.length - 1), Math.min(level, LEVEL.length - 1)), welt: ganz(w.welt, 0, Math.min(level, WELTEN.length - 1), 0), pakte: reinePakte(w.pakte) },
    schrein: pruefeSchrein(r, held), held, name: typeof r.name === 'string' ? saubererText(r.name, NAME_MAX) : '',
    rekord: { welt: ganz(r.rekord?.welt, 0, 3, 0), kills: ganz(r.rekord?.kills, 0, 1e7, 0), siege: ganz(r.rekord?.siege, 0, 1e6, 0) }, gespielt: r.gespielt === true,
    optionen: { musik: zahl(o.musik, 0, 1, 0.5), klang: zahl(o.klang, 0, 1, 0.7), guete: GUETE.includes(o.guete) ? o.guete : 'hoch', wackeln: o.wackeln !== false, zahlen: o.zahlen !== false, vollbild: o.vollbild === true, effekte: zahl(o.effekte, 0, 1, 1) },
  };
}

export function lade() {
  try { return pruefe(JSON.parse(localStorage.getItem(SCHLUESSEL))); } catch { return pruefe(null); }
}
export function sichere(stand) {
  try { localStorage.setItem(SCHLUESSEL, JSON.stringify(stand)); } catch { /* Speichern nicht möglich: das Spiel läuft trotzdem */ }
}

/** Level und Welten öffnen sich der Reihe nach. */
export const levelOffen = (stand, nr) => nr <= stand.level;
export const weltOffen = (stand, welt) => welt <= stand.level;

/**
 * Trägt das Ergebnis eines Laufs ein. e: { sieg, zeit, welle, kristall (0 bis 1), kills, welt, zugabe (Sekunden) }
 * Wer online bei einem Freund ein Level mitspielt, das ihm selbst noch verschlossen ist, überspringt damit nichts.
 * Liefert { bestwert, frei }: neuer Bestwert? Nummer eines gerade geöffneten Levels oder null.
 */
export function verbuche(stand, modus, e) {
  const B = stand.beste, R = stand.rekord; let bestwert = false, frei = null;
  const setze = (o, k, wert, besser) => { if (wert > 0 && (!o[k] || besser(wert, o[k]))) { bestwert = true; o[k] = wert; } };
  const schneller = (a, b) => a < b, mehr = (a, b) => a > b, zeit = Math.ceil(e.zeit);
  R.kills = Math.max(R.kills, e.kills); B.zugabe = Math.max(B.zugabe, Math.floor(e.zugabe || 0));
  if (modus.art === 'endlos') setze(B.endlos, modus.welt, e.welle, mehr);
  if (modus.art === 'reise') { R.welt = Math.max(R.welt, e.welt + 1); if (e.sieg) R.siege++; }
  if (!e.sieg || (modus.art === 'level' && !levelOffen(stand, modus.nr))) return { bestwert, frei };
  if (modus.art === 'level') {
    if (stand.level < modus.nr + 1) { stand.level = modus.nr + 1; if (modus.nr + 1 < LEVEL.length) frei = modus.nr + 1; }
    setze(B.level, modus.nr, zeit, schneller);
  } else if (modus.art === 'wacht') setze(B.wacht, modus.welt, Math.ceil(e.kristall * 100), mehr);
  else if (modus.art === 'tag') { if (B.tag.datum !== modus.datum) B.tag = { datum: modus.datum, zeit: 0 }; setze(B.tag, 'zeit', zeit, schneller); } else if (modus.art !== 'endlos') setze(B, modus.art, zeit, schneller);
  return { bestwert, frei };
}

/** Was dieser Held in den Lauf mitnimmt: Käufe, Waffe und deren Schärfe. */
export const ausruestung = (stand, held) => { const s = stand.schrein[held]; return { ...s.gekauft, waffe: s.waffe, schaerfe: s.waffen[s.waffe] - 1 }; };
/** Sternerz für die nächste Stufe dieser Waffe: schmieden, dann schärfen. 0 = schon vollendet. */
export const erzpreis = (stufe) => (stufe ? SCHAERFEPREIS[stufe - 1] ?? 0 : SCHMIEDEPREIS);
/** Schmiedet oder schärft eine Waffe; eine neue nimmt der Held gleich in die Hand. */
export function schmiede(stand, held, nr) {
  const s = stand.schrein[held], p = erzpreis(s.waffen[nr]); if (!p || s.erz < p) return false;
  s.erz -= p; if (!s.waffen[nr]++) s.waffe = nr;
  return true;
}
export function trage(stand, held, nr) { const s = stand.schrein[held]; if (!s.waffen[nr]) return false; s.waffe = nr; return true; }

export const preis = (id, stufe) => Math.round(DAUERHAFT[id].preis * (1 + stufe * 0.75));
/** Kauft diesem Helden die nächste Stufe einer Gabe. */
export function kaufe(stand, held, id) {
  const s = stand.schrein[held], stufe = s.gekauft[id] || 0;
  if (!DAUERHAFT[id] || stufe >= DAUERHAFT[id].max || s.staub < preis(id, stufe)) return false;
  s.staub -= preis(id, stufe); s.gekauft[id] = stufe + 1;
  return true;
}
