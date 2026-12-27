// Einladungscode, Nachrichtenprüfung und Byte-Werkzeuge: Fremde Daten dürfen nie mehr als eine Absage auslösen.

import test from 'node:test';
import assert from 'node:assert/strict';
import { packe, entpacke, ausSdp, zuSdp, CodeFehler } from '../game/js/netz/code.js';
import { Schreiber, Leser } from '../game/js/netz/puffer.js';
import { saubererText, NAME_MAX } from '../game/js/core/text.js';
import { Zaehler } from '../game/js/netz/leitung.js';
import { liesVomGast, liesVomGastgeber } from '../game/js/netz/nachrichten.js';

const SDP = ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  'a=candidate:1 1 udp 2113937151 0b2f9a10-1c2d-4e3f-8a9b-0c1d2e3f4a5b.local 50000 typ host generation 0', 'a=candidate:2 1 udp 2113937151 192.168.1.20 50001 typ host', 'a=candidate:3 1 tcp 1518280447 192.168.1.20 9 typ host tcptype active',
  'a=candidate:4 1 udp 1677729535 84.12.13.14 61000 typ srflx raddr 0.0.0.0 rport 0', 'a=candidate:5 1 udp 1677729535 2003:c0:8f::1:2 61001 typ srflx raddr :: rport 0', 'a=candidate:6 1 udp 1 127.0.0.1 700 typ host',
  'a=ice-ufrag:Ab+/', 'a=ice-pwd:0123456789abcdefghijABCD', `a=fingerprint:sha-256 ${Array.from({ length: 32 }, (_, i) => i.toString(16).padStart(2, '0').toUpperCase()).join(':')}`, 'a=setup:actpass', 'a=mid:0', ''].join('\r\n');

test('Einladungscode überlebt Hin- und Rückweg, auch mit Leerzeichen und Umbrüchen', () => {
  const d = ausSdp(SDP, 'einladung', 4711), c = packe(d);
  assert.ok(c.length < 220, `${c.length} Zeichen`);
  const e = entpacke(` ${c.slice(0, 40)}\n ${c.slice(40)} `, 'einladung');
  assert.deepEqual(e.wege.map((w) => w.port), [61000, 61001, 50000, 50001], 'TCP und die eigene Schleife fehlen, Internetadressen stehen vorn');
  assert.equal(e.wege[1].ip, '2003:c0:8f:0:0:0:1:2'); assert.equal(e.wege[2].ip, '0b2f9a10-1c2d-4e3f-8a9b-0c1d2e3f4a5b.local');
  assert.equal(e.ufrag, 'Ab+/'); assert.equal(e.id, 4711); assert.deepEqual([...e.finger], [...d.finger]);
  assert.match(zuSdp(e), /a=setup:actpass/); assert.deepEqual(ausSdp(zuSdp(e), 'einladung', 4711).wege.length, 4);
});

test('Beschädigte und verwechselte Codes werden mit einem Satz abgelehnt', () => {
  const c = packe(ausSdp(SDP, 'einladung', 1));
  assert.throws(() => entpacke(c, 'antwort'), CodeFehler);
  for (const s of ['', 'hallo', c.slice(0, -4), '<script>'.repeat(20), c.replace(/.$/, (z) => (z === 'A' ? 'Q' : 'A')), 'A'.repeat(500)]) assert.throws(() => entpacke(s, 'einladung'), CodeFehler);
  for (let i = 0; i < 3000; i++) { // ein Zeichen vertauscht
    const k = (Math.random() * c.length) | 0, z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[(Math.random() * 64) | 0];
    if (z !== c[k] && k < c.length - 1) assert.throws(() => entpacke(c.slice(0, k) + z + c.slice(k + 1), 'einladung'), CodeFehler);
  }
});

test('Kein Code kann Zeilen in den SDP schmuggeln', () => {
  const d = ausSdp(SDP, 'einladung', 1);
  assert.throws(() => entpacke(packe({ ...d, ufrag: 'a\r\na=x' }), 'einladung'), CodeFehler);
  assert.throws(() => entpacke(packe({ ...d, wege: [{ ip: '127.0.0.1', port: 5, herkunft: 'host' }] }), 'einladung'), CodeFehler);
  assert.throws(() => entpacke(packe({ ...d, wege: [] }), 'einladung'), CodeFehler);
});

