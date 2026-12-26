// Selbstaktualisierung: nimmt nur echte, neuere, unveränderte Pakete und lässt sonst alles beim Alten.
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { ABFRAGE, PROJEKT, istNeuer, waehleUpdate, orte, helferZiel, ersetze, Aktualisierer } = require('../aktualisierung.js');

const umbenennen = fs.rename;
const INHALT = Buffer.from('neue Version'.repeat(5000));
const antwort = (aenderung = {}, paket = {}) => ({
  tag_name: 'v1.3.0', draft: false, prerelease: false,
  assets: [{ name: 'Sonnensplitter.exe', size: INHALT.length, digest: `sha256:${crypto.createHash('sha256').update(INHALT).digest('hex')}`, browser_download_url: `https://github.com/${PROJEKT}/releases/download/v1.3.0/Sonnensplitter.exe`, ...paket }], ...aenderung,
});
/** Spielordner mit alter Exe und ein nachgestelltes GitHub, das `daten` als Paket liefert. */
async function aufbau(t, daten = INHALT, meldung = antwort()) {
  const ordner = await fs.mkdtemp(path.join(os.tmpdir(), 'sonne-')), exe = path.join(ordner, 'Mein Spiel.exe'), gemeldet = []; t.after(() => fs.rm(ordner, { recursive: true, force: true }));
  await fs.writeFile(exe, 'alte Version');
  const holen = async (url) => (url === ABFRAGE ? Response.json(meldung) : new Response(daten));
  return { ordner, exe, gemeldet, a: new Aktualisierer({ exe, version: '1.2.0', holen, melde: (s) => gemeldet.push(s) }) };
}

test('vergleicht Versionen', () => {
  for (const [a, b, n] of [['1.2.1', '1.2.0', true], ['1.10.0', '1.9.9', true], ['1.2.0', '1.2.0', false], ['1.1.9', '1.2.0', false], ['2', '1.2.0', false], ['1.3.0-beta', '1.2.0', false]]) assert.strictEqual(istNeuer(a, b), n, `${a} ${b}`);
});

test('nimmt nur vollständige Veröffentlichungen aus dem eigenen Projekt', () => {
  assert.strictEqual(waehleUpdate(antwort(), '1.2.0').version, '1.3.0');
  for (const x of [null, {}, [], antwort({ draft: true }), antwort({ prerelease: true }), antwort({ tag_name: 'v1.2.0' }), antwort({ assets: [] }), antwort({ assets: [null] }), antwort({ assets: 'x' }), antwort({}, { digest: null }), antwort({}, { digest: 'md5:1' }), antwort({}, { name: 'virus.exe' }), antwort({}, { size: 5e9 }), antwort({}, { browser_download_url: 'https://example.com/Sonnensplitter.exe' })]) assert.strictEqual(waehleUpdate(x, '1.2.0'), null);
});

test('lädt das Paket neben das Spiel, einmal, und setzt es unter dem eigenen Namen ein', async (t) => {
  const { ordner, exe, a, gemeldet } = await aufbau(t), { paket } = orte(exe);
  assert.strictEqual(await a.suche(), true); assert.deepStrictEqual(gemeldet.map((s) => s.art).filter((x, i, l) => x !== l[i - 1]), ['sucht', 'laedt', 'bereit']);
  const prozent = gemeldet.filter((s) => s.art === 'laedt').map((s) => s.anteil); assert.strictEqual(prozent[0], 0); assert.strictEqual(prozent.at(-1), 100); assert.deepStrictEqual(prozent, [...new Set(prozent)]); assert.deepStrictEqual(a.stand, { art: 'bereit', version: '1.3.0' });
  assert.strictEqual(await a.suche(), false); assert.strictEqual(a.stand.art, 'bereit', 'ein fertiges Update bleibt bereit');
  assert.strictEqual(await fs.readFile(exe, 'utf8'), 'alte Version'); assert.strictEqual(helferZiel(paket), exe); assert.strictEqual(helferZiel(exe), null); assert.strictEqual(helferZiel(undefined), null);
  await ersetze(paket, exe); assert.deepStrictEqual(await fs.readFile(exe), INHALT); assert.deepStrictEqual((await fs.readdir(ordner)).sort(), ['Mein Spiel-Update.exe', 'Mein Spiel.exe']);
});

