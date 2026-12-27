// Eine ganze Online-Runde ohne Netz: Gastgeber und Gäste über nachgebaute Leitungen mit Verzögerung, Schwankung,
// Verlust und vertauschter Reihenfolge. Geprüft wird, ob alle dasselbe Spiel sehen und die eigene Figur nicht springt.

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Gastgeber } from '../game/js/netz/gastgeber.js';
import { Gast } from '../game/js/netz/gast.js';
import { betrifft, liesPaket, schreibeEreignisse } from '../game/js/netz/abbild.js';
import { gibAlles } from '../game/js/spiel/spiel.js';
import { als } from '../game/js/spiel/spieler.js';
import { rufeBoss } from '../game/js/spiel/bosse.js';
import { neuerGegner } from '../game/js/spiel/schwarm.js';
import { gibKraft } from '../game/js/spiel/sterne.js';
import { neuesAlpha } from '../game/js/spiel/alphas.js';
import { FASSUNG } from '../game/js/netz/nachrichten.js';
import { steuere } from './robo.mjs';

/** Zwei verbundene Leitungen auf einer gemeinsamen Uhr. */
class Netz {
  constructor(o) { Object.assign(this, { weg: 0.04, schwankung: 0.01, verlust: 0, zeit: 0, post: [], bytes: 0, groesstes: 0, nr: 0 }, o); }
  paar(beiA, beiB) {
    const seite = (bei) => ({ bei, offen: false, latenz: this.weg * 2000, letzte: 0, ende(g) { if (this.zu) return; this.zu = true; this.offen = false; if (g) this.bei.weg(g); const q = this.andere; if (!q.zu) netz.spaeter(() => { if (!q.zu) { q.zu = true; q.offen = false; q.bei.weg('verloren'); } }); } }), netz = this, a = seite(beiA), b = seite(beiB); a.andere = b; b.andere = a;
    for (const s of [a, b]) {
      s.sende = (o) => { if (s.offen) this.fest(s, () => s.andere.bei.json(JSON.parse(JSON.stringify(o)))); };
      s.sendeFest = (d) => { if (s.offen) this.fest(s, () => s.andere.bei.fest(d)); };
      s.sendeFlink = (d) => { if (!s.offen) return; this.bytes += d.length; this.groesstes = Math.max(this.groesstes, d.length); if (Math.random() >= this.verlust) this.spaeter(() => { if (s.andere.offen) s.andere.bei.flink(d); }); };
    }
    return [a, b];
  }
  dauer() { return this.weg + Math.random() * this.schwankung + (Math.random() < this.verlust ? this.weg * 2 : 0); }
  spaeter(fn, wann = this.zeit + this.dauer()) { this.post.push({ wann, fn, nr: ++this.nr }); }
  fest(s, fn) { s.letzte = Math.max(s.letzte + 1e-6, this.zeit + this.dauer()); this.spaeter(() => { if (!s.andere.zu) fn(); }, s.letzte); }
  vor(dt) { this.zeit += dt; const da = this.post.filter((p) => p.wann <= this.zeit).sort((a, b) => a.wann - b.wann || a.nr - b.nr); this.post = this.post.filter((p) => p.wann > this.zeit); for (const p of da) p.fn(); }
}

const nichts = () => {};
function oberflaeche(mehr = {}) { return { log: [], raum: nichts, beginne: async () => {}, los: nichts, wahl: nichts, wahlFertig: nichts, wartet: nichts, pause: nichts, abschnitt: async () => {}, ausbau: nichts, verlassen: nichts, ende: nichts, getrennt: nichts, ...mehr }; }

