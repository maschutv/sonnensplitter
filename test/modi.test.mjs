// Spielarten, Freischaltung und gemeinsames Spiel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, update, naechsteWelt } from '../game/js/spiel/spiel.js';
import { verletze } from '../game/js/spiel/kampf.js';
import { als } from '../game/js/spiel/spieler.js';
import { naechsteKarte, zieheAngebote, nimmAngebot } from '../game/js/spiel/aufstieg.js';
import { WACHT_WELLEN } from '../game/js/spiel/modi.js';
import { MODI, LEVEL, REGELN, tagesprobe, heute } from '../game/js/daten/modi.js';
import { pruefe, verbuche, levelOffen, weltOffen } from '../game/js/core/speicher.js';
import { steuere, waehleKarten, lauf as lauf1 } from './robo.mjs';

const STILL = { x: 0, y: 0 };
const laufe = (G, sek, ein = STILL, dt = 1 / 60) => { for (let t = 0; t < sek && !G.ergebnis; t += dt) { update(G, dt, ein); G.ev.length = 0; } };
const lauf = { sieg: true, zeit: 200, welle: 0, kristall: 0, kills: 10, welt: 0 };
const modusFuer = (art) => (art === 'tag' ? tagesprobe('2026-12-24') : { art, nr: 0, welt: 0 });

test('Level: das nächste öffnet sich erst nach einem Sieg im vorigen', () => {
  const s = pruefe(null); assert.ok(levelOffen(s, 0)); assert.ok(!levelOffen(s, 1));
  assert.equal(verbuche(s, { art: 'level', nr: 0 }, { ...lauf, sieg: false }).frei, null); assert.ok(!levelOffen(s, 1), 'Niederlage darf nichts öffnen');
  assert.equal(verbuche(s, { art: 'reise' }, lauf).frei, null); assert.ok(!levelOffen(s, 1), 'andere Spielarten öffnen keine Level');
  for (let nr = 0; nr < LEVEL.length; nr++) { assert.ok(levelOffen(s, nr) && !levelOffen(s, nr + 1)); assert.equal(verbuche(s, { art: 'level', nr }, lauf).frei, nr + 1 < LEVEL.length ? nr + 1 : null); }
  assert.equal(verbuche(s, { art: 'level', nr: 0 }, lauf).frei, null, 'schon Geschafftes öffnet nichts neu'); assert.equal(s.level, LEVEL.length);
});

test('Spielstand: alte Stände werden übernommen, Unsinn öffnet nichts', () => {
  assert.equal(pruefe({ rekord: { welt: 2, siege: 0 } }).level, 1); assert.equal(pruefe({ rekord: { welt: 3, siege: 2 } }).level, 3); assert.equal(pruefe({}).level, 0);
  for (const roh of [{ level: 'x' }, { level: NaN }, { level: -4 }, { beste: 5, wahl: 7 }, { beste: { level: 'abc', endlos: { 0: 9 }, tag: { datum: '<b>' } }, wahl: { art: '__proto__', nr: 8, welt: 2 } }]) {
    const s = pruefe(roh); assert.equal(s.level, 0); assert.equal(s.wahl.art, 'level'); assert.equal(s.wahl.nr, 0); assert.equal(s.wahl.welt, 0); assert.deepEqual(s.beste.level, Array(9).fill(0)); assert.equal(s.beste.tag.datum, ''); assert.ok(!weltOffen(s, 1));
  }
  const s = pruefe({ level: 99 }); assert.equal(s.level, 9); assert.deepEqual(pruefe(JSON.parse(JSON.stringify(s))), s, 'Speichern und Laden ändert nichts');
});

test('Fürstenjagd: jeder Fürst erbt Angriffe, alte Bestzeiten bleiben getrennt erhalten', () => {
  const muster = [], { G } = lauf1('bram', { modus: { art: 'jagd' }, maxZeit: 900, proSchritt(G) { for (const s of G.spieler) { s.p.schutz = 9; } if (G.boss) { muster[G.weltIdx] = G.boss.muster; if (G.boss.zustand === 'jagt') G.boss.hp = Math.min(G.boss.hp, 1); } } });
  assert.equal(G.ergebnis, 'sieg'); assert.deepEqual(muster.map((m) => m.length), [4, 5, 7]); assert.ok(!muster[0].includes('regen') && muster[1].includes('wurzeln') && muster[2].includes('regen'));
  const alt = pruefe({ beste: { jagd: 196 } }); assert.equal(alt.beste.jagd, 0); assert.equal(alt.beste.jagdAlt, 196);
  assert.ok(verbuche(alt, { art: 'jagd' }, { ...lauf, zeit: 400 }).bestwert); const neu = pruefe(JSON.parse(JSON.stringify(alt))); assert.equal(neu.beste.jagd, 400); assert.equal(neu.beste.jagdAlt, 196);
});

test('Bestwerte: nur bessere zählen', () => {
  const s = pruefe(null), e = { art: 'endlos', welt: 0 };
  assert.ok(verbuche(s, e, { ...lauf, sieg: false, welle: 7 }).bestwert); assert.ok(!verbuche(s, e, { ...lauf, sieg: false, welle: 5 }).bestwert); assert.equal(s.beste.endlos[0], 7);
  verbuche(s, { art: 'jagd' }, lauf); assert.ok(!verbuche(s, { art: 'jagd' }, { ...lauf, zeit: 300 }).bestwert); assert.ok(verbuche(s, { art: 'jagd' }, { ...lauf, zeit: 150 }).bestwert);
  verbuche(s, tagesprobe('2026-01-01'), lauf); assert.ok(verbuche(s, tagesprobe('2026-01-02'), { ...lauf, zeit: 500 }).bestwert, 'neuer Tag beginnt von vorn');
});

