// Nachtpakte, Glanzkarten, Bündnisse, Begleiter und die Geisterform.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, update } from '../game/js/spiel/spiel.js';
import { angeboteFuer, nimmAngebot, naechsteKarte } from '../game/js/spiel/aufstieg.js';
import { neuerGegner } from '../game/js/spiel/schwarm.js';
import { rufeBoss } from '../game/js/spiel/bosse.js';
import { haerte, heile, verletze } from '../game/js/spiel/kampf.js';
import { als } from '../game/js/spiel/spieler.js';
import { gibBegleiter } from '../game/js/spiel/begleiter.js';
import { schreibeWelt, liesPaket } from '../game/js/netz/abbild.js';
import { PAKTE, PAKT_IDS, reinePakte, paktlohn, mitPaktlohn } from '../game/js/daten/pakte.js';
import { BUENDE, BUND_AB, buendeVon } from '../game/js/daten/buende.js';
import { BEGLEITER, WUCHS, TIER_MAX, reife } from '../game/js/daten/begleiter.js';
import { BAUM } from '../game/js/daten/baum.js';
import { HELDEN } from '../game/js/daten/helden.js';
import { MAX_STUFE, FAEHIGKEITEN } from '../game/js/daten/ausbau.js';
import { ERFOLGE } from '../game/js/daten/erfolge.js';
import { pruefe } from '../game/js/core/speicher.js';
import { Taten } from '../game/js/core/taten.js';

const DT = 1 / 30, STILL = { x: 0, y: 0 };
const spiel = (held = 'bram', modus = { art: 'level', nr: 0 }) => { const G = createGame(held, {}, 5, modus); for (const s of G.spieler) { s.startkarten = 0; s.p.schutz = 1e9; } return G; };
const laufe = (G, sek, tu, ein = STILL) => { for (let t = 0; t < sek && !G.ergebnis; t += DT) { update(G, DT, G.spieler.map(() => ein)); tu?.(G.ev); for (const s of G.spieler) s.stufenOffen = 0; G.ev.length = 0; } };
/** Zähe Gegner ringsum, die nicht sterben. */
const ring = (G, n = 14, hp = 1e6) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, e = neuerGegner(G, 'tintling', G.p.x + Math.cos(a) * 3.5, G.p.y + Math.sin(a) * 3.5); e.hp = e.maxHp = hp; } };

test('Nachtpakte: nur bekannte zählen, Lohn und Wirkung passen zusammen', () => {
  assert.deepEqual(reinePakte(['horde', 'quatsch', 'haut', 'haut', '__proto__']), ['haut', 'horde']); assert.deepEqual(reinePakte('haut'), []);
  assert.equal(mitPaktlohn({ art: 'level' }, 100), 100); assert.equal(mitPaktlohn({ pakte: ['haut', 'krone'] }, 100), 145);
  for (const id of PAKT_IDS) { assert.ok(PAKTE[id].lohn > 0); assert.ok(PAKTE[id].haerte || PAKTE[id].heilung || PAKTE[id].hagel || PAKTE[id].wut, id); }
  const ohne = spiel(), mit = spiel('bram', { art: 'level', nr: 0, pakte: PAKT_IDS });
  for (const k of ['hp', 'boss', 'dmg', 'tempo', 'zahl']) assert.ok(haerte(mit, k) > haerte(ohne, k), k); assert.ok(haerte(mit, 'elite') < haerte(ohne, 'elite'));
  for (const G of [ohne, mit]) { G.p.hp = 10; heile(G, 20); } assert.equal(ohne.p.hp, 30); assert.equal(mit.p.hp, 20);
  assert.ok(paktlohn(PAKT_IDS) > 1);
});

test('Nachtpakte wirken auch dort, wo die Spielart je Welle neu rechnet', () => {
  for (const art of ['endlos', 'wacht']) { const a = spiel('bram', { art, welt: 0 }), b = spiel('bram', { art, welt: 0, pakte: ['haut'] }); laufe(a, 40); laufe(b, 40); assert.ok(Math.abs(haerte(b, 'hp') / haerte(a, 'hp') - PAKTE.haut.haerte.hp) < 1e-9, art); }
});

test('Pakte „Himmelszorn“ und „Dunkle Krone“', () => {
  const G = spiel('bram', { art: 'level', nr: 0, pakte: ['zorn', 'krone'] }); let meteore = 0; laufe(G, 15, (ev) => { meteore += ev.filter((e) => e.t === 'meteor' && e.feind).length; }); assert.ok(meteore > 5);
  rufeBoss(G); laufe(G, 4); assert.ok(G.boss.wut);
  const H = spiel(); rufeBoss(H); laufe(H, 4); assert.ok(!H.boss.wut);
});