async function runde(netz, helden, modus = { art: 'level', nr: 0 }) {
  const ende = {}, ich = (held, i) => ({ name: `S${i}`, held, gekauft: i ? { kraft: 2 } : {} });
  const host = new Gastgeber(ich(helden[0], 0), modus, oberflaeche({ wahl: (s, h) => netz.spaeter(() => host.austeilung?.nimm(s, 0, h.id)), ende: (...a) => { ende.host = a; } }), nichts), gaeste = [];
  for (const [k, held] of helden.slice(1).entries()) {
    const e = { leitung: null }; let a, b; // die Leitungen entstehen paarweise statt über Codes
    const g = new Gast(ich(held, k + 1), oberflaeche({ wahl: (s, h) => netz.spaeter(() => g.karte(h, 0)), getrennt: (grund) => { g.grund = grund; }, ende: (...x) => { ende[k] = x; } }), (_r, bei) => { [a, b] = netz.paar({ offen: () => host.angekommen(e), json: (o) => host.json(e, o), fest: nichts, flink: (d) => host.eingabe(e, d), weg: () => host.verloren(e) }, bei); return b; });
    e.leitung = a; host.einladung = e; a.offen = b.offen = true; a.bei.offen(); b.bei.offen(); for (let i = 0; i < 20; i++) netz.vor(0.05); gaeste.push(g);
  }
  return { host, gaeste, ende };
}
const ruhe = () => new Promise((r) => setImmediate(r));
/** Lässt alles `sek` Sekunden laufen; je(t) nach jedem Bild. Der Automat steuert jede Figur aus ihrer eigenen Sicht. */
async function laufe({ host, gaeste }, netz, sek, je) {
  const dt = 1 / 60;
  for (let t = 0; t < sek; t += dt) {
    netz.vor(dt); if (host.zustand === 'laedt' || gaeste.some((g) => g.zustand === 'laedt')) await ruhe();
    const eigene = host.zustand === 'spiel' && host.G.p.hp > 0 ? steuere(host.G) : { x: 0, y: 0 }; host.schritt(dt, eigene); if (host.G) { host.G.ev.length = 0; host.G.p.hp = Math.max(host.G.p.hp, 1); }
    for (const g of gaeste) if (g.zustand === 'spiel') { const drueck = []; const ein = g.G.p.hp > 0 ? steuereGast(g, drueck) : { x: 0, y: 0 }; for (const k of drueck) g.aktion(k, ein); g.schritt(dt, ein); g.G.ev.length = 0; }
    je?.(t);
  }
}
/** Derselbe Automat, aber Tasten gehen über den Gast statt direkt ins Spiel. */
function steuereGast(g, drueck) {
  const { G } = g, p = G.p, vorher = { qCd: p.qCd, ult: p.ult, roll: p.roll, rollen: p.rollen, mx: p.mx, my: p.my, rollA: p.rollA, angriff: p.angriff };
  p.qCd = 99; p.ult = 0; p.rollen = 0; const ein = steuere(G); Object.assign(p, vorher);
  if (Math.random() < 0.01) drueck.push('rolle'); if (Math.random() < 0.01) drueck.push('q'); if (p.ult >= 100) drueck.push('r');
  return ein;
}

// Fester Zufall (mulberry32): Jeder Durchlauf spielt überall dieselbe Runde, ein Fehler lässt sich also wiederholen.
beforeEach(() => { let a = 20261224; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });

/** Beide Seiten zählen Boni in anderer Reihenfolge zusammen; in der letzten Stelle darf das abweichen. */
const gerundet = (werte) => Object.fromEntries(Object.entries(werte).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(9) : v]));
const LEITUNGEN = { 'gute Leitung': { weg: 0.015, schwankung: 0.005, verlust: 0 }, 'schlechte Leitung': { weg: 0.07, schwankung: 0.04, verlust: 0.06 } };
for (const [name, o] of Object.entries(LEITUNGEN)) test(`Gast sieht dasselbe Spiel: ${name}`, async () => {
  const netz = new Netz(o), r = await runde(netz, ['bram', 'liss', 'tikk']); await r.host.starte(); let maxSprung = 0, spruenge = 0, fehler = [], gegnerweg = [], vorher = new Map();
  await laufe(r, netz, 40, (t) => {
    if (r.host.zustand !== 'spiel' || r.host.steht) { vorher.clear(); return; }
    for (const s of r.host.G.spieler) if (s.p.hp > 0) s.p.hp = Math.max(s.p.hp, s.stats.hp * 0.5); // Überleben ist hier nicht die Frage
    if (t < 3) return;
    for (const g of r.gaeste) {
      if (g.zustand !== 'spiel' || g.G.ich.waehlt || r.host.G.spieler[g.du].waehlt) { vorher.delete(g); continue; } const p = g.G.p, h = r.host.G.spieler[g.du].p, v = vorher.get(g);
      fehler.push(Math.hypot(p.x - h.x, p.y - h.y)); if (p.rAktiv > 0) g.ult = t; if (v && !(t - g.ult < 0.6)) { const w = Math.hypot(p.x - v.x, p.y - v.y); maxSprung = Math.max(maxSprung, w); if (w > (p.sprung ? 5 : 2)) spruenge++; /* Liss schießt mit Q bis zu 4,5 m weit */ } vorher.set(g, { x: p.x, y: p.y });
      if (Math.random() < 0.02) { const da = new Map(r.host.G.gegner.map((e) => [e.nid, e])); for (const e of g.G.gegner) { const w = da.get(e.nid); if (w) gegnerweg.push(Math.hypot(w.x - e.x, w.y - e.y)); } }
    }
  });
  const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length; fehler.sort((a, b) => a - b); gegnerweg.sort((a, b) => a - b);
  console.log(`   ${name}: eigene Figur ${mittel(fehler).toFixed(2)} m (95 %: ${fehler[(fehler.length * 0.95) | 0].toFixed(2)}), größter Schritt ${maxSprung.toFixed(2)} m (${spruenge} Sprünge), Gegner ${mittel(gegnerweg).toFixed(2)} m, ${(netz.bytes / 1024 / 40).toFixed(0)} KB/s, größtes Paket ${netz.groesstes}`);
  assert.ok(gegnerweg.length > 200); assert.ok(mittel(gegnerweg) < (o.verlust ? 1.3 : 0.7)); assert.ok(mittel(fehler) < (o.verlust ? 1.6 : 0.6)); assert.ok(spruenge <= (o.verlust ? 4 : 1), `${spruenge} sichtbare Sprünge`); assert.ok(netz.groesstes < 1400);
  for (const g of r.gaeste) { assert.equal(g.unsinn, 0); assert.equal(r.host.sitze[g.du].unsinn, 0); assert.ok(Math.abs(g.G.kills - r.host.G.kills) < 40); assert.deepEqual(g.G.spieler[0].faehigkeiten, r.host.G.spieler[0].faehigkeiten); assert.deepEqual(gerundet(g.G.stats), gerundet(r.host.G.spieler[g.du].stats)); }
});

