// Tor, Truhen und Altäre müssen auf jeder Karte vom Startpunkt aus erreichbar sein; der Spielstand muss jeden Unsinn vertragen.
import test from 'node:test';
import assert from 'node:assert';
import { WELTEN } from '../game/js/daten/welten.js';
import { baueGelaende, schiebeHeraus, untergrund, RADIUS } from '../game/js/spiel/gelaende.js';
import { freierPlatz } from '../game/js/spiel/kampf.js';
import { pruefe, kaufe, preis } from '../game/js/core/speicher.js';

/** Flutet die Karte vom Start aus in 0,5-m-Schritten mit dem Radius des Helden. */
function erreichbar(T) {
  const R = 0.42, S = 0.5, n = Math.ceil((RADIUS * 2) / S), voll = new Uint8Array(n * n), id = (i, j) => j * n + i, frei = (i, j) => { const k = { x: i * S - RADIUS, y: j * S - RADIUS, r: R }; const { x, y } = k; schiebeHeraus(T, k); return Math.hypot(k.x - x, k.y - y) < 0.02; };
  const start = Math.round(RADIUS / S), liste = [[start, start]]; voll[id(start, start)] = 1;
  while (liste.length) { const [i, j] = liste.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (a >= 0 && b >= 0 && a < n && b < n && !voll[id(a, b)] && frei(a, b)) { voll[id(a, b)] = 1; liste.push([a, b]); } }
  return (x, y, nah) => { for (let a = -nah; a <= nah; a += S) for (let b = -nah; b <= nah; b += S) { if (Math.hypot(a, b) > nah) continue; const i = Math.round((x + a + RADIUS) / S), j = Math.round((y + b + RADIUS) / S); if (i >= 0 && j >= 0 && i < n && j < n && voll[id(i, j)]) return true; } return false; };
}

for (const w of WELTEN) test(`${w.name}: alles Wichtige ist erreichbar`, () => {
  for (let seed = 1; seed <= 12; seed++) {
    const T = baueGelaende(w, seed * 101), da = erreichbar(T);
    for (const a of T.altaere) assert.ok(da(a.x, a.y, a.r - 0.6), `Altar, Karte ${seed}`);
    for (let i = 0; i < 60; i++) { const a = i * 2.4, d = 54 * Math.sqrt(i / 60), t = freierPlatz({ T }, Math.cos(a) * d, Math.sin(a) * d, 1.6), k = freierPlatz({ T }, Math.cos(a) * d, Math.sin(a) * d, 0.9); assert.ok(da(t.x, t.y, 1.8), `Tor, Karte ${seed}, Punkt ${i}`); assert.ok(da(k.x, k.y, 2.3), `Truhe, Karte ${seed}, Punkt ${i}`); for (const q of [t, k]) assert.notEqual(untergrund(T, q.x, q.y), 'fluss', `im Fluss, Karte ${seed}, Punkt ${i}`); }
  }
});

test('Spielstand: beschädigte Daten werden auf gültige Werte gebracht', () => {
  for (const roh of [null, 5, 'x', [], {}, { staub: 'viel', gekauft: 7, optionen: [], held: '__proto__' }, { staub: -5, gekauft: { kraft: 999, fremd: 3, eile: NaN }, rekord: null, optionen: { musik: 9, guete: '<b>' } }]) {
    const s = pruefe(roh); assert.ok(s.staub >= 0 && Number.isInteger(s.staub)); assert.strictEqual(s.held, 'bram'); assert.ok(s.optionen.musik >= 0 && s.optionen.musik <= 1); assert.strictEqual(s.optionen.guete, 'hoch'); assert.ok(!('fremd' in s.gekauft)); assert.ok((s.gekauft.kraft ?? 0) <= 6);
  }
});

test('Sonnenschrein: zieht den Preis ab und hört bei der Höchststufe auf', () => {
  const s = pruefe({ staub: 300 }), p = preis('sprung', 0); assert.ok(kaufe(s, 'sprung')); assert.strictEqual(s.staub, 300 - p); assert.strictEqual(kaufe(s, 'sprung'), false); assert.strictEqual(kaufe(pruefe(null), 'kraft'), false);
});

test('Einstellungen: Vollbild wird gemerkt, Unsinn gilt als aus', () => {
  assert.strictEqual(pruefe({ optionen: { vollbild: true } }).optionen.vollbild, true);
  for (const v of [undefined, 'true', 1, {}]) assert.strictEqual(pruefe({ optionen: { vollbild: v } }).optionen.vollbild, false);
});