test('Tagesprobe: am selben Tag immer gleich, stets zwei verschiedene gültige Regeln', () => {
  const orte = new Set(), regeln = new Set();
  for (let i = 0; i < 400; i++) { const d = heute(new Date(2026, 0, 1 + i)), t = tagesprobe(d); assert.deepEqual(t, tagesprobe(d)); assert.notEqual(t.regeln[0], t.regeln[1]); assert.ok(t.regeln.every((r) => REGELN[r])); orte.add(t.welt); t.regeln.forEach((r) => regeln.add(r)); }
  assert.equal(orte.size, 3); assert.equal(regeln.size, Object.keys(REGELN).length);
});

for (const { id } of MODI) test(`${id}: läuft allein und zu viert ohne ungültige Zahlen`, () => {
  for (const helden of [['bram'], ['bram', 'liss', 'oona', 'tikk']]) {
    const G = createGame(helden, {}, 5, modusFuer(id));
    for (let t = 0; t < 45 && G.ergebnis !== 'gefallen'; t += 1 / 30) {
      if (G.ergebnis === 'welt') naechsteWelt(G); waehleKarten(G);
      update(G, 1 / 30, G.spieler.map((s) => (s.p.hp > 0 ? als(G, s, () => steuere(G)) : null))); G.ev.length = 0;
    }
    assert.ok(G.kills > 0); assert.equal(G.spieler.length, helden.length);
    for (const o of [...G.gegner, ...G.beute, ...G.spieler.map((s) => s.p)]) assert.ok(Number.isFinite(o.x + o.y));
    for (const s of G.spieler) assert.ok(Number.isFinite(s.p.hp) && s.p.hp <= s.stats.hp);
  }
});

test('Endlose Nacht: Wellen steigen, jede fünfte bringt einen Fürsten, danach geht es weiter', () => {
  const G = createGame('tikk', {}, 2, { art: 'endlos', welt: 0 }); const fuersten = [];
  for (let n = 1; n <= 16; n++) {
    G.wellenRest = 0; G.stats.hp = G.p.hp = 1e9; laufe(G, 0.1); assert.equal(G.welle, n); assert.equal(!!G.boss, n % 5 === 0, `Welle ${n}`);
    if (G.boss) { fuersten.push(G.boss.typ); G.boss.dead = true; laufe(G, 4, STILL, 1 / 30); assert.equal(G.portal, null); assert.equal(G.bossTot, false); }
  }
  assert.equal(new Set(fuersten).size, 3); assert.equal(G.ergebnis, null);
});

test('Sonnenwacht: Kristall zerbricht oder wird nach dem letzten Fürsten gerettet', () => {
  const V = createGame('tikk', {}, 2, { art: 'wacht', welt: 0 }); V.p.x = 30; V.stats.hp = V.p.hp = 1e9; V.stein.hp = 1; laufe(V, 60, STILL, 1 / 30); assert.equal(V.ergebnis, 'gefallen'); assert.ok(V.p.hp > 0);
  const G = createGame('tikk', {}, 2, { art: 'wacht', welt: 1 }); G.welle = WACHT_WELLEN - 1; G.wellenRest = 0; laufe(G, 0.1); assert.ok(G.boss); G.boss.dead = true; laufe(G, 8, STILL, 1 / 30); assert.equal(G.ergebnis, 'sieg');
});

test('Koop: Gefallene lassen sich retten, erst wenn alle liegen ist Schluss', () => {
  const G = createGame(['bram', 'liss'], {}, 3); G.spawnTakt = 1e9; const [a, b] = G.spieler;
  const faelle = (s) => { s.p.schutz = 0; s.p.roll = 0; s.p.hp = 1; verletze(G, 500, s.p.x + 1, s.p.y, s.p); };
  faelle(b); assert.ok(b.p.unten); assert.equal(G.ergebnis, null); b.p.x = 9; laufe(G, 1); assert.equal(b.p.rettung, 0, 'zu weit weg');
  als(G, b, () => nimmAngebot(G, { art: 'heilung' })); als(G, b, () => nimmAngebot(G, { art: 'passiv', id: 'herz', stufe: 1 })); assert.equal(b.p.hp, 0, 'Karten beleben nicht');
  a.p.x = b.p.x - 1; a.p.y = b.p.y; laufe(G, 3); assert.ok(!b.p.unten && b.p.hp > 0); assert.equal(a.gerettet, 1);
  faelle(a); assert.equal(G.ergebnis, null); faelle(b); assert.equal(G.ergebnis, 'gefallen');
});

test('Koop: jeder hat eigene Karten, eigene Eingabe, eigene Wirkung', () => {
  const G = createGame(['bram', 'bram'], {}, 3); G.spawnTakt = 1e9; const [a, b] = G.spieler;
  a.stufenOffen = 1; assert.equal(naechsteKarte(b), null); assert.equal(naechsteKarte(a), 'stufe');
  als(G, a, () => nimmAngebot(G, zieheAngebote(G).find((x) => x.art !== 'evo'))); assert.deepEqual(b.faehigkeiten, { held: 1, q: 1, r: 1 }); assert.deepEqual(b.passive, {}); assert.equal(G.ich, a);
  const x = [a.p.x, b.p.x]; laufe(G, 0.5, [STILL, { x: 1, y: 0 }]); assert.equal(a.p.x, x[0]); assert.ok(b.p.x > x[1] + 1);
  laufe(G, 12, [{ x: -1, y: 0 }, { x: 1, y: 0 }]); assert.ok(b.p.x - a.p.x <= 26.01, 'alle bleiben im Bild');
  assert.equal(createGame(['bram', 'bram', 'bram', 'bram', 'bram']).spieler.length, 4);
});