test('Alle Ereignisse und Dinge aller Helden lassen sich übertragen', async () => {
  const netz = new Netz({ weg: 0.01, schwankung: 0 }), r = await runde(netz, ['bram', 'liss', 'oona', 'tikk'], { art: 'reise' }); await r.host.starte(); await laufe(r, netz, 0.5); const gesehen = { kraft: new Set(), alpha: new Set(), stern: 0 };
  for (const evo of ['a', 'b']) for (let welt = 0; welt < 3; welt++) {
    const { G } = r.host; for (const s of G.spieler) { als(G, s, () => gibAlles(G, 5, true, evo)); s.p.ult = 100; } rufeBoss(G, ['grimmwurz', 'schlackmaul', 'vesper'][welt]);
    for (const [i, s] of G.spieler.entries()) als(G, s, () => gibKraft(G, i + 1)); for (let a = 1; a < 6; a++) Object.assign(neuesAlpha(G, 'brocken', G.p.x + a, G.p.y + 3, a), { hp: 1e7, maxHp: 1e7 }); G.sternTakt = 0.5;
    await laufe(r, netz, 14, () => { for (const s of G.spieler) { s.p.hp = Math.max(s.p.hp, 60); if (Math.random() < 0.01) s.p.ult = 100; } for (const { G: g } of r.gaeste) { for (const s of g.spieler) if (s.kraft) gesehen.kraft.add(s.kraft.art); for (const e of g.gegner) if (e.alpha) gesehen.alpha.add(e.alpha); gesehen.stern += g.beute.some((b) => b.art === 'stern'); } });
    for (const g of r.gaeste) { assert.equal(g.unsinn, 0); if (g.zustand === 'spiel') assert.ok(g.G.gegner.length + g.G.punkte.length > 0 || r.host.G.gegner.length === 0, `Welt ${welt}: ${r.host.G.gegner.length} Gegner beim Gastgeber, keine beim Gast`); }
    if (G.boss) G.boss.hp = 0, G.boss.dead = true; await laufe(r, netz, 1);
  }
  assert.equal(gesehen.kraft.size, 4); assert.equal(gesehen.alpha.size, 5); assert.ok(gesehen.stern > 0);
});

test('Jemand geht: die anderen spielen weiter; der Gastgeber geht: alle sind getrennt', async () => {
  const netz = new Netz({}), r = await runde(netz, ['bram', 'liss', 'oona']); await r.host.starte(); await laufe(r, netz, 5);
  r.gaeste[0].leitung.ende(); await laufe(r, netz, 3);
  assert.ok(r.host.G.spieler[1].weg); assert.ok(r.gaeste[1].G.spieler[1].weg); assert.equal(r.host.G.ergebnis, null); assert.notEqual(r.host.zustand, 'ende');
  r.host.schliesse(); for (let i = 0; i < 20; i++) netz.vor(0.05); assert.equal(r.gaeste[1].grund, 'zu');
});

