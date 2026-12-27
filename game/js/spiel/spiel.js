// Spielzustand und Ablauf eines Laufs. Was die Spielarten unterscheidet, steht in modi.js.
//
// createGame -> update(dt, eingaben) je Bild. Die Oberfläche fragt naechsteKarte(spieler) (Aufstieg wählen),
// G.ergebnis ('gefallen' | 'welt' | 'sieg') und leert G.ev (Ereignisse für Grafik und Ton).

import { damp, rnd, TAU } from '../core/util.js';
import { Gitter } from '../core/gitter.js';
import { WELTEN, STAGE_TIME } from '../daten/welten.js';
import { REGELN } from '../daten/modi.js';
import { PAKTE, paktwirkung } from '../daten/pakte.js';
import { BAUM } from '../daten/baum.js';
import { baueGelaende, flussMitte, RADIUS } from './gelaende.js';
import { werteFuer, xpFuer } from './aufstieg.js';
import { bewegeHeld, bewegeGeist, wirkeGeist } from './held.js';
import { wirkeFaehigkeiten, bewegeMinen } from './faehigkeiten.js';
import { wellen, bewegeGegner, istBossZeit, neuerGegner, schwarmArt } from './schwarm.js';
import { nachlass } from './verhalten.js';
import { starteAuftrag, schrittAuftrag, beendeAuftrag } from './auftrag.js';
import { wirkeRelikte } from './relikte.js';
import { sternschnuppen, gibKraft, wirkeKraft, ERSTER_STERN } from './sterne.js';
import { rufeBoss, bewegeBoss } from './bosse.js';
import { ablauf, neueHaerte, himmel } from './modi.js';
import { bewegeBegleiter, stelleBegleiter } from './begleiter.js';
import { als, anker, lebende, naechsteFigur, neuerSpieler, verbindeSpieler, halteZusammen, berechneMitte, MAX_SPIELER } from './spieler.js';
import { bewegeSchuesse, bewegeFeindschuesse, bewegeZonen, bewegeWarnungen, heile, flaeche, emit, wucht, legeTruhe, freierPlatz, stelle, streueErz, verliere } from './kampf.js';
import { oeffneRiss, schrittZugabe } from './zugabe.js';

const MAX_DT = 1 / 30;
const ALTAR_LADEN = 7;

/**
 * Neuer Lauf. helden: eine Kennung oder eine Liste (ein Eintrag je Spieler).
 * modus: { art: 'level', nr } | { art: 'reise' | 'jagd' } | { art: 'endlos' | 'wacht', welt } | tagesprobe(datum)
 *   dazu bei allen außer der Tagesprobe `pakte`: gewählte Nachtpakte, eine Liste aus daten/pakte.js
 * gekauft: Käufe im Sonnenschrein samt Waffe { …, waffe, schaerfe }, eine Liste mit einem Eintrag je Held (oder ein Eintrag für alle)
 * online: { spieler: [{ name, gekauft }] } = jeder an seinem eigenen Bildschirm; freies Laufen, keine Zeitlupe.
 */
export function createGame(helden, gekauft = {}, seed = (Math.random() * 1e9) | 0, modus = { art: 'reise' }, online = null) {
  const G = {
    modus, gekauft, frei: !!online, seed: modus.seed ?? seed, spieler: [], ich: null, zeit: 0, kills: 0, schaden: 0, erlitten: 0, quellen: {}, staub: 0, erz: 0, xp: 0, ergebnis: null, rausch: { n: 0, t: 0, best: 0 },
    stop: 0, zeitlupe: 0, shake: 0, ev: [], gitter: new Gitter(), abschnitt: 0, weltIdx: 0, welle: 0, stein: null, pakt: paktwirkung(modus.pakte),
  };
  verbindeSpieler(G);
  G.spieler = [helden].flat().slice(0, MAX_SPIELER).map((id, nr) => neuerSpieler(G, id, nr, online?.spieler[nr]));
  G.ich = G.spieler[0];
  betreteAbschnitt(G, 0);
  return G;
}

