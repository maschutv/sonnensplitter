// Sternschnuppen, Alphawesen, Wegweiser und Erfolge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, update } from '../game/js/spiel/spiel.js';
import { gibKraft } from '../game/js/spiel/sterne.js';
import { neuesAlpha } from '../game/js/spiel/alphas.js';
import { neuerGegner } from '../game/js/spiel/schwarm.js';
import { starteAuftrag } from '../game/js/spiel/auftrag.js';
import { treffer, verletze } from '../game/js/spiel/kampf.js';
import { ziele } from '../game/js/spiel/ziele.js';
import { Beutebuch, liesPaket, nummeriere, schreibeListen, schreibeWelt } from '../game/js/netz/abbild.js';
import { KRAEFTE } from '../game/js/daten/kraefte.js';
import { ALPHAS } from '../game/js/daten/alphas.js';
import { AUFTRAEGE } from '../game/js/daten/auftraege.js';
import { ERFOLGE } from '../game/js/daten/erfolge.js';
import { FAEHIGKEITEN, PASSIVE } from '../game/js/daten/ausbau.js';
import { RELIKTE } from '../game/js/daten/relikte.js';
import { WAFFEN } from '../game/js/daten/waffen.js';
import { Taten } from '../game/js/core/taten.js';
import { pruefe } from '../game/js/core/speicher.js';

const DT = 1 / 30, STILL = { x: 0, y: 0 }, LAUF = { nr: 1, abschnitt: 0, zeit: 1 };
const nr = (liste, id) => liste.findIndex((e) => e?.id === id), kraft = (id) => nr(KRAEFTE, id), alpha = (id) => nr(ALPHAS, id);
/** Leeres Spiel ohne eigene Wellen, Aufträge und Sterne. */
const spiel = (held = 'bram') => { const G = createGame(held, {}, 5, { art: 'level', nr: 0 }); for (const s of G.spieler) { s.startkarten = 0; s.p.schutz = 0; } Object.assign(G, { sternTakt: 1e9, altarTakt: 1e9, ereignisTakt: 1e9, naechsterElite: 1e9 }); G.schwer.zahl = 0; G.gegner.length = 0; G.aderTakt = 1e9; return G; };
const laufe = (G, sek, tu) => { for (let t = 0; t < sek && !G.ergebnis; t += DT) { update(G, DT, G.spieler.map(() => STILL)); tu?.(G.ev); G.ev.length = 0; } };

test('Sternschnuppen: alle vier Kräfte kommen dran, liegen gebliebene verglühen', () => {
  const G = spiel(), arten = new Set(); G.p.schutz = 1e9;
  for (let i = 0; i < 4; i++) {
    G.sternTakt = 0; laufe(G, 2); const b = G.beute.find((q) => q.art === 'stern'); assert.ok(b, 'liegt da'); arten.add(b.wert); assert.ok(Math.hypot(b.x - G.p.x, b.y - G.p.y) < 14); G.sternTakt = 1e9;
    if (i === 3) { G.sog = 99; laufe(G, 30); assert.equal(G.ich.kraft, null, 'ein Magnet holt sie nicht her'); assert.ok(!G.beute.some((q) => q.art === 'stern')); } else { b.x = G.p.x; b.y = G.p.y; laufe(G, 0.5); assert.equal(G.ich.kraft.art, b.wert); }
  }
  assert.equal(arten.size, KRAEFTE.length - 1);
});