test('Pause hält für alle an; weiter darf nur, wer angehalten hat, oder der Gastgeber', async () => {
  const netz = new Netz({}), r = await runde(netz, ['bram', 'liss', 'oona'], { art: 'jagd' }), [a, b] = r.gaeste; await r.host.starte(); await laufe(r, netz, 12); const post = () => { for (let i = 0; i < 10; i++) netz.vor(0.05); };
  for (let i = 0; i < 400 && r.host.zustand !== 'spiel'; i++) await laufe(r, netz, 0.1);
  a.pause(true); post(); assert.equal(r.host.zustand, 'pause'); assert.equal(b.zustand, 'pause'); const zeit = r.host.G.zeit;
  b.pause(false); post(); await laufe(r, netz, 1); assert.equal(r.host.zustand, 'pause'); assert.equal(r.host.G.zeit, zeit);
  a.pause(false); post(); assert.equal(r.host.zustand, 'spiel'); b.pause(true); post(); b.leitung.ende(); post(); assert.equal(r.host.zustand, 'spiel', 'Wer pausiert und geht, hält niemanden auf');
});

test('Wer nicht wählt, bekommt nach der Frist zufällige Karten', async () => {
  const netz = new Netz({}), r = await runde(netz, ['bram', 'liss'], { art: 'level', nr: 1 }); r.gaeste[0].tu.wahl = nichts; await r.host.starte(); await laufe(r, netz, 5); assert.ok(r.host.steht, 'vor dem Aufbruch warten alle');
  await laufe(r, netz, 62); assert.ok(Object.keys(r.host.G.spieler[1].faehigkeiten).length > 3); assert.ok(r.host.G.zeit > 0.5);
});

test('Aufstieg: Nur wer wählt, steht still; die anderen spielen weiter', async () => {
  const netz = new Netz({}), r = await runde(netz, ['bram', 'liss', 'oona'], { art: 'level', nr: 0 }), [a, b] = r.gaeste, { host } = r; await host.starte(); await laufe(r, netz, 6); assert.ok(!host.steht);
  const { G } = host, s = G.spieler[1], haende = []; const waehle = a.tu.wahl; a.tu.wahl = (_s, h) => haende.push(h); G.beute = []; G.xp = 0; s.segenOffen++; await laufe(r, netz, 0.5);
  assert.equal(haende.length, 1); assert.ok(s.waehlt); assert.ok(!host.steht); assert.ok(b.G.spieler[1].waehlt, 'die anderen sehen, wer wählt'); assert.ok(!b.steht);
  // Gegner lassen den Wählenden in Ruhe, und Tasten bewirken nichts
  const zeit = G.zeit, ort = { x: s.p.x, y: s.p.y }, hp = s.p.hp; s.p.schutz = 0; const e = neuerGegner(G, 'tintling', s.p.x + 1, s.p.y); let ziel = 0; a.aktion('rolle', { x: 1, y: 0 });
  await laufe(r, netz, 3, () => { for (const q of G.spieler) if (q !== s) q.p.hp = q.stats.hp; if (!e.dead && e.ziel === s.p) ziel++; }); assert.ok(G.zeit > zeit + 2.5); assert.deepEqual({ x: s.p.x, y: s.p.y }, ort); assert.equal(s.p.hp, hp); assert.equal(ziel, 0);
  // Auch in einer Pause der anderen darf er zu Ende wählen und kehrt danach geschützt zurück
  b.pause(true); await laufe(r, netz, 0.3); a.karte(haende[0], 0); a.tu.wahl = waehle; await laufe(r, netz, 0.3); assert.equal(host.zustand, 'pause'); assert.ok(!s.waehlt); assert.ok(s.p.schutz > 1); b.pause(false); await laufe(r, netz, 0.5); assert.equal(a.zustand, 'spiel');
  await laufe(r, netz, 1); assert.ok(Math.hypot(a.G.p.x - s.p.x, a.G.p.y - s.p.y) < 2.5);
});