test('Glanzkarten heben mehrere Stufen, aber nie über das Ende hinaus', () => {
  let glanz = 0, stern = 0;
  for (const { id } of HELDEN) for (let n = 0; n < 40; n++) {
    const G = createGame(id, {}, n); G.p.stufe = 20;
    for (let i = 0; i < 24; i++) { const a = angeboteFuer(G, 'segen'); for (const x of a) if (x.glanz) { glanz++; if (x.glanz === 2) stern++; const vor = G.faehigkeiten[x.id] ?? G.passive[x.id] ?? 0; assert.equal(x.stufe, vor + 1 + x.glanz); assert.ok(x.stufe <= MAX_STUFE); } nimmAngebot(G, a[i % a.length]); }
    assert.ok(Object.values(G.faehigkeiten).every((s) => s <= MAX_STUFE) && Object.values(G.passive).every((s) => s <= MAX_STUFE));
  }
  assert.ok(glanz > 200 && stern > 20 && stern < glanz / 2, `${glanz} ${stern}`);
  const G = createGame('bram', {}, 1); for (let i = 0; i < 300; i++) assert.ok(angeboteFuer(G, 'start').every((a) => !a.glanz));
});

test('Bündnisse: jeder Held hat drei, sie kommen erst, wenn beide Fähigkeiten weit genug sind', () => {
  for (const { id } of HELDEN) {
    assert.equal(buendeVon(id).length, 3);
    for (const b of buendeVon(id)) {
      const [x, y] = BUENDE[b].paar; assert.ok(BAUM[id].faehigkeiten.includes(x) && BAUM[id].faehigkeiten.includes(y), b);
      const G = createGame(id, {}, 1), hat = () => angeboteFuer(G, 'stufe').some((a) => a.art === 'bund' && a.id === b);
      G.faehigkeiten[x] = BUND_AB; G.faehigkeiten[y] = BUND_AB - 1; assert.ok(!hat()); G.faehigkeiten[y] = BUND_AB; assert.ok(hat());
      nimmAngebot(G, { art: 'bund', id: b, stufe: 1 }); assert.ok(!hat()); assert.equal(G.ich.bund[b], 1);
    }
  }
});

test('Jedes Bündnis bringt spürbar mehr als seine beiden Fähigkeiten allein', () => {
  for (const b in BUENDE) {
    const miss = (mit) => { let s = 0; for (let k = 0; k < 3; k++) { const G = spiel(BUENDE[b].held); G.p.cdAngriff = 1e9; for (const f of BUENDE[b].paar) G.faehigkeiten[f] = 4; if (mit) G.bund[b] = 1; ring(G, 26); laufe(G, 12, () => { G.p.cdAngriff = 1e9; }); s += BUENDE[b].paar.reduce((n, f) => n + (G.quellen[f] || 0), 0); for (const e of G.gegner) assert.ok(Number.isFinite(e.x + e.y + e.hp), b); } return s; };
    const ohne = miss(false), mit = miss(true); assert.ok(ohne > 0); if (b !== 'frostminen') assert.ok(mit > ohne * 1.05, `${b}: ${ohne | 0} -> ${mit | 0}`);
  }
  const G = spiel('tikk'); G.p.cdAngriff = 1e9; Object.assign(G.faehigkeiten, { minen: 4 }); G.bund.frostminen = 1; ring(G); let kalt = 0; laufe(G, 12, () => { G.p.cdAngriff = 1e9; if (G.gegner.some((e) => e.frost > 0)) kalt++; }); assert.ok(kalt > 0);
});

test('Sternenei: erster Auftrag, danach wählt jeder ohne Begleiter einen aus', () => {
  const G = createGame(['bram', 'oona'], {}, 5, { art: 'level', nr: 0 }); for (const s of G.spieler) { s.startkarten = 0; s.p.schutz = 1e9; }
  als(G, G.spieler[1], () => gibBegleiter(G, 2)); let erster = null; laufe(G, 90, () => { if (G.auftrag && !erster) { erster = G.auftrag.art; G.auftrag.licht = G.auftrag.soll; } });
  assert.equal(erster, 'ei'); const [a, b] = G.spieler; assert.equal(a.eiOffen, 1); assert.equal(b.eiOffen, 0); assert.ok(b.reliktOffen >= 1);
  assert.equal(naechsteKarte(a), 'ei'); als(G, a, () => { const l = angeboteFuer(G, 'ei'); assert.deepEqual(l.map((x) => x.id), BEGLEITER.slice(1).map((x) => x.id)); nimmAngebot(G, l[1]); });
  assert.equal(a.begleiter.art, 2); assert.equal(a.begleiter.stufe, 1);
});

