// Waffen, Sternerz, Titanenjagd, Zugabe und das Merken und Verbannen von Karten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createGame, update, naechsteWelt } from '../game/js/spiel/spiel.js';
import { ANGRIFF } from '../game/js/spiel/angriffe.js';
import { neuerGegner } from '../game/js/spiel/schwarm.js';
import { treffer, verletze } from '../game/js/spiel/kampf.js';
import { rufeBoss } from '../game/js/spiel/bosse.js';
import { Austeilung } from '../game/js/spiel/austeilung.js';
import { angeboteFuer, gleicheKarte, merkbar, verbannbar } from '../game/js/spiel/aufstieg.js';
import { ziele } from '../game/js/spiel/ziele.js';
import { liesPaket, schreibeWelt } from '../game/js/netz/abbild.js';
import { HELDEN } from '../game/js/daten/helden.js';
import { BOSSE } from '../game/js/daten/gegner.js';
import { LOHN, PRUEFUNGEN, SOLL, TITANEN } from '../game/js/daten/titanen.js';
import { MAX_SCHAERFE, SCHAERFEPREIS, SCHMIEDEPREIS, WAFFEN, WAFFEN_JE_HELD } from '../game/js/daten/waffen.js';
import { ausruestung, erzpreis, pruefe, schmiede, trage, verbuche } from '../game/js/core/speicher.js';

const DT = 1 / 30, STILL = { x: 0, y: 0 }, LAUF = { nr: 1, abschnitt: 0, zeit: 1 };
const spiel = (held = 'bram', gekauft = {}, modus = { art: 'level', nr: 0 }, seed = 5) => { const G = createGame(held, gekauft, seed, modus); for (const s of G.spieler) { s.startkarten = 0; s.p.schutz = 1e9; } Object.assign(G, { sternTakt: 1e9, altarTakt: 1e9, ereignisTakt: 1e9, naechsterElite: 1e9 }); return G; };
const laufe = (G, sek, tu) => { for (let t = 0; t < sek && !G.ergebnis; t += DT) { update(G, DT, G.spieler.map(() => STILL)); tu?.(G.ev); G.ev.length = 0; } };
const leere = (G) => { G.gegner.length = 0; G.schwer.zahl = 0; G.aderTakt = 1e9; };

test('Waffen: Daten, Verhalten und Modelle passen zusammen', () => {
  for (const { id } of HELDEN) {
    assert.equal(WAFFEN[id].length, WAFFEN_JE_HELD); assert.equal(ANGRIFF[id].length, WAFFEN_JE_HELD);
    WAFFEN[id].forEach((w, nr) => { assert.ok(w.waffe && w.name && w.text, id + nr); assert.ok(!nr || w.meister, id + nr); assert.ok(existsSync(new URL(`../game/assets/modelle/${id}${nr || ''}.bin`, import.meta.url)), id + nr); });
  }
  for (const t of TITANEN) assert.ok(BOSSE[t] && existsSync(new URL(`../game/assets/modelle/${t}.bin`, import.meta.url)), t);
});

test('Jede Waffe trifft einen Gegner in ihrer Reichweite, auch als Meister', () => {
  for (const { id } of HELDEN) for (let waffe = 0; waffe < WAFFEN_JE_HELD; waffe++) for (const meister of [false, true]) {
    const G = spiel(id, { waffe }); leere(G); assert.equal(G.held.angriff.waffe, WAFFEN[id][waffe].waffe); if (meister) G.evo.held = true;
    const e = neuerGegner(G, 'brocken', 2.4, 0); e.hp = e.maxHp = 1e6; e.speed = 0; laufe(G, 4); assert.ok(e.hp < 1e6 - 20, `${id} ${waffe} ${meister}`); assert.ok(G.quellen.held > 0);
  }
});

test('Schärfe hebt den Schaden der Waffe', () => {
  const schaden = (schaerfe) => { const G = spiel('bram', { schaerfe }); leere(G); G.stats.crit = 0; let s = 0; for (let i = 0; i < 300; i++) { const e = neuerGegner(G, 'brocken', 3, 0); e.hp = 1e6; s += treffer(G, e, 100, { src: 'held' }); } return s; };
  assert.ok(schaden(4) > schaden(0) * 1.2);
});

test('Schmieden: Preis, Schärfen bis zum Ende, nur geschmiedete Waffen lassen sich tragen', () => {
  const s = pruefe(null), S = s.schrein.liss; assert.equal(schmiede(s, 'liss', 1), false); assert.equal(trage(s, 'liss', 1), false);
  S.erz = SCHMIEDEPREIS + SCHAERFEPREIS.reduce((a, b) => a + b); assert.ok(schmiede(s, 'liss', 1)); assert.equal(S.waffe, 1); assert.equal(s.schrein.bram.waffen[1], 0);
  for (let i = 0; i < MAX_SCHAERFE; i++) assert.ok(schmiede(s, 'liss', 1)); assert.equal(S.erz, 0); assert.equal(erzpreis(S.waffen[1]), 0); S.erz = 1e5; assert.equal(schmiede(s, 'liss', 1), false);
  assert.deepEqual([ausruestung(s, 'liss').waffe, ausruestung(s, 'liss').schaerfe], [1, MAX_SCHAERFE]); assert.ok(trage(s, 'liss', 0)); assert.equal(ausruestung(s, 'liss').schaerfe, 0); assert.deepEqual(pruefe(JSON.parse(JSON.stringify(s))).schrein, s.schrein);
});

