// Fertigkeitenbaum: jeder Held hat eigene Fähigkeiten, Q und R eigene Äste mit zwei Wegen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, update } from '../game/js/spiel/spiel.js';
import { zieheAngebote, nimmAngebot } from '../game/js/spiel/aufstieg.js';
import { wirkeQ, wirkeR } from '../game/js/spiel/held.js';
import { neuerGegner } from '../game/js/spiel/schwarm.js';
import { FAEHIGKEITEN, PASSIVE, MAX_STUFE } from '../game/js/daten/ausbau.js';
import { buendeVon } from '../game/js/daten/buende.js';
import { BAUM, WEG_AB, besitzer } from '../game/js/daten/baum.js';
import { HELDEN } from '../game/js/daten/helden.js';

const STILL = { x: 0, y: 0, zielX: 3, zielY: 0 };
const laufe = (G, sek, ein = STILL, dt = 1 / 60) => { for (let t = 0; t < sek; t += dt) { update(G, dt, ein); G.ev.length = 0; } };
/** Held steht unverwundbar in einem Kreis zäher Gegner, neue kommen nicht nach. */
function ring(held, hp = 1e7) {
  const G = createGame(held, {}, 3); G.stats.hp = G.p.hp = 1e9; G.spawnTakt = 1e9;
  for (let i = 0; i < 24; i++) { const e = neuerGegner(G, 'tintling', Math.cos(i) * (1.5 + i * 0.25), Math.sin(i) * (1.5 + i * 0.25)); e.hp = e.maxHp = hp; }
  return G;
}

test('Jede Fähigkeit gehört genau einem Helden und kann sich entwickeln', () => {
  const alle = HELDEN.flatMap((h) => BAUM[h.id].faehigkeiten);
  assert.equal(new Set(alle).size, alle.length, 'keine Fähigkeit doppelt vergeben');
  assert.deepEqual([...alle].sort(), Object.keys(FAEHIGKEITEN).sort());
  for (const id of alle) { const F = FAEHIGKEITEN[id], B = BAUM[besitzer(id)]; assert.ok(B.passive.includes(F.passiv), `${id} braucht ${F.passiv}`); for (const k of ['cd', 'dmg', 'n']) assert.equal(F[k].length, MAX_STUFE); }
  for (const h of HELDEN) { assert.equal(BAUM[h.id].faehigkeiten.length, 5); for (const p of BAUM[h.id].passive) assert.ok(PASSIVE[p]); }
});

test('Jede Fähigkeit macht Schaden, mit und ohne Entwicklung', () => {
  for (const id in FAEHIGKEITEN) for (const evo of [false, true]) {
    const G = ring(besitzer(id)); G.p.cdAngriff = 1e9;
    G.faehigkeiten = { held: 1, q: 1, r: 1, [id]: 5 }; if (evo) G.evo[id] = true;
    laufe(G, 6);
    assert.ok(G.quellen[id] > 50, `${id} evo=${evo}: ${G.quellen[id]}`);
    for (const e of G.gegner) assert.ok(Number.isFinite(e.x + e.y + e.hp), id);
  }
});

test('Angebote kommen nur aus dem Baum des Helden, nie doppelt', () => {
  for (const h of HELDEN) {
    const G = createGame(h.id, {}, 4), B = BAUM[h.id]; G.p.stufe = 20;
    for (let i = 0; i < 90; i++) {
      const a = zieheAngebote(G); assert.ok(a.length >= 2 && a.length <= 3); assert.equal(new Set(a.map((x) => x.art + x.id + (x.weg || ''))).size, a.length);
      for (const x of a) assert.ok(['held', 'q', 'r', 'heilung', 'gold', ...B.faehigkeiten, ...B.passive, ...buendeVon(h.id)].includes(x.id), `${h.id}: ${x.id}`);
      nimmAngebot(G, a[i % a.length]);
      assert.ok(Object.values(G.faehigkeiten).every((s) => s <= MAX_STUFE));
    }
    // Nach genug Karten ist der ganze Baum erreicht
    for (let i = 0; i < 90; i++) nimmAngebot(G, zieheAngebote(G)[0]);
    assert.ok(G.wege.q && G.wege.r); for (const id of ['held', 'q', 'r', ...B.faehigkeiten]) assert.equal(G.faehigkeiten[id], MAX_STUFE, id);
    for (const id of ['held', ...B.faehigkeiten]) assert.ok(G.evo[id], id);
  }
});

