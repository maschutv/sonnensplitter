import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, update, naechsteWelt, gibAlles, STAGE_TIME } from '../game/js/spiel/spiel.js';
import { berechneWerte } from '../game/js/spiel/aufstieg.js';
import { rolle, wirkeQ, wirkeR } from '../game/js/spiel/held.js';
import { verletze, warnung, treffer } from '../game/js/spiel/kampf.js';
import { baueGelaende, schiebeHeraus, untergrund, flussMitte, RADIUS } from '../game/js/spiel/gelaende.js';
import { neuerGegner } from '../game/js/spiel/schwarm.js';
import { HELDEN } from '../game/js/daten/helden.js';
import { WELTEN } from '../game/js/daten/welten.js';

const STILL = { x: 0, y: 0 };
const laufe = (G, sek, ein = STILL, dt = 1 / 60) => { for (let t = 0; t < sek; t += dt) { update(G, dt, ein); G.ev.length = 0; } };

test('Gelände: gleicher Startwert ergibt gleiche Karte, Start und Brücken sind frei', () => {
  for (const w of WELTEN) for (const seed of [1, 2, 3]) {
    const a = baueGelaende(w, seed), b = baueGelaende(w, seed);
    assert.deepEqual(a.teile, b.teile);
    assert.ok(a.teile.filter((t) => !t.rand).length > 60, 'zu wenig Bewuchs');
    const k = { x: 0.1, y: 0, r: 0.42 }; assert.equal(schiebeHeraus(a, k), null);
    for (const br of a.bruecken) for (let y = br.y - 7; y <= br.y + 7; y += 0.5) assert.equal(schiebeHeraus(a, { x: br.x, y, r: 0.42 }), null, `Brücke versperrt (${w.id}, ${seed})`);
    assert.equal(untergrund(a, a.bruecken[0].x, a.bruecken[0].y), 'bruecke');
    assert.equal(untergrund(a, 0, flussMitte(a, 0)), 'fluss');
  }
});

test('Held verlässt die Karte nicht und läuft nicht durch Gebäude', () => {
  const G = createGame('tikk', {}, 5); G.gegner = []; G.spawnTakt = 1e9;
  G.stats.hp = G.p.hp = 1e9;
  laufe(G, 30, { x: 1, y: 0 });
  assert.ok(Math.hypot(G.p.x, G.p.y) <= RADIUS + 0.01);
  const haus = G.T.teile.find((t) => t.id === 'huette'), k = { x: haus.x + 0.2, y: haus.y, r: 0.42 };
  schiebeHeraus(G.T, k); assert.ok(Math.hypot(k.x - haus.x, k.y - haus.y) > 1.8);
});

test('Ausweichrolle macht unverwundbar, kostet eine Ladung und lädt nach', () => {
  const G = createGame('liss', {}, 1); G.p.schutz = 0; G.spawnTakt = 1e9;
  assert.ok(rolle(G, { x: 1, y: 0 })); update(G, 1 / 60, STILL);
  assert.equal(verletze(G, 50, 5, 0), false);
  assert.equal(G.p.rollen, 1);
  laufe(G, 2.6); assert.equal(G.p.rollen, 2);
  G.p.schutz = 0; assert.equal(verletze(G, 10, 5, 0), true);
});

test('Jeder Held trifft mit Grundangriff, Q und R', () => {
  for (const h of HELDEN) {
    const G = createGame(h.id, {}, 2); G.stats.hp = G.p.hp = 1e9; G.spawnTakt = 1e9;
    const hin = () => { for (let i = 0; i < 6; i++) { const e = neuerGegner(G, 'brocken', 2.6 + i * 0.5, i - 3); e.hp = e.maxHp = 1e7; e.auftritt = 1; } };
    hin();
    const mit = (sek) => { const v = G.schaden; laufe(G, sek, { x: 0, y: 0, zielX: 3, zielY: 0 }); return G.schaden - v; };
    assert.ok(mit(1.2) > 20, h.id + ' Grundangriff');
    const vorQ = G.quellen.q || 0; assert.ok(wirkeQ(G)); mit(2); assert.ok((G.quellen.q || 0) > vorQ, h.id + ' Q');
    assert.equal(wirkeR(G), false, 'R ohne Ladung'); G.p.ult = 100; assert.ok(wirkeR(G)); mit(2); assert.ok(G.quellen.r > 0, h.id + ' R');
  }
});

test('Werte: Käufe und Passive wirken', () => {
  const h = HELDEN[0], a = berechneWerte(h, {}), b = berechneWerte(h, { herz: 2, eile: 1 }, { kraft: 3, sprung: 1 });
  assert.ok(b.hp > a.hp && b.cd < a.cd && b.dmg > a.dmg && b.dash === 3);
});

test('Warnung trifft nur, wer stehen bleibt', () => {
  for (const [x, soll] of [[0, true], [6, false]]) {
    const G = createGame('tikk', {}, 1); G.spawnTakt = 1e9; G.p.schutz = 0; G.p.x = x; const hp = G.p.hp;
    warnung(G, { form: 'kreis', x: 0, y: 0, r: 3, dauer: 0.4, dmg: 20 }); G.p.schutz = 0; laufe(G, 0.6);
    assert.equal(G.p.hp < hp, soll);
  }
});