function betreteAbschnitt(G, i) {
  const A = ablauf(G);
  G.abschnitt = i; G.weltIdx = A.welt(G, i); G.welt = WELTEN[G.weltIdx];
  G.T = baueGelaende(G.welt, G.seed + i * 7919);
  Object.assign(G, { gegner: [], schuesse: [], feindschuesse: [], zonen: [], warnungen: [], beute: [], minen: [], zeitplan: [], boss: null, bossTot: false, portal: null, riss: null, zugabe: null, siegZeit: null, jagd: null, adern: [], aderTakt: ADER_S, siegIn: 0, stageZeit: 0, spawnTakt: 0, ereignisTakt: 6, naechsterElite: 55, altar: null, altarWar: [], schaetze: [], auftrag: null, ereignisNr: 0, altarTakt: 24, sternTakt: ERSTER_STERN, hagelTakt: 6, zeitlupe: 0 });
  neueHaerte(G);
  G.spieler.forEach((s, k) => {
    raeumeAuf(s);
    Object.assign(s.p, { x: (k - (G.spieler.length - 1) / 2) * 1.8, y: 0, vx: 0, vy: 0, mx: 0, my: 0, roll: 0, sprung: null, angriff: null, schutz: 2, hoch: 0, rAktiv: 0 });
    stelleBegleiter(s);
  });
  berechneMitte(G); A.betrete?.(G);
  if (A.adern) for (const weit of ADERN) neueAder(G, weit);
  if (A.schaetze) G.schaetze = G.T.schaetze.map(({ x, y }) => { legeTruhe(G, x, y); return { x, y }; });
  G.gitter.rebuild([]);
  emit(G, 'welt', { kopf: A.kopf(G), name: G.welt.name, text: ortstext(G) });
}

// ------------------------------------------------------------------ Erzadern
const ADERN = [18, 32, 58, 85], ADER_S = 95; // so weit entfernt stehen die ersten; danach wächst ab und zu eine nach, wenn in der Gegend keine mehr steht
function neueAder(G, weit) { const p = stelle(G, G.mitte, weit, 1.2); neuerGegner(G, 'erzader', p.x, p.y); }
function erzadern(G, dt) {
  G.adern = G.gegner.filter((e) => e.typ === 'erzader');
  if (!ablauf(G).adern || G.boss || G.bossTot || (G.aderTakt -= dt) > 0) return; G.aderTakt = ADER_S; if (G.adern.length < 8 && G.adern.filter((e) => Math.hypot(e.x - G.mitte.x, e.y - G.mitte.y) < 45).length < 2) neueAder(G, G.stein ? 11 : rnd(18, 26));
}

// ------------------------------------------------------------------ Schätze
const LAUERN = 9;
/** Wer sich einer Truhe an einem Schatzort nähert, wird einmal umzingelt. */
function schaetze(G) {
  const da = G.schaetze.find((s) => lebende(G).some(({ p }) => Math.hypot(p.x - s.x, p.y - s.y) < LAUERN)); if (!da || G.boss) return;
  G.schaetze = G.schaetze.filter((s) => s !== da); umzingle(G, da.x, da.y, 18, 13); emit(G, 'ansage', { text: 'Der Schatz wird bewacht', art: 'gefahr' });
}
/** Ein Ring aus Gegnern um einen Punkt, jeder vierte von einer schwereren Art. */
function umzingle(G, x, y, n, weit) {
  const schwer = Object.keys(ablauf(G).mischung(G)[0] || {})[1];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; neuerGegner(G, i % 4 || !schwer ? schwarmArt(G) : schwer, x + Math.cos(a) * weit, y + Math.sin(a) * weit); }
}

function ortstext({ modus, welt }) {
  if (modus.regeln) return modus.regeln.map((id) => REGELN[id].text).join('. ') + '.';
  return modus.pakte?.length ? `Nachtpakte: ${modus.pakte.map((id) => PAKTE[id].name).join(', ')}.` : welt.text;
}

const raeumeAuf = (s) => Object.assign(s, { klingen: [], strahlen: [], lichter: [], spur: [], bluete: null, kraft: null });

/** Weiter in den nächsten Abschnitt; heilt einen Teil und holt Gefallene zurück. */
export function naechsteWelt(G) {
  if (G.abschnitt >= ablauf(G).abschnitte - 1) return false;
  G.ergebnis = null;
  for (const s of G.spieler) belebe(G, s, 0.5);
  betreteAbschnitt(G, G.abschnitt + 1);
  for (const s of G.spieler) if (!s.weg) s.p.hp = Math.min(s.stats.hp, s.p.hp + s.stats.hp * 0.5);
  return true;
}

/** eingabe: die Eingabe eines Spielers oder eine Liste, ein Eintrag je Spieler. */
export function update(G, dtEcht, eingabe) {
  const eingaben = [eingabe].flat();
  dtEcht = Math.min(0.1, dtEcht);
  G.shake = Math.max(0, G.shake - dtEcht * 1.9);
  if (G.frei) G.stop = G.zeitlupe = 0; // die Zeit läuft für alle gleich weiter
  if (G.stop > 0) { G.stop -= dtEcht; return; }
  if (G.zeitlupe > 0) { G.zeitlupe -= dtEcht; dtEcht *= 0.35; }
  // Bei niedriger Bildrate mehrere kleine Schritte: gleiche Treffer, gleiches Tempo
  const n = Math.ceil(dtEcht / MAX_DT);
  for (let i = 0; i < n && !G.ergebnis; i++) schritt(G, dtEcht / n, eingaben);
}

