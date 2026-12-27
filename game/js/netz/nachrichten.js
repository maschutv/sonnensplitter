// Absprachen zwischen Gastgeber und Gast als kleine JSON-Nachrichten { t: Art, ... }.
//
// Für jede Art steht hier, welche Felder sie hat und was darin erlaubt ist. `lies` liefert ein neues Objekt nur mit
// diesen Feldern oder null. Der Rest des Spiels sieht nie, was die Gegenseite wirklich geschickt hat.

import { DAUERHAFT, FAEHIGKEITEN, PASSIVE, MAX_STUFE } from '../daten/ausbau.js';
import { MAX_SCHAERFE, WAFFEN_JE_HELD } from '../daten/waffen.js';
import { HELDEN } from '../daten/helden.js';
import { LEVEL, MODI, tagesprobe } from '../daten/modi.js';
import { RELIKTE } from '../daten/relikte.js';
import { BUENDE } from '../daten/buende.js';
import { BEGLEITER } from '../daten/begleiter.js';
import { PAKT_IDS, kenntPakte, reinePakte } from '../daten/pakte.js';
import { WELTEN } from '../daten/welten.js';
import { saubererText, NAME_MAX } from '../core/text.js';

/** Bei jeder Änderung an Nachrichten, Abbild oder Spielwerten erhöhen: Nur gleiche Fassungen spielen zusammen. */
export const FASSUNG = 6;
export const SITZE = 4;

const FALSCH = Symbol('falsch');
const ganz = (a, b) => (w) => (Number.isInteger(w) && w >= a && w <= b ? w : FALSCH);
const zahl = (a, b) => (w) => (typeof w === 'number' && w >= a && w <= b ? w : FALSCH);
const janein = (w) => (typeof w === 'boolean' ? w : FALSCH);
const eins = (werte) => (w) => (werte.includes(w) ? w : FALSCH);
const text = (max) => (w) => (typeof w === 'string' && w.length <= max * 4 ? saubererText(w, max) : FALSCH);
const oder = (f, ersatz) => (w) => (w === undefined || w === null ? ersatz : f(w));
const liste = (f, max) => (w) => { if (!Array.isArray(w) || w.length > max) return FALSCH; const aus = w.map(f); return aus.includes(FALSCH) ? FALSCH : aus; };
const objekt = (felder) => (w) => {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return FALSCH;
  const aus = {};
  for (const k in felder) { aus[k] = felder[k](Object.hasOwn(w, k) ? w[k] : undefined); if (aus[k] === FALSCH) return FALSCH; }
  return aus;
};
/** Zuordnung mit bekannten Schlüsseln, z. B. { klingen: 3 }. */
const karte = (schluessel, f) => (w) => {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return FALSCH;
  const aus = {};
  for (const k of schluessel) if (Object.hasOwn(w, k)) { aus[k] = f(w[k]); if (aus[k] === FALSCH) return FALSCH; }
  return aus;
};

const held = eins(HELDEN.map((h) => h.id)), nr = ganz(0, SITZE - 1), weg = oder(eins(['a', 'b']), null);
const name = (w) => { const t = text(NAME_MAX)(w); return t === FALSCH ? t : t || 'Namenlos'; };
const KOENNEN = ['held', 'q', 'r', ...Object.keys(FAEHIGKEITEN)];
/** Ausrüstung aus dem Sonnenschrein: Käufe, dazu Nummer und Schärfe der Waffe. */
const HOECHSTENS = { ...Object.fromEntries(Object.entries(DAUERHAFT).map(([id, d]) => [id, d.max])), waffe: WAFFEN_JE_HELD - 1, schaerfe: MAX_SCHAERFE };
const gekauft = (w) => { const k = karte(Object.keys(HOECHSTENS), ganz(0, 99))(w); if (k === FALSCH) return k; for (const id in k) k[id] = Math.min(k[id], HOECHSTENS[id]); return k; };
const MODUS = { level: { nr: ganz(0, LEVEL.length - 1) }, reise: {}, jagd: {}, titan: {}, endlos: { welt: ganz(0, WELTEN.length - 1) }, wacht: { welt: ganz(0, WELTEN.length - 1) }, tag: { datum: (w) => (typeof w === 'string' && /^\d{4}-\d\d-\d\d$/.test(w) ? w : FALSCH) } };
const pakte = (w) => { const l = liste(eins(PAKT_IDS), PAKT_IDS.length)(w ?? []); return l === FALSCH ? l : reinePakte(l); };
const modus = (w) => {
  if (!w || !MODI.some((m) => m.id === w.art)) return FALSCH;
  const o = objekt({ ...MODUS[w.art], ...(kenntPakte(w.art) && { pakte }) })(w); if (o === FALSCH) return o;
  return w.art === 'tag' ? tagesprobe(o.datum) : { art: w.art, ...o }; // die Tagesprobe folgt allein aus dem Datum
};
const TIERE = BEGLEITER.slice(1).map((b) => b.id);
const angebot = (w) => {
  const o = objekt({ art: eins(['weg', 'evo', 'bund', 'begleiter', 'faehigkeit', 'passiv', 'relikt', 'gold', 'heilung']), id: eins([...KOENNEN, ...Object.keys(PASSIVE), ...Object.keys(RELIKTE), ...Object.keys(BUENDE), ...TIERE, 'gold', 'heilung']), stufe: ganz(0, MAX_STUFE), glanz: oder(ganz(0, 2), 0), weg })(w);
  if (o === FALSCH) return o;
  const erlaubt = { weg: ['q', 'r'], evo: KOENNEN, bund: Object.keys(BUENDE), begleiter: TIERE, faehigkeit: KOENNEN, passiv: Object.keys(PASSIVE), relikt: Object.keys(RELIKTE), gold: ['gold'], heilung: ['heilung'] }[o.art];
  return erlaubt.includes(o.id) && (o.art === 'weg') === (o.weg !== null) ? o : FALSCH;
};