test('Spielstand: erfundene Waffen und Werte werden abgewiesen', () => {
  const w = (o) => pruefe({ schrein: { oona: o } }).schrein.oona;
  assert.deepEqual([w({ waffen: [0, 99, -3], waffe: 1 }).waffen, w({ waffen: [1, 0, 0], waffe: 2 }).waffe, w({ waffen: 'x', waffe: '1', erz: -5 }).erz], [[1, MAX_SCHAERFE + 1, 0], 0, 0]);
});

test('Erzadern: tun nichts, zerspringen und geben Sternerz', () => {
  const G = spiel(); leere(G); const e = neuerGegner(G, 'erzader', 3, 0); let hin = false; laufe(G, 12, () => { if (e.dead && !hin) { hin = true; G.sog = 5; } }); assert.ok(e.dead); assert.ok(G.erz >= 3, `${G.erz}`); assert.equal(e.x, 3);
});

test('Titanenjagd: drei Steine zur Wahl, Prüfungen wecken, Lohn und Tor', () => {
  for (let seed = 1; seed < 7; seed++) {
    const G = spiel('bram', {}, { art: 'titan' }, seed), J = G.jagd; leere(G); assert.equal(J.steine.length, 3); assert.equal(new Set(J.steine.map((s) => s.typ)).size, 3); assert.equal(ziele(G).filter((z) => z.immer).length, 3);
    const s = J.steine[seed % 3], { erz, staub } = G; Object.assign(G.p, { x: s.x, y: s.y }); laufe(G, 1.6); assert.equal(J.phase, 'pruefung'); assert.equal(J.titan, s.typ);
    laufe(G, 5); assert.ok(J.proben.length > 0); J.punkte = SOLL; laufe(G, 3.2); assert.equal(J.phase, 'kampf'); assert.equal(G.boss.typ, s.typ);
    G.boss.hp = 1; const b = G.boss; Object.assign(b, { schirm: 0, tief: false, unverwundbar: false }); treffer(G, b, 1e9); laufe(G, 1); assert.equal(J.phase, 'erlegt'); assert.ok(G.portal); assert.deepEqual(G.erlegt, [s.typ]);
    G.sog = 5; laufe(G, 4); const lohn = LOHN[s.lohn]; assert.ok({ erz: G.erz > erz + 4, relikt: G.ich.reliktOffen >= 1, segen: G.ich.segenOffen >= 3, staub: G.staub >= staub + 90 }[lohn.id], lohn.id);
    naechsteWelt(G); assert.equal(G.jagd.phase, 'wahl'); assert.ok(!G.jagd.steine.some((q) => q.typ === s.typ), 'schon erlegt');
  }
});

test('Titanenjagd: jede Prüfung lässt sich bestehen', () => {
  PRUEFUNGEN.forEach((P, art) => {
    const G = spiel('bram', {}, { art: 'titan' }), J = G.jagd; leere(G); Object.assign(J, { phase: 'pruefung', titan: 'karrak', steine: [], proben: [{ x: G.p.x, y: G.p.y, art, laden: 0 }], punkte: 30 }); laufe(G, 1); assert.ok(G.gegner.length, P.id);
    if (P.id === 'fuerst') assert.notEqual(G.boss.typ, 'karrak'); const vorher = J.punkte; J.neuIn = 1e9; for (const e of [...G.gegner]) { Object.assign(e, { unverwundbar: false, schirm: 0, hp: 1 }); treffer(G, e, 1e9); } laufe(G, 1); assert.ok(J.punkte >= Math.min(SOLL, vorher + P.punkte), P.id); assert.equal(J.phase, 'pruefung');
  });
});

test('Titanen: jedes Muster läuft durch, unter der Erde und im Panzer sind sie geschützt', () => {
  for (const typ of ['karrak', 'ysmir', 'korvath']) { const G = spiel(); leere(G); rufeBoss(G, typ); const b = G.boss; b.hp = b.maxHp = 1e9; let schirm = false, tief = false; laufe(G, 45, () => { schirm ||= b.schirm > 0; tief ||= !!b.tief; assert.ok(Number.isFinite(b.x + b.y)); }); assert.equal(schirm, typ === 'karrak'); assert.equal(tief, typ === 'ysmir'); assert.ok(!b.dead); }
  const G = spiel(); leere(G); rufeBoss(G, 'ysmir'); G.boss.tief = true; assert.equal(treffer(G, G.boss, 50), 0);
});