test('Bossablauf: Auftritt, Muster, Wut, Sieg, Portal, nächste Welt', () => {
  const G = createGame('tikk', {}, 6); gibAlles(G, 5, true);
  for (let w = 0; w < 3; w++) {
    G.stageZeit = STAGE_TIME; G.stats.hp = G.p.hp = 1e9;
    laufe(G, 25, STILL, 1 / 30);
    if (!G.bossTot) { assert.ok(G.boss); G.boss.hp = 1; laufe(G, 6, STILL, 1 / 30); }
    assert.ok(G.bossTot, 'Boss lebt noch in Welt ' + w); assert.ok(G.portal);
    G.p.x = G.portal.x; G.p.y = G.portal.y; laufe(G, 3, STILL, 1 / 30);
    assert.equal(G.ergebnis, w === 2 ? 'sieg' : 'welt');
    if (w < 2) assert.ok(naechsteWelt(G));
  }
  assert.equal(naechsteWelt(G), false);
});

test('Volles Getümmel bleibt schnell und ohne ungültige Zahlen', () => {
  const G = createGame('liss', {}, 8); gibAlles(G, 5, true); G.stats.hp = G.p.hp = 1e9; G.stageZeit = 180; G.weltIdx = 0;
  let max = 0; const t0 = performance.now(); let n = 0;
  for (let t = 0; t < 15; t += 1 / 60, n++) { update(G, 1 / 60, { x: Math.sin(t), y: Math.cos(t * 0.7) }); G.ev.length = 0; max = Math.max(max, G.gegner.length); }
  const ms = (performance.now() - t0) / n;
  for (const e of G.gegner) assert.ok(Number.isFinite(e.x + e.y + e.hp));
  assert.ok(ms < 6, `Schritt dauert ${ms.toFixed(2)} ms`);
  console.log(`   ${ms.toFixed(2)} ms je Schritt, bis zu ${max} Gegner`);
});

test('Brams Glutsturz folgt den Lauftasten, im Stand dem Zielpunkt', () => {
  const springe = (taste) => {
    const G = createGame('bram', {}, 1); G.spawnTakt = 1e9;
    update(G, 1 / 60, { x: 0, y: 0, zielX: 6, zielY: 0 }); // Maus liegt rechts
    const { x, y } = G.p; assert.ok(wirkeQ(G, taste)); const { x1, y1 } = G.p.sprung;
    return [Math.sign(Math.round(x1 - x)), Math.sign(Math.round(y1 - y))];
  };
  assert.deepEqual(springe({ x: -1, y: 0 }), [-1, 0]);
  assert.deepEqual(springe({ x: 0, y: -1 }), [0, -1]);
  assert.deepEqual(springe({ x: 0.7, y: 0.7 }), [1, 1]);
  assert.deepEqual(springe({ x: 0, y: 0 }), [1, 0]);
});

test('Schatzorte: Truhen liegen bereit und werden einmal bewacht; Zurückgelassenes wandert mit', () => {
  const G = createGame('bram', {}, 7, { art: 'level', nr: 0 }); G.spawnTakt = 1e9; G.stats.hp = G.p.hp = 1e9;
  const truhen = () => G.beute.filter((b) => b.art === 'truhe'), n = G.schaetze.length; assert.ok(n >= 3); assert.equal(truhen().length, n);
  const [s] = G.schaetze; Object.assign(G.p, { x: s.x + 5, y: s.y }); update(G, 1 / 60, STILL);
  assert.ok(G.gegner.filter((e) => e.typ !== 'erzader').length >= 18); assert.equal(G.schaetze.length, n - 1);
  G.gegner = []; Object.assign(G.p, { x: s.x + 5, y: s.y }); update(G, 1 / 60, STILL); assert.equal(G.gegner.length, 0, 'nur einmal umzingelt');
  // sehr viel liegt am anderen Ende der Karte: Neues entsteht hier, die Summe bleibt erhalten
  G.beute = Array.from({ length: 430 }, () => ({ art: 'xp', wert: 1, x: -100, y: 0, vx: 0, vy: 0, t: 0 })); const summe = () => G.beute.filter((b) => !b.weg && b.art === 'xp').reduce((a, b) => a + b.wert, 0) + G.xp;
  const vorher = summe(), e = neuerGegner(G, 'brocken', G.p.x + 12, G.p.y); e.xp = 5; treffer(G, e, 1e9); assert.equal(summe(), vorher + 5); assert.ok(G.beute.some((b) => b.art === 'xp' && Math.abs(b.x - e.x) < 1 && b.wert > 5));
});

test('Altäre: Der nächste, der noch nicht wach war, erwacht zuerst', () => {
  const G = createGame('liss', {}, 3, { art: 'level', nr: 0 }), [a] = G.T.altaere; G.spawnTakt = 1e9; G.stats.hp = G.p.hp = 1e9; Object.assign(G.p, { x: a.x + 6, y: a.y }); G.ereignisNr = 1; G.altarTakt = 0.01;
  update(G, 1 / 30, STILL); assert.equal(G.altar?.x, a.x); assert.deepEqual(G.altarWar, [a]);
});