test('Entwicklung und Gabelung erscheinen zuerst; ein Weg gilt für den ganzen Lauf', () => {
  const G = createGame('tikk', {}, 4); G.faehigkeiten.blitz = MAX_STUFE; G.passive.eile = 1;
  assert.deepEqual(zieheAngebote(G)[0], { art: 'evo', id: 'blitz', stufe: MAX_STUFE });
  G.faehigkeiten.q = WEG_AB;
  const a = zieheAngebote(G); assert.deepEqual(a.map((x) => x.art + (x.weg ?? '')), ['wega', 'wegb', 'evo']);
  nimmAngebot(G, a[1]); assert.equal(G.wege.q, 'b'); assert.equal(G.wege.r, null);
  assert.ok(zieheAngebote(G).every((x) => x.art !== 'weg'));
});

test('Q und R werden getrennt stärker, und jeder Weg wirkt', () => {
  const miss = (held, ast, stufe, weg, hp) => {
    const G = ring(held, hp); G.p.cdAngriff = 1e9; G.faehigkeiten[ast] = stufe; G.wege[ast] = weg; G.p.ult = 100; laufe(G, 0.05);
    assert.ok(ast === 'q' ? wirkeQ(G, { x: 1, y: 0 }) : wirkeR(G)); laufe(G, ast === 'q' ? 4 : 3);
    for (const e of G.gegner) assert.ok(Number.isFinite(e.x + e.y + e.hp), `${held} ${ast} ${weg}`);
    return { d: G.quellen[ast] || 0, G };
  };
  const mittel = (...a) => { let s = 0; for (let i = 0; i < 4; i++) s += miss(...a).d; return s / 4; };
  for (const { id } of HELDEN) for (const ast of ['q', 'r']) {
    const eins = mittel(id, ast, 1, null), fuenf = mittel(id, ast, 5, null);
    assert.ok(eins > 0 && fuenf > eins * 1.3, `${id} ${ast}: ${eins | 0} -> ${fuenf | 0}`);
    for (const weg of ['a', 'b']) assert.ok(miss(id, ast, 5, weg).d > 0, `${id} ${ast} ${weg}`);
  }
  // Der andere Ast bleibt unberührt
  const G = createGame('bram', {}, 1); G.faehigkeiten.q = 5; wirkeQ(G, { x: 1, y: 0 }); assert.ok(G.p.qMax < 7 * 0.8); assert.equal(G.faehigkeiten.r, 1);
});

test('Besondere Wege: Doppelsprung, Wanderblüte, Mutterwurzel, Blutmond', () => {
  const S = createGame('bram', {}, 1); S.spawnTakt = 1e9; S.wege.q = 'b'; laufe(S, 0.05);
  assert.ok(wirkeQ(S, { x: 1, y: 0 })); laufe(S, 0.6); assert.ok(wirkeQ(S, { x: -1, y: 0 }), 'zweiter Sprung'); laufe(S, 0.6); assert.equal(wirkeQ(S, { x: 1, y: 0 }), false, 'kein dritter');
  const V = createGame('bram', {}, 1); V.spawnTakt = 1e9; V.wege.q = 'b'; laufe(V, 0.05); wirkeQ(V, { x: 1, y: 0 }); laufe(V, 3); assert.ok(V.p.qCd > 3, 'ungenutzt verfällt er und lädt voll');
  const B = ring('oona'); B.wege.r = 'b'; B.p.ult = 100; wirkeR(B); laufe(B, 2.5, { x: 1, y: 0 }); assert.ok(Math.hypot(B.bluete.x - B.p.x, B.bluete.y - B.p.y) < 4, 'Blüte folgt');
  const M = createGame(['oona', 'liss'], {}, 3); M.spawnTakt = 1e9; const [o, l] = M.spieler; o.wege.q = 'b'; o.p.hp = l.p.hp = 20;
  for (let i = 0; i < 10; i++) neuerGegner(M, 'brocken', 4 + i * 0.2, 0); laufe(M, 0.05, [STILL, STILL]); o.p.schutz = l.p.schutz = 9; assert.ok(wirkeQ(M)); laufe(M, 0.4, [STILL, STILL]); assert.ok(o.p.hp > 24 && l.p.hp > 24, 'heilt beide');
  const T = ring('liss', 5); T.wege.r = 'b'; T.p.ult = 100; wirkeR(T); laufe(T, 1); assert.ok(T.p.rPlus > 0);
});