test('Zugabe: Nach dem Sieg geht es im Nachtriss weiter, ein Sturz bleibt ein Sieg', () => {
  const G = spiel('bram', {}, { art: 'level', nr: 0 }); leere(G); rufeBoss(G, 'grimmwurz'); laufe(G, 2); Object.assign(G.boss, { unverwundbar: false, hp: 1 }); treffer(G, G.boss, 1e9); laufe(G, 1); assert.ok(G.portal && G.riss && G.siegZeit !== null);
  Object.assign(G.p, { x: G.riss.x, y: G.riss.y }); laufe(G, 3); // kurz nach dem Todesstoß läuft die Zeit langsamer
  assert.ok(G.zugabe && !G.riss && G.portal); const { hp } = G.schwer; laufe(G, 70); assert.ok(G.zugabe.stufe >= 3); assert.ok(G.schwer.hp > hp); assert.ok(G.boss, 'ein Fürst kommt');
  G.p.schutz = 0; G.p.hp = 1; G.stats.leben2 = 0; G.ich.relikte = {}; for (let i = 0; i < 8 && !G.ergebnis; i++) { G.p.schutz = 0; G.p.hp = 1; verletze(G, 9999, 1, 0); laufe(G, 0.1); } assert.equal(G.ergebnis, 'sieg');
  const s = pruefe(null); verbuche(s, G.modus, { sieg: true, zeit: G.siegZeit, zugabe: G.zugabe.t, welle: 0, kristall: 0, kills: 1, welt: 0 }); assert.ok(s.beste.zugabe >= 70); assert.ok(s.beste.level[0] <= 10, 'die Zeit bis zum Sieg zählt');
});

test('Karten merken: bleibt beim Mischen liegen und kostet erst dann', () => {
  const G = spiel(); G.ich.stufenOffen = 2; let hand; const A = new Austeilung(G, { zeige: (_s, h) => { hand = h; }, genommen() {}, fertig() {}, alle() {} }), i = hand.angebote.findIndex(merkbar), a = hand.angebote[i]; assert.ok(i >= 0);
  A.merke(G.ich, i, hand.id); assert.equal(hand.gemerkt, i); assert.equal(G.ich.merken, 3); A.merke(G.ich, i, hand.id); assert.equal(hand.gemerkt, null); A.merke(G.ich, i, hand.id); A.mische(G.ich, hand.id); assert.equal(G.ich.merken, 2); assert.ok(hand.angebote.some((b) => gleicheKarte(a, b)));
  const k = hand.angebote.findIndex((b) => gleicheKarte(a, b)); A.merke(G.ich, k, hand.id); A.nimm(G.ich, (k + 1) % hand.angebote.length, hand.id); assert.ok(hand.angebote.some((b) => gleicheKarte(a, b)), 'kommt in der nächsten Hand wieder'); assert.equal(G.ich.merken, 1);
});

test('Karten verbannen: sofort Ersatz und nie wieder', () => {
  const G = spiel('tikk'); G.ich.stufenOffen = 1; let hand; const A = new Austeilung(G, { zeige: (_s, h) => { hand = h; }, genommen() {}, fertig() {}, alle() {} }); let i = -1; for (let n = 0; n < 40 && i < 0; n++) { i = hand.angebote.findIndex(verbannbar); if (i < 0) { G.ich.neuMischen = 1; A.mische(G.ich, hand.id); } }
  const a = hand.angebote[i], n = hand.angebote.length; A.verbanne(G.ich, i, hand.id); assert.equal(G.ich.verbannen, 2); assert.equal(hand.angebote.length, n); assert.ok(!hand.angebote.some((b) => b.id === a.id));
  for (let j = 0; j < 300; j++) assert.ok(!angeboteFuer(G, 'stufe').some((b) => b.id === a.id)); G.ich.verbannen = 0; const vorher = hand.angebote; A.verbanne(G.ich, 0, hand.id); assert.equal(hand.angebote, vorher);
});

test('Jagd, Riss und Zugabe kommen beim Mitspieler an', () => {
  const G = spiel('bram', {}, { art: 'titan' }); let w = liesPaket(schreibeWelt(G, LAUF, { nr: 0, seit: 0 })).welt; assert.equal(w.jagd.phase, 'wahl'); assert.deepEqual(w.jagd.steine.map((s) => [s.typ, s.lohn]), G.jagd.steine.map((s) => [s.typ, s.lohn]));
  Object.assign(G.jagd, { phase: 'pruefung', titan: 'ysmir', steine: [], proben: [{ x: 4, y: 5, art: 1, laden: 0.5 }], punkte: 42 }); G.erz = 9; G.riss = { x: 1, y: 2, laden: 0.5 }; G.zugabe = { t: 33, stufe: 1, fuerstIn: 1 };
  w = liesPaket(schreibeWelt(G, LAUF, { nr: 0, seit: 0 })).welt; assert.equal(w.jagd.titan, 'ysmir'); assert.equal(w.jagd.proben[0].art, 1); assert.ok(Math.abs(w.jagd.punkte - 42) <= 1); assert.equal(w.erz, 9); assert.ok(w.riss && Math.abs(w.zugabe.t - 33) < 1);
});