const STILL = { x: 0, y: 0 };
function schritt(G, dt, eingaben) {
  const A = ablauf(G);
  G.zeit += dt;
  if (!G.boss && !G.bossTot) G.stageZeit += dt;
  G.gitter.rebuild(G.gegner);

  for (const z of G.zeitplan) z.t -= dt;
  const faellig = G.zeitplan.filter((z) => z.t <= 0);
  if (faellig.length) { G.zeitplan = G.zeitplan.filter((z) => z.t > 0); for (const z of faellig) als(G, z.von, () => z.fn(G)); }

  for (const s of G.spieler) {
    if (s.waehlt) continue; const ein = eingaben[s.nr] || STILL;
    if (s.p.hp > 0) als(G, s, () => bewegeHeld(G, dt, ein)); else { raeumeAuf(s); if (s.p.unten) als(G, s, () => { bewegeGeist(G, dt, ein); wirkeGeist(G); }); }
  }
  halteZusammen(G);
  if (G.spieler.length > 1) rette(G, dt);
  if (!G.zugabe) A.schritt?.(G, dt); schrittZugabe(G, dt); himmel(G, dt); erzadern(G, dt); schaetze(G);
  wellen(G, dt);
  if (istBossZeit(G)) rufeBoss(G);
  bewegeGegner(G, dt);
  bewegeBoss(G, dt);
  for (const s of lebende(G)) if (!s.waehlt) als(G, s, () => { wirkeFaehigkeiten(G, dt); wirkeRelikte(G, dt); wirkeKraft(G, dt); });
  for (const s of G.spieler) if (!s.weg) als(G, s, () => bewegeBegleiter(G, dt));
  bewegeMinen(G, dt);
  bewegeSchuesse(G, dt);
  bewegeFeindschuesse(G, dt);
  bewegeZonen(G, dt);
  bewegeWarnungen(G, dt);
  for (const s of G.spieler) if (s.bluete && (s.bluete.t += dt) > s.bluete.dauer) s.bluete = null;

  if (!G.bossTot) for (const e of [...G.gegner]) if (e.dead && !e.boss && !e.still) nachlass(G, e);
  if (G.boss?.dead) bossBesiegt(G);
  G.gegner = G.gegner.filter((e) => !e.dead && !(e.hp <= 0 && !e.boss));
  if (G.rausch.t > 0 && (G.rausch.t -= dt) <= 0) G.rausch.n = 0;
  if (A.altaere) ereignisse(G, dt);
  sternschnuppen(G, dt);
  sammeln(G, dt);
  if (G.portal && !G.spieler.some((s) => s.waehlt) && lebende(G).some(({ p }) => Math.hypot(p.x - G.portal.x, p.y - G.portal.y) < 1.8) && (G.portal.t += dt) > 0.4) G.ergebnis = G.abschnitt >= A.abschnitte - 1 ? 'sieg' : 'welt';
  if (G.siegIn > 0 && (G.siegIn -= dt) <= 0 && !G.ergebnis) G.ergebnis = 'sieg';
}

// ------------------------------------------------------------------ Gefallene Mitspieler
const RETTEN = 3, NAH = 2.4;
/** So lange braucht es, einen Gefallenen zurückzuholen: mit jedem Sturz länger, denn er kann als Geist selbst zu Hilfe schweben. */
const rettungszeit = (p) => RETTEN * (0.8 + 0.2 * Math.min(6, p.stuerze));
/** Wer bei einem Gefallenen steht, holt ihn zurück. */
function rette(G, dt) {
  for (const s of G.spieler) {
    const p = s.p;
    if (!p.unten) continue;
    const helfer = lebende(G).find(({ p: q }) => Math.hypot(q.x - p.x, q.y - p.y) < NAH);
    p.rettung = Math.max(0, p.rettung + (helfer ? dt / rettungszeit(p) : -dt * 0.12));
    if (p.rettung < 1) continue;
    helfer.gerettet++;
    belebe(G, s, 0.45);
    als(G, s, () => flaeche(G, p.x, p.y, 5, 20, { kick: 22, weg: true, src: 'sonst', farbe: '#ffd45a' }));
  }
}
function belebe(G, s, anteil) {
  if (!s.p.unten) return;
  Object.assign(s.p, { unten: false, rettung: 0, hp: s.stats.hp * anteil, schutz: 2.5, mx: 0, my: 0 });
  emit(G, 'gerettet', { x: s.p.x, y: s.p.y });
}

