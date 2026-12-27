// Aufträge, Relikte und die Gegner der neun Level.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, update } from '../game/js/spiel/spiel.js';
import { starteAuftrag, schrittAuftrag } from '../game/js/spiel/auftrag.js';
import { angeboteFuer, nimmAngebot, naechsteKarte, xpFuer } from '../game/js/spiel/aufstieg.js';
import { neuerGegner } from '../game/js/spiel/schwarm.js';
import { treffer, verletze } from '../game/js/spiel/kampf.js';
import { schreibeWelt, liesPaket, schreibeListen, nummeriere } from '../game/js/netz/abbild.js';
import { AUFTRAEGE } from '../game/js/daten/auftraege.js';
import { RELIKTE } from '../game/js/daten/relikte.js';
import { GEGNER, SCHAREN } from '../game/js/daten/gegner.js';
import { lauf } from './robo.mjs';

const DT = 1 / 30, STILL = { x: 0, y: 0 };
const spiel = (held = 'bram', modus = { art: 'level', nr: 0 }) => { const G = createGame(held, {}, 5, modus); for (const s of G.spieler) s.startkarten = 0; G.p.schutz = 1e9; return G; };
const laufe = (G, sek, tu) => { for (let t = 0; t < sek && !G.ergebnis; t += DT) { update(G, DT, [STILL]); tu?.(); G.ev.length = 0; } };
const mitRelikt = (id) => { const G = spiel(); nimmAngebot(G, { art: 'relikt', id, stufe: 1 }); return G; };

test('Jedes Level hat eigene Gegner, jede Art gehört zu genau einem Level', () => {
  const alle = SCHAREN.flatMap(([arten]) => arten); assert.equal(SCHAREN.length, 9); assert.equal(new Set(alle).size, alle.length);
  for (const [i, [arten, gast]] of SCHAREN.entries()) { assert.ok(arten.length >= 3); assert.ok(arten.every((a) => GEGNER[a])); assert.ok(GEGNER[arten[0]].schwarm, `Level ${i + 1} beginnt mit einem Schwarm`); if (gast) assert.ok(!arten.includes(gast)); }
});

test('Jede Gegnerart lebt, bewegt sich ohne ungültige Zahlen und passt in ein Paket', () => {
  for (const typ in GEGNER) {
    const G = spiel(); G.zeit = 1; for (let i = 0; i < 6; i++) neuerGegner(G, typ, 5 + i * 0.7, i - 3);
    laufe(G, 12, () => { for (const e of G.gegner) assert.ok(Number.isFinite(e.x + e.y + e.hp), typ); });
    nummeriere(G, { n: 0 }); assert.doesNotThrow(() => { for (const b of schreibeListen(G, { nr: 1, abschnitt: 0, zeit: G.zeit }, G.p)) liesPaket(b); }, typ);
  }
});

test('Aufträge: alle lassen sich erfüllen und verfehlen', () => {
  for (const art in AUFTRAEGE) for (const gut of [true, false]) {
    const G = spiel(); G.gegner.length = 0; starteAuftrag(G, art); const A = G.auftrag; assert.equal(A.art, art); assert.ok(Number.isFinite(A.x + A.y));
    let ende = false; for (let t = 0; t < 120 && !ende; t += DT) {
      if (gut) { G.p.x = A.x; G.p.y = A.y; if (art === 'schuetzen') A.hp = 100; if (art === 'ei' && t > 1) { const e = neuerGegner(G, 'tintling', A.x + 1, A.y); treffer(G, e, 1e9, {}); } if (t > 1) for (const e of G.gegner) if (e.auftrag) e.dead = true; } else { G.p.x = -A.x * 2 - 90; if (art === 'schuetzen' && t > 1) { A.an = true; A.hp = 0; } }
      ende = schrittAuftrag(G, DT);
    }
    assert.ok(ende, `${art} endet`); assert.equal(G.auftrag, null); assert.equal(G.ich[art === 'ei' ? 'eiOffen' : 'reliktOffen'], gut ? 1 : 0, art); assert.ok(!G.gegner.some((e) => e.auftrag && !e.dead));
  }
});

test('Aufträge wechseln sich im Lauf mit Altären ab und enden, wenn der Fürst kommt', () => {
  const G = spiel(), arten = []; let altar = 0, war = null, warA = null;
  laufe(G, 200, () => { if (G.auftrag && G.auftrag !== war) arten.push((war = G.auftrag).art); if (G.altar && G.altar !== warA) { warA = G.altar; altar++; } assert.ok(!(G.auftrag && G.altar)); if (G.boss) assert.equal(G.auftrag, null); G.spieler[0].stufenOffen = 0; });
  assert.ok(arten.length >= 2, `${arten}`); assert.ok(arten.every((a, i) => a !== arten[i - 1]), `${arten}`); assert.ok(altar >= 1);
});

