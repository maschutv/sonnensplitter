// Sicherheitstests für das app://-Protokoll: Es darf nur Dateien aus dem Spielordner ausliefern.
const test = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const { resolveGameFile } = require('../protocol.js');

const GAME = path.resolve(__dirname, '..', 'game');
const r = (url) => resolveGameFile(GAME, url);

test('liefert erlaubte Spieldateien', () => {
  assert.deepStrictEqual(r('app://sonnensplitter/index.html'), { file: path.join(GAME, 'index.html'), type: 'text/html; charset=utf-8' });
  assert.strictEqual(r('app://sonnensplitter/js/main.js').type, 'text/javascript; charset=utf-8');
  assert.strictEqual(r('app://sonnensplitter/assets/karten/blitz.jpg').type, 'image/jpeg');
});

test('verhindert Pfad-Ausbruch aus dem Spielordner', () => {
  for (const url of [
    'app://sonnensplitter/../main.js',
    'app://sonnensplitter/%2e%2e/main.js',
    'app://sonnensplitter/%2e%2e%2f%2e%2e%2fWindows/win.ini',
    'app://sonnensplitter/..%5c..%5cmain.js',
    'app://sonnensplitter/js/..%2f..%2f..%2fprotocol.js',
  ]) {
    const hit = r(url);
    assert.ok(hit === null || hit.file.startsWith(GAME + path.sep), `${url} -> ${hit && hit.file}`);
  }
});

test('weist fremde Hosts, Schemata und Dateitypen ab', () => {
  assert.strictEqual(r('app://anderer-host/index.html'), null);
  assert.strictEqual(r('file:///C:/Windows/win.ini'), null);
  assert.strictEqual(r('https://sonnensplitter/index.html'), null);
  assert.strictEqual(r('app://sonnensplitter/js/package.json'), null);
  assert.strictEqual(r('app://sonnensplitter/geheim.exe'), null);
  assert.strictEqual(r('app://sonnensplitter/index.html%00.png'), null);
  assert.strictEqual(r('app://sonnensplitter/%E0%A4%A'), null);
  assert.strictEqual(r('kein url'), null);
});