test('Sternenkräfte wirken und laufen ab', () => {
  let G = spiel(); gibKraft(G, kraft('riese')); let e = neuerGegner(G, 'brocken', 2, 0); e.hp = e.maxHp = 1e6; laufe(G, 1); const hp = G.p.hp; assert.equal(verletze(G, 50, 1, 0), false); assert.equal(G.p.hp, hp); assert.ok(G.quellen.stern > 0);
  laufe(G, KRAEFTE[1].dauer + 1); assert.equal(G.ich.kraft, null); G.p.schutz = 0; assert.ok(verletze(G, 5, 1, 0));
  G = spiel(); e = neuerGegner(G, 'tintling', 9, 0); G.p.schutz = 1e9; laufe(G, 0.5); gibKraft(G, kraft('stille')); laufe(G, 1); const x = e.x; laufe(G, 2); assert.ok(Math.abs(e.x - x) < 0.05, 'erstarrt');
  G = spiel(); G.p.schutz = 1e9; for (let i = 0; i < 20; i++) { const q = neuerGegner(G, 'brocken', 8 + (i % 5), i - 10); q.hp = q.maxHp = 1e6; } gibKraft(G, kraft('regen')); laufe(G, 3); assert.ok(G.quellen.stern > 0);
  const schlag = (gold) => { G = spiel(); G.stats.crit = 0; if (gold) gibKraft(G, kraft('gold')); let s = 0; for (let i = 0; i < 200; i++) { const q = neuerGegner(G, 'brocken', 3, 0); q.hp = 1e6; s += treffer(G, q, 100); } return s; }; assert.ok(schlag(true) > schlag(false) * 1.25);
});

test('Wer fällt, verliert seine Kraft', () => { const G = spiel(); gibKraft(G, kraft('gold')); G.p.schutz = 0; G.p.hp = 1; verletze(G, 999, 1, 0); assert.equal(G.ich.kraft, null); });

test('Alphawesen: jede Eigenschaft wirkt', () => {
  const mit = (id, tu) => { const G = spiel(); G.p.schutz = 1e9; const e = neuesAlpha(G, 'brocken', 12, 0, alpha(id)); e.hp = e.maxHp = 1e6; tu(G, e); };
  mit('glut', (G) => { laufe(G, 4); assert.ok(G.zonen.some((z) => z.feind && z.art === 'feuer')); });
  mit('schirm', (G, e) => { G.stats.crit = 0; const ohne = treffer(G, e, 100); laufe(G, 2.3); assert.ok(e.schirm > 0); assert.ok(treffer(G, e, 100) < ohne * 0.3); });
  mit('rufer', (G) => { laufe(G, 2.3); assert.ok(G.gegner.length > 5); });
  mit('spalter', (G, e) => { e.hp = 1; treffer(G, e, 10); laufe(G, 0.2); // nach dem Todesstoß steht die Zeit kurz still
    assert.equal(G.gegner.length, 5); assert.ok(G.gegner.every((k) => !k.elite)); });
  mit('raserei', (G, e) => { const v = e.speed; e.hp = 1e5; laufe(G, 0.1); assert.ok(e.speed > v * 1.5); });
});