function bossBesiegt(G) {
  const b = G.boss, A = ablauf(G);
  G.boss = null; G.bossTot = true;
  G.zeitlupe = 1.6; wucht(G, 0.22, 1);
  // Mit dem Fürsten vergeht sein Gefolge
  for (const e of G.gegner) if (!e.dead && e.typ !== 'erzader') { e.dead = true; emit(G, 'tod', { typ: e.typ, x: e.x, y: e.y, h: 0, vx: (e.x - b.x) * 0.8, vy: (e.y - b.y) * 0.8, r: e.r, s: e.s, face: e.face, farbe: e.farbe, zeit: e.clipT, clip: e.clip }); }
  G.feindschuesse = []; G.warnungen = []; G.zonen = G.zonen.filter((z) => !z.feind);
  for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), v = rnd(4, 13); G.beute.push({ art: i % 3 ? 'xp' : 'muenze', wert: i % 3 ? 5 + G.weltIdx * 5 : 3, x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0 }); }
  for (const s of G.spieler) belebe(G, s, 0.5);
  legeTruhe(G, b.x, b.y + 1.5);
  G.beute.push({ art: 'herz', x: b.x + 1.5, y: b.y, vx: 0, vy: 0, t: 0 });
  G.sog = 4;
  streueErz(G, b.x, b.y, 4);
  const tor = !G.zugabe && A.bossTot(G, b); if (G.zugabe) G.bossTot = false;
  emit(G, 'bossTot', { x: b.x, y: b.y, farbe: b.farbe, name: b.name, tor });
  if (!tor) return;
  const l = Math.max(1, Math.hypot(b.x, b.y - 3) / (RADIUS - 8)), platz = freierPlatz(G, b.x / l, (b.y - 3) / l, 1.6);
  G.portal = { x: platz.x, y: platz.y, t: 0 };
  if (G.abschnitt >= A.abschnitte - 1) { G.siegZeit = G.zeit; if (A.zugabe) oeffneRiss(G); }
}

// ------------------------------------------------------------------ Aufträge und Sonnenaltäre im Wechsel
const PAUSE = 22; // Sekunden zwischen zwei Ereignissen
function ereignisse(G, dt) {
  if (G.auftrag) { if (G.boss || G.bossTot) beendeAuftrag(G); else if (schrittAuftrag(G, dt)) G.altarTakt = PAUSE; return; }
  if (!G.altar) {
    if (G.boss || G.bossTot) return;
    G.altarTakt -= dt;
    if (G.altarTakt > 0) return;
    const a = G.ereignisNr++ % 2 && naechsterAltar(G); if (!a) return starteAuftrag(G);
    G.altarWar.push(a); G.altar = { ...a, laden: 0, rest: 55 };
    emit(G, 'ansage', { text: 'Ein Sonnenaltar erwacht', art: 'altar' }); emit(G, 'altar', { x: G.altar.x, y: G.altar.y });
    return;
  }
  const A = G.altar, drin = lebende(G).some(({ p }) => Math.hypot(p.x - A.x, p.y - A.y) < A.r);
  if (drin) {
    if (A.laden === 0) umzingle(G, A.x, A.y, 14, 14);
    A.laden += dt;
  } else { A.laden = Math.max(A.laden > 0 ? 0.01 : 0, A.laden - dt * 0.5); A.rest -= dt; }
  if (A.laden >= ALTAR_LADEN) {
    G.staub += 10; for (const s of lebende(G)) als(G, s, () => heile(G, s.stats.hp * 0.25));
    segen(G);
    G.gitter.query(A.x, A.y, 11, (e) => { if (!e.boss) { e.vx += ((e.x - A.x) * 4) / e.masse; e.vy += ((e.y - A.y) * 4) / e.masse; e.langsam = 2; e.langsamF = 0.4; } });
    emit(G, 'beben', { x: A.x, y: A.y, r: 11, farbe: '#ffd45a', gross: true }); wucht(G, 0.05, 0.5);
    G.altar = null; G.altarTakt = PAUSE;
  } else if (A.rest <= 0) { emit(G, 'ansage', { text: 'Der Altar ist erloschen', art: 'altar' }); G.altar = null; G.altarTakt = PAUSE; }
}
/** Der nächste Altar, der in diesem Abschnitt noch nicht erwacht ist, wenn man rechtzeitig hinkommt. Der Weg über den Fluss zählt als Umweg. */
function naechsterAltar(G) {
  const m = anker(G), ufer = (o) => o.y < flussMitte(G.T, o.x), weit = (a) => Math.hypot(a.x - m.x, a.y - m.y) + (ufer(a) === ufer(m) ? 0 : 25);
  const [a] = G.T.altaere.filter((q) => !G.altarWar.includes(q)).sort((p, q) => weit(p) - weit(q)); return a && weit(a) < 110 ? a : null;
}
export const altarAnteil = (A) => A.laden / ALTAR_LADEN;
const segen = (G) => { for (const s of G.spieler) s.segenOffen++; };

