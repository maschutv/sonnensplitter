// Ein vergessener Import fällt erst auf, wenn die Zeile läuft (so blieb der Endschirm einmal zu).
// Deshalb: Wer den Namen einer anderen Datei aufruft oder benutzt, muss ihn einführen oder selbst anlegen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const WURZEL = new URL('../game/js/', import.meta.url);
const dateien = fs.readdirSync(WURZEL, { recursive: true }).map(String).filter((d) => d.endsWith('.js') && !/bibliothek|vendor|three/.test(d));
const text = new Map(dateien.map((d) => [d, fs.readFileSync(new URL(d.split(path.sep).join('/'), WURZEL), 'utf8')]));
const ohneBeiwerk = (q) => q.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1').replace(/'(?:\\.|[^'\\\n])*'/g, "''")
  .replace(/^\s*(?:float|vec\d) \w+ =.*$/gm, ''); // Zeilen im Shader haben eigene Funktionen gleichen Namens

/** Namen, die eine Datei ausführt: nur Funktionen, Klassen und Großgeschriebenes, die sind unverwechselbar. */
const ausgefuehrt = new Set();
for (const q of text.values()) for (const m of q.matchAll(/export (?:async )?(?:(?:function\*?|class) (\w+)|const (?:([A-Z]\w*)|(\w+) = (?:\([^)]*\)|\w+) =>))/g)) ausgefuehrt.add(m[1] ?? m[2] ?? m[3]);

export function fehlende(quelle) {
  const q = ohneBeiwerk(quelle), fehlt = [];
  for (const n of ausgefuehrt) {
    const gross = /^[A-Z]/.test(n);
    const benutzt = new RegExp(gross ? `(?<![\\w.$])${n}(?![\\w$]|\\s*:)` : `(?<![\\w.$]|function |async )${n}\\((?![^()]*\\)\\s*\\{)`).test(q);
    if (!benutzt) continue;
    const da = new RegExp(`import[^;]*\\b${n}\\b[^;]*from|(?:function\\*?|class|const|let|var) ${n}\\b|, ${n} = |(?:const|let|var) [^;=]*[{,]\\s*(?:\\w+:\\s*)?${n}\\b|[(,{]\\s*${n}\\s*(?:=[^=][^,)]*)?[,)}][^;\\n]*=>`).test(q);
    if (!da) fehlt.push(n);
  }
  return fehlt;
}

test('jede Datei führt ein, was sie benutzt', () => {
  assert.ok(ausgefuehrt.size > 100, 'die Liste der Namen ist gefüllt');
  assert.deepEqual([...text].flatMap(([d, q]) => fehlende(q).map((n) => `${d}: ${n}`)), []);
});

test('ein vergessener Import fällt auf', () => {
  const q = text.get('main.js');
  assert.deepEqual(fehlende(q.replace(/import \{ mitPaktlohn \}.*\n/, '')), ['mitPaktlohn']);
});