test('verwirft beschädigte, zu kurze und zu lange Pakete', async (t) => {
  for (const daten of [Buffer.from('x'.repeat(INHALT.length)), INHALT.subarray(0, 100), Buffer.concat([INHALT, INHALT])]) {
    const { ordner, exe, a, gemeldet } = await aufbau(t, daten);
    await assert.rejects(a.suche(), /Prüfsumme/); assert.strictEqual(await fs.readFile(exe, 'utf8'), 'alte Version'); assert.deepStrictEqual(await fs.readdir(ordner), ['Mein Spiel.exe']); assert.strictEqual(a.stand.art, 'fehler'); assert.ok(gemeldet.every((s) => s.art !== 'bereit'));
  }
});

test('misslingt der Tausch, bleibt die alte Exe', async (t) => {
  const geduld = { versuche: 2, pauseMs: 1 }, { ordner, exe } = await aufbau(t), { paket } = orte(exe);
  await assert.rejects(ersetze(paket, exe, geduld)); // Paket fehlt
  await fs.writeFile(paket, INHALT); t.mock.method(fs, 'rename', async (von, nach) => { if (von.endsWith('.neu')) throw new Error('gesperrt'); await umbenennen(von, nach); });
  await assert.rejects(ersetze(paket, exe, geduld), /gesperrt/); assert.strictEqual(await fs.readFile(exe, 'utf8'), 'alte Version'); assert.deepStrictEqual((await fs.readdir(ordner)).sort(), ['Mein Spiel-Update.exe', 'Mein Spiel.exe']);
});

test('meldet, ob das Spiel aktuell ist oder die Suche scheitert', async (t) => {
  const neueste = await aufbau(t, INHALT, antwort({ tag_name: 'v1.2.0' })); assert.strictEqual(await neueste.a.suche(), false); assert.deepStrictEqual(neueste.gemeldet, [{ art: 'sucht' }, { art: 'aktuell' }]);
  const { a } = await aufbau(t); a.holen = async () => { throw new Error('kein Netz'); }; await assert.rejects(a.suche()); assert.strictEqual(a.stand.art, 'fehler');
  a.holen = async () => new Response('', { status: 404 }); assert.strictEqual(await a.suche(), false); assert.strictEqual(a.stand.art, 'aktuell');
  a.holen = async () => new Response('', { status: 403 }); await assert.rejects(a.suche()); assert.strictEqual(a.stand.art, 'fehler');
});

test('fällt das Netz nach dem Laden aus, bleibt das fertige Update einsetzbar; ein neueres löst es ab', async (t) => {
  const { exe, a, gemeldet } = await aufbau(t), { paket } = orte(exe), gut = a.holen; await a.suche();
  a.holen = async () => { throw new Error('kein Netz'); }; await assert.rejects(a.suche()); assert.strictEqual(a.stand.art, 'bereit'); assert.deepStrictEqual(await fs.readFile(paket), INHALT);
  const neuer = antwort({ tag_name: 'v1.4.0' }, { browser_download_url: `https://github.com/${PROJEKT}/releases/download/v1.4.0/Sonnensplitter.exe` });
  a.holen = async (url) => (url === ABFRAGE ? Response.json(neuer) : new Response('kaputt')); gemeldet.length = 0;
  await assert.rejects(a.suche()); assert.strictEqual(gemeldet[0].art, 'laedt'); assert.strictEqual(a.stand.art, 'fehler'); await assert.rejects(fs.access(paket)); // halb geladen gilt nichts mehr als bereit
  a.holen = gut; assert.strictEqual(await a.suche(), true); assert.strictEqual(a.stand.art, 'bereit');
});