test('Begleiter helfen, wachsen mit den Besiegten und erreichen drei Gestalten', () => {
  for (const [i, B] of BEGLEITER.entries()) if (B) {
    const G = spiel('bram'); gibBegleiter(G, i); const b = G.ich.begleiter; ring(G, 14); G.p.schutz = 1e9;
    for (let s = 1; s <= TIER_MAX; s++) {
      assert.equal(b.stufe, s, B.id); assert.ok(reife(b) >= 0 && reife(b) <= 1); const vor = G.quellen.begleiter || 0; G.p.hp = 20; laufe(G, 10, () => { G.p.cdAngriff = 1e9; });
      assert.ok(Number.isFinite(b.x + b.y + b.face)); assert.ok(Math.hypot(b.x - G.p.x, b.y - G.p.y) < 14);
      if (B.id === 'moosling') { assert.ok(G.p.hp > 20 + G.stats.regen * 10, 'heilt'); if (s > 1) assert.ok((G.quellen.begleiter || 0) > vor); } else assert.ok((G.quellen.begleiter || 0) > vor, `${B.id} ${s}`);
      if (s < TIER_MAX) { G.kills += WUCHS[s] + 1; laufe(G, 0.1); }
    }
  }
});

test('Geist: ein Gefallener schwebt, bremst Gegner, wird langsamer zurückgeholt und steht wieder auf', () => {
  const G = spiel(['bram', 'liss']), [a, b] = G.spieler; laufe(G, 0.5); b.p.schutz = 0; verletze(G, 1e9, b.p.x + 1, b.p.y, b.p); assert.ok(b.p.unten); assert.equal(G.ergebnis, null); assert.equal(b.p.stuerze, 1);
  const x0 = b.p.x; for (let t = 0; t < 1; t += DT) { update(G, DT, [STILL, { x: 1, y: 0 }]); G.ev.length = 0; } assert.ok(b.p.x > x0 + 2, 'bewegt sich'); assert.equal(b.p.hp, 0);
  const e = neuerGegner(G, 'dornling', b.p.x + 1, b.p.y); laufe(G, 0.1); assert.ok(e.langsam > 0);
  const dauer = () => { let t = 0; for (; t < 20 && b.p.unten; t += DT) { a.p.x = b.p.x; a.p.y = b.p.y; update(G, DT, [STILL, STILL]); G.ev.length = 0; } return t; };
  const eins = dauer(); assert.ok(b.p.hp > 0); b.p.schutz = 0; verletze(G, 1e9, b.p.x + 1, b.p.y, b.p); const zwei = dauer(); assert.ok(zwei > eins, `${eins} ${zwei}`);
});

test('Ein Alleinspieler wird kein Geist', () => { const G = spiel(); G.p.schutz = 0; verletze(G, 1e9, G.p.x + 1, G.p.y); assert.equal(G.ergebnis, 'gefallen'); });

test('Begleiter kommen beim Mitspieler an, Unsinn wird abgelehnt', () => {
  const G = spiel(['bram', 'tikk']); gibBegleiter(G, 3); G.ich.begleiter.stufe = 2; G.ich.begleiter.satt = 420; laufe(G, 0.2);
  const o = liesPaket(schreibeWelt(G, { nr: 1, abschnitt: 0, zeit: G.zeit }, { nr: 0, seit: 0 })).welt ?? liesPaket(schreibeWelt(G, { nr: 1, abschnitt: 0, zeit: G.zeit }, { nr: 0, seit: 0 }));
  const [a, b] = o.spieler ?? o.figuren; assert.equal(b.begleiter, null); assert.equal(a.begleiter.art, 3); assert.equal(a.begleiter.stufe, 2); assert.ok(Math.abs(a.begleiter.reif - reife(G.ich.begleiter)) < 0.01); assert.ok(Math.abs(a.begleiter.x - G.ich.begleiter.x) < 0.1);
  G.ich.begleiter.art = 7; assert.throws(() => liesPaket(schreibeWelt(G, { nr: 1, abschnitt: 0, zeit: G.zeit }, { nr: 0, seit: 0 })));
});

test('Spielstand: neue Felder werden ergänzt und geprüft, Erfolge zählen', () => {
  const alt = pruefe({ level: 3, wahl: { art: 'level', nr: 1 } }); assert.deepEqual(alt.wahl.pakte, []); assert.equal(alt.taten.buende, 0);
  const s = pruefe({ level: 3, wahl: { art: 'level', nr: 1, pakte: ['haut', 'x', 7] }, taten: { tiere: 99, pakte: 99, buende: -4 } }); assert.deepEqual(s.wahl.pakte, ['haut']); assert.equal(s.taten.tiere, 7); assert.equal(s.taten.pakte, PAKT_IDS.length); assert.equal(s.taten.buende, 0);
  const T = new Taten(alt), G = spiel(); G.ich.bund.vulkan = 1; G.ev.push({ t: 'waechst', art: 2, stufe: TIER_MAX, nr: 0 }); T.zaehle(G); T.zaehle(G); assert.equal(alt.taten.buende, 1); assert.equal(alt.taten.tiere, 2);
  T.sieg(['bram'], { art: 'level', nr: 0, pakte: ['haut', 'krone', 'zorn', 'horde'] }); assert.ok(T.vergib().some((e) => e.id === 'pakte')); assert.equal(new Set(ERFOLGE.map((e) => e.id)).size, ERFOLGE.length);
  for (const id in BUENDE) assert.ok(BUENDE[id].paar.every((f) => FAEHIGKEITEN[f]));
});