test('Wählen alle zugleich, steht die Welt; wer fertig ist, spielt sofort weiter', async () => {
  const netz = new Netz({}), r = await runde(netz, ['bram', 'liss'], { art: 'level', nr: 0 }), [a] = r.gaeste, { host } = r; await host.starte(); await laufe(r, netz, 6); const { G } = host; let hand = null; const meine = [];
  a.tu.wahl = (_s, h) => { hand = h; }; host.tu.wahl = (_s, h) => meine.push(h); G.beute = []; for (const s of G.spieler) s.segenOffen++; await laufe(r, netz, 0.6); assert.ok(host.steht && a.steht); const zeit = G.zeit; await laufe(r, netz, 1); assert.equal(G.zeit, zeit);
  a.karte(hand, 0); await laufe(r, netz, 0.5); assert.ok(!host.steht && !a.steht); assert.ok(G.zeit > zeit); assert.ok(G.spieler[0].waehlt && !G.spieler[1].waehlt);
  G.portal = { x: G.spieler[1].p.x, y: G.spieler[1].p.y, t: 0.3 }; await laufe(r, netz, 0.5); assert.equal(G.ergebnis, null, 'das Tor wartet auf den Wählenden'); G.portal = null;
  r.gaeste[0].leitung.ende(); await laufe(r, netz, 0.5); assert.ok(host.steht, 'allein und am Wählen'); host.austeilung.nimm(G.spieler[0], 0, meine[0].id); await laufe(r, netz, 0.3); assert.ok(!host.steht);
});

test('Volle Runde, falsche Fassung und laufendes Spiel werden abgewiesen', async () => {
  const netz = new Netz({}), r = await runde(netz, ['bram', 'liss', 'oona', 'tikk']); assert.equal(r.host.sitze.length, 4); const l = { gesendet: [], sende(o) { this.gesendet.push(o); }, ende: nichts, offen: true };
  r.host.json({ leitung: l }, { t: 'hallo', fassung: FASSUNG, name: 'x', held: 'bram', gekauft: {} }); assert.equal(l.gesendet[0].grund, 'voll');
  r.host.json({ leitung: l }, { t: 'hallo', fassung: 999, name: 'x', held: 'bram', gekauft: {} }); assert.equal(l.gesendet[1].grund, 'fassung'); assert.equal(r.host.sitze.length, 4);
});

test('Verstümmelte Pakete: höchstens eine Absage, nie ein Absturz', async () => {
  const netz = new Netz({ weg: 0.01 }), r = await runde(netz, ['bram', 'liss']); await r.host.starte(); const proben = []; const g = r.gaeste[0], echt = g.leitung.bei.flink; g.leitung.bei.flink = (d) => { if (proben.length < 400) proben.push(d); echt(d); };
  await laufe(r, netz, 15); assert.ok(proben.length > 100); let geworfen = 0;
  for (let i = 0; i < 20000; i++) {
    const d = proben[(Math.random() * proben.length) | 0].slice(), n = 1 + ((Math.random() * 4) | 0); for (let k = 0; k < n; k++) d[(Math.random() * d.length) | 0] = Math.random() * 256; const kurz = Math.random() < 0.3 ? d.slice(0, Math.random() * d.length) : d;
    try { liesPaket(kurz); } catch (e) { assert.ok(e instanceof RangeError || e instanceof TypeError, String(e)); geworfen++; }
    g.unsinn = 0; g.bytes(kurz); r.host.sitze[1].unsinn = 0; r.host.eingabe(r.host.sitze[1], kurz);
  }
  assert.ok(geworfen > 1000); await laufe(r, netz, 2); assert.ok(g.G.spieler.every(({ p }) => Number.isFinite(p.x) && Number.isFinite(p.hp)));
});

test('Ereignisse: persönliche nur für den, den sie angehen, ferne gar nicht', () => {
  const s = { nr: 1, p: { x: 0, y: 0 } };
  assert.ok(!betrifft({ t: 'muenze', nr: 0 }, s)); assert.ok(betrifft({ t: 'muenze', nr: 1 }, s)); assert.ok(!betrifft({ t: 'hieb', nr: 0, x: 60, y: 0, r: 3 }, s)); assert.ok(betrifft({ t: 'boss', nr: 0, x: 60, y: 0 }, s));
  const { fest, flink } = schreibeEreignisse([{ e: { t: 'ansage', nr: 0, text: 'Hallo', art: 'gefahr' }, zeit: 1 }], { nr: 1, abschnitt: 0, zeit: 1.03 }, s); assert.equal(flink.length, 0); assert.equal(liesPaket(fest[0]).liste[0].e.text, 'Hallo');
});