test('Relikte: drei verschiedene zur Wahl, jedes nur einmal, danach gewöhnliche Karten', () => {
  const G = spiel(), n = Object.keys(RELIKTE).length; G.ich.reliktOffen = n + 1;
  for (let i = 0; i < n; i++) { assert.equal(naechsteKarte(G.ich), 'relikt'); const a = angeboteFuer(G, 'relikt'); assert.equal(a.length, Math.min(3, n - i)); assert.equal(new Set(a.map((x) => x.id)).size, a.length); assert.ok(a.every((x) => x.art === 'relikt' && !G.ich.relikte[x.id])); nimmAngebot(G, a[0]); }
  assert.equal(naechsteKarte(G.ich), 'relikt'); assert.ok(angeboteFuer(G, 'relikt').every((a) => a.art !== 'relikt'));
});

test('Relikte: Schutz, Schild, zweites Leben und Werte wirken', () => {
  const schaden = (G) => { G.p.schutz = 0; const vor = G.p.hp; verletze(G, 20, G.p.x + 1, G.p.y); return vor - G.p.hp; };
  const ohne = schaden(spiel()); assert.ok(ohne > 0); assert.ok(schaden(mitRelikt('sonnenpanzer')) < ohne);
  let G = mitRelikt('lichtschild'); assert.equal(schaden(G), 0); assert.ok(schaden(G) > 0);
  G = mitRelikt('zweitesonne'); G.p.schutz = 0; G.p.hp = 1; verletze(G, 999, 0, 0); assert.ok(G.p.hp > 1); G.p.schutz = 0; G.p.hp = 1; verletze(G, 999, 0, 0); assert.equal(G.p.hp, 0);
  const a = spiel().stats, b = mitRelikt('riesenherz').stats, c = mitRelikt('windstiefel').stats, d = mitRelikt('zeitglas').stats; assert.ok(b.hp > a.hp && c.dash === a.dash + 1 && d.cd < a.cd);
});

test('Relikte, die von selbst wirken, machen Schaden', () => {
  for (const id of ['sternfreund', 'donnerherz', 'dornenkleid']) {
    const G = mitRelikt(id); const e = neuerGegner(G, 'brocken', G.p.x + 2.5, G.p.y); e.hp = e.maxHp = 1e6;
    if (id === 'dornenkleid') { G.p.schutz = 0; update(G, DT, [STILL]); G.p.schutz = 0; G.p.roll = 0; verletze(G, 5, e.x, e.y); } else laufe(G, 6);
    assert.ok(G.quellen.relikt > 0, id);
  }
});

test('Auftrag und Schild kommen beim Mitspieler an', () => {
  for (const art in AUFTRAEGE) {
    const G = spiel(); starteAuftrag(G, art); G.auftrag.stand = 0.5; G.ich.relikte.lichtschild = 1; const o = liesPaket(schreibeWelt(G, { nr: 1, abschnitt: 0, zeit: 1 }, { nr: 0, seit: 0 })).welt;
    assert.equal(o.auftrag.art, art); assert.ok(Math.abs(o.auftrag.x - G.auftrag.x) < 0.05 && Math.abs(o.auftrag.zy - G.auftrag.zy) < 0.05); assert.ok(Math.abs(o.auftrag.stand - 0.5) < 0.01); assert.equal(o.figuren[0].schildIn, 0);
  }
});

test('Schildträger halten Treffer von vorn ab, nicht von hinten', () => {
  const nimmt = (von) => { const G = spiel(), e = neuerGegner(G, 'spiegelwacht', 3, 0); e.face = Math.PI; e.hp = e.maxHp = 1e6; G.p.x = von; G.p.y = 0; treffer(G, e, 100, { src: 'held', crit: false }); return 1e6 - e.hp; };
  assert.ok(nimmt(0) < nimmt(6) * 0.6);
});

test('Aufstiege: nach zwei Minuten höchstens Stufe 8', () => {
  for (const held of ['bram', 'tikk']) { const { G } = lauf(held, { seed: 3, modus: { art: 'level', nr: 0 }, maxZeit: 120 }); assert.ok(G.p.stufe <= 8 && G.p.stufe >= 3, `${held}: Stufe ${G.p.stufe}`); }
  assert.ok(xpFuer(2) > xpFuer(1));
});
