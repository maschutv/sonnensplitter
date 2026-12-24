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
  return { ordner, exe, gemeldet, a: new Aktualisierer({ exe, version: '1.2.0', holen, bereit: (v) => gemeldet.push(v) }) };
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
  assert.strictEqual(await a.suche(), true); assert.deepStrictEqual(gemeldet, ['1.3.0']); assert.strictEqual(await a.suche(), false);
  assert.strictEqual(await fs.readFile(exe, 'utf8'), 'alte Version'); assert.strictEqual(helferZiel(paket), exe); assert.strictEqual(helferZiel(exe), null); assert.strictEqual(helferZiel(undefined), null);
  await ersetze(paket, exe); assert.deepStrictEqual(await fs.readFile(exe), INHALT); assert.deepStrictEqual((await fs.readdir(ordner)).sort(), ['Mein Spiel-Update.exe', 'Mein Spiel.exe']);
});

test('verwirft beschädigte, zu kurze und zu lange Pakete', async (t) => {
  for (const daten of [Buffer.from('x'.repeat(INHALT.length)), INHALT.subarray(0, 100), Buffer.concat([INHALT, INHALT])]) {
    const { ordner, exe, a, gemeldet } = await aufbau(t, daten);
    await assert.rejects(a.suche(), /Prüfsumme/); assert.strictEqual(await fs.readFile(exe, 'utf8'), 'alte Version'); assert.deepStrictEqual(await fs.readdir(ordner), ['Mein Spiel.exe']); assert.deepStrictEqual(gemeldet, []);
  }
});

test('misslingt der Tausch, bleibt die alte Exe', async (t) => {
  const geduld = { versuche: 2, pauseMs: 1 }, { ordner, exe } = await aufbau(t), { paket } = orte(exe);
  await assert.rejects(ersetze(paket, exe, geduld)); // Paket fehlt
  await fs.writeFile(paket, INHALT); t.mock.method(fs, 'rename', async (von, nach) => { if (von.endsWith('.neu')) throw new Error('gesperrt'); await umbenennen(von, nach); });
  await assert.rejects(ersetze(paket, exe, geduld), /gesperrt/); assert.strictEqual(await fs.readFile(exe, 'utf8'), 'alte Version'); assert.deepStrictEqual((await fs.readdir(ordner)).sort(), ['Mein Spiel-Update.exe', 'Mein Spiel.exe']);
});
