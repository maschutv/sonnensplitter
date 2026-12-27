// Titanenjagd: Beute wählen, mit Prüfungen wecken, erlegen. Drei Jagden, dazwischen geht es durchs Sonnentor.
//
// G.jagd: { phase, titan, lohn, steine, proben, laeuft, punkte, kills, neuIn, erwachtIn }
//   phase 'wahl': drei Titanensteine { x, y, typ, lohn, laden } · 'pruefung': Prüfsteine { x, y, art, laden } wecken den Titanen
//   'erwacht': kurz vor dem Auftritt · 'kampf' · 'erlegt'
// Alles geschieht im Gelände statt in Menüs: So wählt auch online die ganze Gruppe gemeinsam.

import { rnd, TAU, shuffle, pick } from '../core/util.js';
import { BOSSE, SCHAREN } from '../daten/gegner.js';
import { mischungFuer } from '../daten/modi.js';
import { TITANEN, LOHN, PRUEFUNGEN, SOLL } from '../daten/titanen.js';
import { emit, freierPlatz, stelle, streueErz, wucht } from './kampf.js';
import { anker, lebende } from './spieler.js';
import { neuerGegner, schwarmArt, MAX_GEGNER } from './schwarm.js';
import { neuesAlpha } from './alphas.js';
import { rufeBoss } from './bosse.js';
import { gibStartkarten } from './modi.js';

const STEIN_R = 2.3, STEIN_ZEIT = 1.3, PROBE_ZEIT = 0.6, PROBEN = 3, FUERST_AB = 25;
const JE_KILL = 0.03; // auch ohne Prüfungen wacht der Titan irgendwann auf
const JAGDEN = 3;
const PLAETZE = [[-6.8, -3.6], [6.8, -3.6], [0, 5.2]]; // so liegt kein Stein hinter der Anzeige

const steht = (G, o, r) => lebende(G).some(({ p }) => Math.hypot(p.x - o.x, p.y - o.y) < r);
/** Lädt, solange jemand dabeisteht. Liefert true, sobald es reicht. */
const lade = (G, o, zeit, dt) => (o.laden = Math.max(0, o.laden + (steht(G, o, STEIN_R) ? dt : -dt * 1.5) / zeit)) >= 1;

/** Drei verschiedene Titanen, die in diesem Lauf noch stehen, jeder mit anderem Lohn. Mindestens einer ist ein bekannter Fürst. */
function titanensteine(G) {
  const da = shuffle(TITANEN.filter((t) => !G.erlegt.includes(t))), neu = da.filter((t) => BOSSE[t].titan), alt = da.filter((t) => !BOSSE[t].titan);
  const wahl = [...neu.slice(0, 2), ...alt, ...neu.slice(2)].slice(0, 3), lohn = shuffle(LOHN.map((_, i) => i));
  return shuffle(wahl).map((typ, i) => { const [x, y] = PLAETZE[i], p = freierPlatz(G, x, y, 1.4); return { x: p.x, y: p.y, typ, lohn: lohn[i], laden: 0 }; });
}

function neueProbe(G, J) {
  const offen = PRUEFUNGEN.map((_, i) => i).filter((i) => PRUEFUNGEN[i].id !== 'fuerst' || (J.punkte >= FUERST_AB && !G.boss)), art = offen.find((i) => !J.proben.some((q) => q.art === i)) ?? pick(offen);
  let p = null; for (let i = 0; i < 6; i++) { p = stelle(G, anker(G), rnd(12, 17), 1.5); if (!J.proben.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 9)) break; }
  J.proben.push({ x: p.x, y: p.y, art, laden: 0 }); emit(G, 'altar', { x: p.x, y: p.y });
}

/** Je Art: ruft die Gegner der Prüfung. Alle bis auf einen Rest `rest` müssen fallen. */
const BEGINNE = {
  ansturm(G, q) { const n = Math.round(24 * G.gruppe.zahl), l = []; for (let i = 0; i < n && G.gegner.length < MAX_GEGNER; i++) { const a = (i / n) * TAU; l.push(neuerGegner(G, i % 6 ? schwarmArt(G) : pick(SCHAREN[G.weltIdx][0]), q.x + Math.cos(a) * 11, q.y + Math.sin(a) * 11)); } return l; },
  alphas(G, q) { return [0, 1].map((i) => neuesAlpha(G, pick(SCHAREN[G.weltIdx][0]), q.x + (i ? 6 : -6), q.y - 4)); },
  fuerst(G) { rufeBoss(G, pick(TITANEN.filter((t) => !BOSSE[t].titan && t !== G.jagd.titan)), 0.2); return []; }, // zählt, wenn er fällt: bossTot
};

function bestanden(G, J, art) { const P = PRUEFUNGEN[art]; J.punkte = Math.min(SOLL, J.punkte + P.punkte); G.staub += 5; emit(G, 'erfuellt', {}); emit(G, 'ansage', { text: `${P.name} bestanden`, art: 'altar' }); }