// ------------------------------------------------------------------ Beute
/** Lässt einen Fund ausrollen oder, sobald er angezogen wird, zur Figur p fliegen. true = angekommen. */
export function bewegeBeute(b, p, dt) {
  b.t += dt;
  if (!b.zieht) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx = damp(b.vx, 0, 5, dt); b.vy = damp(b.vy, 0, 5, dt); return false; }
  b.zieht += dt;
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(34, 5 + b.zieht * 48);
  b.x += (dx / d) * v * dt; b.y += (dy / d) * v * dt;
  return d < 0.6 + v * dt;
}
const NAHES = new Set(['truhe', 'stern']); // kommt nicht geflogen, man muss hin
function sammeln(G, dt) {
  if (G.sog > 0) G.sog -= dt;
  for (const b of G.beute) {
    if (b.weg) continue;
    const p = naechsteFigur(G, b.x, b.y), R = 2.7 * p.von.stats.magnet, d = Math.hypot(p.x - b.x, p.y - b.y);
    if (!b.zieht && b.t > 0.3 && (NAHES.has(b.art) ? d < 2.4 : d < R || G.sog > 0)) b.zieht = 0.01;
    if (bewegeBeute(b, p, dt)) { b.weg = true; als(G, p.von, () => nimm(G, b)); }
  }
  G.beute = G.beute.filter((b) => !b.weg);
}

function nimm(G, b) {
  const p = G.p;
  if (b.art === 'xp') {
    G.xp += b.wert * G.stats.xp * G.schwer.xp;
    emit(G, 'xp', { wert: b.wert });
    // Erfahrung gehört der Gruppe: Alle steigen gemeinsam auf
    while (G.xp >= xpFuer(p.stufe)) { G.xp -= xpFuer(p.stufe); for (const s of G.spieler) { s.p.stufe++; s.stufenOffen++; emit(G, 'stufe', { x: s.p.x, y: s.p.y, stufe: s.p.stufe }); } }
  } else if (b.art === 'herz') heile(G, G.stats.hp * 0.3);
  else if (b.art === 'magnet') { G.sog = 1.2; emit(G, 'sog', { x: p.x, y: p.y }); }
  else if (b.art === 'muenze') { G.staub += b.wert; emit(G, 'muenze', {}); }
  else if (b.art === 'erz') { G.erz += b.wert; emit(G, 'erz', { x: p.x, y: p.y }); }
  else if (b.art === 'stern') gibKraft(G, b.wert);
  else if (b.art === 'truhe') { segen(G); emit(G, 'truhe', { x: b.x, y: b.y }); }
}

/** Ein Mitspieler hat die Online-Runde verlassen: Seine Figur verschwindet, die anderen spielen weiter. */
export function verlasse(G, s) {
  Object.assign(s, { weg: true, waehlt: false, eiOffen: 0, reliktOffen: 0, stufenOffen: 0, segenOffen: 0, startkarten: 0 });
  Object.assign(s.p, { hp: 0, unten: false, rettung: 0, rAktiv: 0, sprung: null, roll: 0, angriff: null });
  raeumeAuf(s);
  if (G.spieler.every((q) => q.p.hp <= 0)) verliere(G);
}

/** Nur für Entwicklung und Tests: den ganzen Baum des Helden auf eine Stufe setzen. */
export function gibAlles(G, stufe = 5, evo = false, weg = 'a') {
  const B = BAUM[G.held.id];
  G.faehigkeiten = Object.fromEntries(['held', 'q', 'r', ...B.faehigkeiten].map((id) => [id, stufe]));
  for (const id of B.passive) G.passive[id] = 2;
  if (evo) { G.wege = { q: weg, r: weg }; G.evo.held = true; for (const id of B.faehigkeiten) G.evo[id] = true; }
  G.stats = werteFuer(G, G.ich); G.p.hp = G.stats.hp;
}

export { STAGE_TIME, xpFuer };