test('Schreiber und Leser: Werte bleiben erhalten, Überlauf wirft', () => {
  const s = new Schreiber(2); s.u8(300).i16(-5).ort(-12.5).winkel(-1).farbe('#ff8a2e').text('Grüße', 10).f32(NaN);
  const l = new Leser(s.fertig());
  assert.equal(l.u8(), 255); assert.equal(l.i16(), -5); assert.equal(l.ort(), -12.5); assert.ok(Math.abs(l.winkel() - (Math.PI * 2 - 1)) < 0.001);
  assert.match(l.farbe(), /^#f[f0-9a-f]8[0-9a-f]{3}$/); assert.equal(l.text(10), 'Grüße'); assert.equal(l.f32(), 0); assert.throws(() => l.u8(), RangeError);
});

test('Namen: Steuerzeichen und Überlänge verschwinden', () => {
  assert.equal(saubererText('  An\u202Ena\u0000\n ', 14), 'Anna');
  const h = { t: 'hallo', fassung: 1, name: 'x'.repeat(40), held: 'bram', gekauft: { kraft: 99, boese: 5 } }, m = liesVomGast(h);
  assert.equal(m.name.length, NAME_MAX); assert.ok(!('boese' in m.gekauft));
  assert.equal(liesVomGast({ ...h, name: '\u0007' }).name, 'Namenlos');
});

test('Nachrichten: nur bekannte Arten, nur erlaubte Werte, keine fremden Felder', () => {
  assert.equal(liesVomGast({ t: 'constructor' }), null); assert.equal(liesVomGast({ t: '__proto__' }), null); assert.equal(liesVomGast(null), null);
  assert.equal(liesVomGast({ t: 'karte', hand: 1, i: 3 }), null); assert.equal(liesVomGast({ t: 'karte', hand: 1.5, i: 0 }), null);
  assert.deepEqual(JSON.parse(JSON.stringify(liesVomGast({ t: 'held', held: 'liss', gekauft: { kraft: 2, boese: 9 }, mehr: 1 }))), { t: 'held', held: 'liss', gekauft: { kraft: 2 } });
  assert.equal(liesVomGast({ t: 'start' }), null, 'Ein Gast kann keinen Lauf starten');
  assert.equal(liesVomGastgeber({ t: 'raum', du: 0, sitze: [], modus: { art: 'level', nr: 99 } }), null);
  assert.equal(liesVomGastgeber({ t: 'raum', du: 0, sitze: [], modus: { art: 'tag', datum: '2026-12-24', regeln: ['x'] } }).modus.regeln.length, 2);
  const hand = { t: 'hand', hand: 1, art: 'stufe', angebote: [{ art: 'weg', id: 'q', weg: 'a', stufe: 3 }], startkarten: 0, stufe: 4, neuMischen: 2, merken: 3, verbannen: 1, rest: 25 };
  assert.ok(liesVomGastgeber(hand)); assert.equal(liesVomGastgeber({ ...hand, angebote: [{ art: 'weg', id: 'klingen', weg: 'a', stufe: 3 }] }), null);
  assert.equal(liesVomGastgeber({ ...hand, gemerkt: 0 }).gemerkt, 0); assert.equal(liesVomGastgeber({ ...hand, merken: -1 }), null);
  assert.ok(liesVomGast({ t: 'merke', hand: 1, i: 2 })); assert.equal(liesVomGast({ t: 'verbanne', hand: 1, i: 3 }), null); assert.equal(liesVomGast({ t: 'merke', hand: 'x', i: 0 }), null);
  const wehr = liesVomGast({ t: 'held', held: 'liss', gekauft: { waffe: 99, schaerfe: 1e9 } }); assert.ok(!wehr || (!(wehr.gekauft.waffe > 2) && !(wehr.gekauft.schaerfe > 4)));
});

test('Zufälliger Unsinn bringt die Prüfung nie zum Absturz', () => {
  const wert = (t = 0) => { const z = Math.random(); return z < 0.15 ? null : z < 0.3 ? Math.random() * 1e9 - 5e8 : z < 0.4 ? NaN : z < 0.5 ? 'x'.repeat(Math.random() * 60) : z < 0.6 ? true : t > 2 ? 0 : z < 0.8 ? Array.from({ length: 5 }, () => wert(t + 1)) : Object.fromEntries(['nr', 'name', 'held', 'art', 'modus', 'hand', 'i', 'angebote'].map((k) => [k, wert(t + 1)])); };
  for (let i = 0; i < 4000; i++) for (const t of ['hallo', 'start', 'raum', 'hand', 'ausbau', 'ende', 'karte']) { const o = { ...(wert() ?? {}), t }; liesVomGast(o); liesVomGastgeber(o); }
});

test('Zähler: Schübe gehen durch, Dauerfeuer nicht', () => {
  const z = new Zaehler(100, 200, 0); let n = 0;
  for (let i = 0; i < 1000; i++) if (z.darf(0)) n++;
  assert.equal(n, 200); assert.ok(!z.darf(5)); assert.ok(z.darf(1000));
});