function waehle(G, J, s) {
  Object.assign(J, { phase: 'pruefung', titan: s.typ, lohn: s.lohn, steine: [], kills: G.kills, neuIn: 0 });
  emit(G, 'beben', { x: s.x, y: s.y, r: 9, farbe: BOSSE[s.typ].farbe, gross: true }); wucht(G, 0.08, 0.6);
  emit(G, 'ansage', { text: `${BOSSE[s.typ].name} schläft noch. Wecke ihn!`, art: 'gefahr' });
}

function pruefungen(G, J, dt) {
  J.punkte = Math.min(SOLL, J.punkte + (G.kills - J.kills) * JE_KILL); J.kills = G.kills;
  for (const l of J.laeuft) if (l.gegner.filter((e) => !e.dead).length <= l.rest) { l.fertig = true; bestanden(G, J, l.art); }
  J.laeuft = J.laeuft.filter((l) => !l.fertig);
  if (J.punkte >= SOLL && !G.boss) { Object.assign(J, { phase: 'erwacht', erwachtIn: 2.6, proben: [], laeuft: [] }); emit(G, 'ansage', { text: `${BOSSE[J.titan].name} erwacht`, art: 'gefahr' }); wucht(G, 0, 1); return; }
  if (G.boss) return; // erst den Fürsten, dann neue Steine
  if ((J.neuIn -= dt) <= 0 && J.proben.length < PROBEN) { J.neuIn = 1.5; neueProbe(G, J); }
  for (const q of J.proben) if (lade(G, q, PROBE_ZEIT, dt)) {
    q.weg = true; J.neuIn = 7; const P = PRUEFUNGEN[q.art]; emit(G, 'beben', { x: q.x, y: q.y, r: 6, farbe: P.farbe, gross: true });
    const gegner = BEGINNE[P.id](G, q); if (gegner.length) { J.laeuft.push({ art: q.art, gegner, rest: Math.floor(gegner.length * 0.15) }); emit(G, 'ansage', { text: P.name, art: 'gefahr' }); }
    break;
  }
  J.proben = J.proben.filter((q) => !q.weg && !lebende(G).every(({ p }) => Math.hypot(p.x - q.x, p.y - q.y) > 34));
}

const ZAHLE = {
  erz: (G, b, n) => streueErz(G, b.x, b.y, n), relikt: (G) => { for (const s of G.spieler) if (!s.weg) s.reliktOffen++; },
  segen: (G, _b, n) => { for (const s of G.spieler) if (!s.weg) s.segenOffen += n; }, staub: (G, _b, n) => { G.staub += n; },
};

export const TITANENJAGD = {
  abschnitte: JAGDEN, altaere: false, zugabe: true, welt: (G, i) => (G.seed + i) % 3,
  betrete(G) {
    const i = G.abschnitt; G.erlegt ??= [];
    Object.assign(G.schwer, { hp: [0.9, 1.5, 2.3][i], dmg: [0.95, 1.05, 1.2][i], boss: [0.95, 1.9, 3.1][i], zahl: 0.85, elite: 70 });
    gibStartkarten(G, i ? 3 : 7);
    G.jagd = { phase: 'wahl', titan: null, lohn: 0, steine: titanensteine(G), proben: [], laeuft: [], punkte: 0, kills: 0, neuIn: 0, erwachtIn: 0 };
  },
  schritt(G, dt) {
    const J = G.jagd;
    if (J.phase === 'wahl') { const s = J.steine.find((q) => lade(G, q, STEIN_ZEIT, dt)); if (s) waehle(G, J, s); } else if (J.phase === 'pruefung') pruefungen(G, J, dt);
    else if (J.phase === 'erwacht' && (J.erwachtIn -= dt) <= 0) { J.phase = 'kampf'; rufeBoss(G, J.titan); }
  },
  bossZeit: () => false,
  /** b: der Gefallene. Ein Fürst aus einer Prüfung bringt nur Punkte, der Titan selbst öffnet das Tor. */
  bossTot(G, b) {
    const J = G.jagd;
    if (J.phase !== 'kampf') { G.bossTot = false; bestanden(G, J, PRUEFUNGEN.findIndex((p) => p.id === 'fuerst')); return false; }
    J.phase = 'erlegt'; G.erlegt.push(b.typ); const L = LOHN[J.lohn]; ZAHLE[L.id](G, b, L.wert); return true;
  },
  mischung: (G) => [mischungFuer(G.weltIdx + 3 * G.abschnitt, G.jagd.phase === 'wahl' ? 0 : 1 + Math.floor(G.jagd.punkte / 25)), G.jagd.phase === 'wahl' ? 16 : G.welt.zahlen[Math.min(5, 1 + Math.floor(G.jagd.punkte / 25))]],
  uhr: (G) => (G.jagd.phase === 'pruefung' ? `${Math.floor(G.jagd.punkte)} %` : ''), kopf: (G) => `Jagd ${G.abschnitt + 1} von ${JAGDEN}`,
};