const VOM_GAST = {
  hallo: { fassung: ganz(0, 1e6), name, held, gekauft }, held: { held, gekauft },
  geladen: { lauf: ganz(0, 255), abschnitt: ganz(0, 9) }, karte: { hand: ganz(0, 1e6), i: ganz(0, 2) }, mische: { hand: ganz(0, 1e6) }, merke: { hand: ganz(0, 1e6), i: ganz(0, 2) }, verbanne: { hand: ganz(0, 1e6), i: ganz(0, 2) }, auslosen: { hand: ganz(0, 1e6) }, pause: { an: janein }, tschuess: {},
};
const VOM_GASTGEBER = {
  abgelehnt: { grund: eins(['fassung', 'voll', 'laeuft']) },
  raum: { sitze: liste(objekt({ name, held }), SITZE), modus, du: nr },
  start: { lauf: ganz(0, 255), seed: ganz(0, 1e9), modus, spieler: liste(objekt({ name, held, gekauft }), SITZE), du: nr },
  abschnitt: { lauf: ganz(0, 255), nr: ganz(0, 9) }, los: {},
  ausbau: { nr, faehigkeiten: karte(KOENNEN, ganz(0, MAX_STUFE)), wege: objekt({ q: weg, r: weg }), passive: karte(Object.keys(PASSIVE), ganz(0, MAX_STUFE)), evo: karte(KOENNEN, janein), bund: karte(Object.keys(BUENDE), ganz(0, 1)), relikte: karte(Object.keys(RELIKTE), ganz(0, 1)) },
  hand: { hand: ganz(0, 1e6), art: eins(['start', 'ei', 'relikt', 'stufe', 'segen']), angebote: liste(angebot, 3), startkarten: ganz(0, 99), stufe: ganz(0, 999), neuMischen: ganz(0, 99), merken: ganz(0, 99), verbannen: ganz(0, 99), gemerkt: oder(ganz(0, 2), null), rest: zahl(0, 600) },
  wartet: { nrn: liste(nr, SITZE), steht: janein }, pause: { von: oder(nr, null) }, verlaesst: { nr }, fertig: {},
  ende: { sieg: janein, abgebrochen: janein, quellen: karte([...Object.keys(FAEHIGKEITEN), 'held', 'q', 'r', 'gift', 'brand', 'sonst', 'hagel', 'relikt', 'stern', 'begleiter'], zahl(0, 1e12)), schaden: liste(zahl(0, 1e12), SITZE), rausch: ganz(0, 1e7), stufe: ganz(0, 999), siegZeit: oder(zahl(0, 1e6), null) },
  zumRaum: {}, tschuess: {},
};

const leser = (arten) => (o) => {
  if (!o || typeof o.t !== 'string' || !Object.hasOwn(arten, o.t)) return null;
  const aus = objekt(arten[o.t])(o);
  return aus === FALSCH ? null : { t: o.t, ...aus };
};
export const liesVomGast = leser(VOM_GAST);
export const liesVomGastgeber = leser(VOM_GASTGEBER);