test('Wegweiser: jedes Ziel hat Ort, Namen und Farbe; beim Geleit zeigt er heim', () => {
  for (const art in AUFTRAEGE) { const G = spiel(); starteAuftrag(G, art); G.beute.push({ art: 'stern', wert: 1, x: 1, y: 1, t: 0 }); const l = ziele(G); assert.deepEqual(l.map((z) => z.id), ['haupt', 'stern']); for (const z of l) assert.ok(Number.isFinite(z.x + z.y) && z.name && /^#[0-9a-f]{6}$/.test(z.farbe), art); }
  const G = spiel(); starteAuftrag(G, 'geleit'); G.auftrag.an = true; assert.equal(ziele(G)[0].x, G.auftrag.zx); G.auftrag.rest = 5; assert.ok(ziele(G)[0].eilig);
});

test('Kraft, Eigenschaft und Sternschnuppe kommen beim Mitspieler an; falsche Nummern werden abgewiesen', () => {
  const G = spiel(); gibKraft(G, 3); let o = liesPaket(schreibeWelt(G, LAUF, { nr: 0, seit: 0 })).welt.figuren[0]; assert.equal(o.kraft.art, 3); assert.ok(Math.abs(o.kraft.t - KRAEFTE[3].dauer) < 0.01); G.ich.kraft = null; assert.equal(liesPaket(schreibeWelt(G, LAUF, { nr: 0, seit: 0 })).welt.figuren[0].kraft, null);
  for (let a = 1; a < ALPHAS.length; a++) neuesAlpha(G, 'brocken', a, 0, a).schirm = a % 2; nummeriere(G, { n: 0 });
  const l = schreibeListen(G, LAUF, G.p).map(liesPaket).find((p) => p.art === 'gegner').liste; assert.deepEqual(l.map((e) => [e.alpha, e.schirm, e.elite]), [1, 2, 3, 4, 5].map((a) => [a, a % 2, true]));
  const beute = (wert) => new Beutebuch().schreibe([{ nid: 1, art: 'stern', wert, x: 1, y: 1, vx: 0, vy: 0 }], LAUF)[0]; assert.equal(liesPaket(beute(2)).liste[0].b.wert, 2); for (const falsch of [0, KRAEFTE.length, 200]) assert.throws(() => liesPaket(beute(falsch)), RangeError);
  G.ich.kraft = { art: 77, t: 1 }; assert.throws(() => liesPaket(schreibeWelt(G, LAUF, { nr: 0, seit: 0 })), RangeError);
});

test('Erfolge: Symbole gibt es, gezählt und belohnt wird genau einmal', () => {
  const da = { faehigkeit: FAEHIGKEITEN, passiv: PASSIVE, relikt: RELIKTE, begleiter: { 'glutfuchs.3': 1 }, ei: { '': 1 }, waffe: Object.fromEntries(Object.entries(WAFFEN).flatMap(([h, l]) => l.map((_, i) => [`${h}.${i}`, 1]))) }; assert.equal(new Set(ERFOLGE.map((e) => e.id)).size, ERFOLGE.length);
  for (const e of ERFOLGE) { assert.ok(da[e.symbol[0]][e.symbol[1]], e.id); assert.ok(Number.isFinite(e.wert(pruefe(null))), e.id); assert.ok(e.wert(pruefe(null)) < e.ziel, e.id); }
  const stand = pruefe(null), T = new Taten(stand), G = spiel(); G.kills = 600; G.ev = [{ t: 'kraft', nr: 0, art: 2 }, { t: 'tod', elite: true }, { t: 'tod' }, { t: 'erfuellt' }, { t: 'bossTot' }]; T.zaehle(G); G.ev = []; T.zaehle(G);
  assert.deepEqual([stand.taten.kills, stand.taten.sterne, stand.taten.kraefte, stand.taten.alphas, stand.taten.auftraege, stand.taten.fuersten], [600, 1, 2, 1, 1, 1]); assert.equal(T.vergib().length, 0);
  G.kills = 1000; T.zaehle(G); assert.deepEqual(T.vergib().map((e) => e.id), ['tausend']); assert.equal(T.vergib().length, 0); for (const id in stand.schrein) assert.equal(stand.schrein[id].staub, 30);
  T.sieg(new Set(['bram', 'tikk', 'liss', 'oona'])); assert.deepEqual(T.vergib().map((e) => e.id), ['alleHelden']);
  const wieder = pruefe(JSON.parse(JSON.stringify(stand))); assert.deepEqual(wieder.taten, stand.taten); assert.deepEqual([...wieder.erfolge].sort(), [...stand.erfolge].sort());
});

test('Erfolge: kaputte und alte Spielstände', () => {
  const s = pruefe({ taten: { kills: -5, sieger: 999, kraefte: 'x' }, erfolge: ['tausend', 'erfunden', 5] }); assert.equal(s.taten.kills, 0); assert.equal(s.taten.sieger, 15); assert.equal(s.taten.kraefte, 0); assert.deepEqual(s.erfolge, ['tausend']);
  assert.equal(pruefe({ rekord: { kills: 1200 } }).taten.kills, 1200); assert.deepEqual(pruefe({ erfolge: 'x' }).erfolge, []);
});
