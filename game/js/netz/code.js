// Einladungscode: alles, was zwei Rechner brauchen, um sich direkt zu finden, in rund 120 Zeichen.
//
// WebRTC tauscht dafür sonst einen langen Text (SDP) aus. Ein fremder Text soll aber nie ungeprüft in die Verbindung.
// Deshalb stehen im Code nur die einzelnen Angaben, jede wird geprüft, und der SDP-Text entsteht hier neu.

import { Schreiber, Leser } from './puffer.js';

const KENNUNG = 0x53, FASSUNG = 1, MAX_WEGE = 8;
const ARTEN = ['einladung', 'antwort'];
const WEG = { v4: 0, v6: 1, mdns: 2 }, HERKUNFT = ['host', 'srflx'];
const ICE_ZEICHEN = /^[A-Za-z0-9+/]+$/;

export class CodeFehler extends Error {}

/** { art, id, ufrag, pwd, finger: Uint8Array(32), wege: [{ ip, port, herkunft }] } -> Text */
export function packe(d) {
  const s = new Schreiber(256);
  s.u8(KENNUNG).u8(FASSUNG).u8(ARTEN.indexOf(d.art)).u16(d.id);
  for (const t of [d.ufrag, d.pwd]) { s.u8(t.length); for (const z of t) s.u8(z.charCodeAt(0)); }
  s.bytes(d.finger); s.u8(d.wege.length);
  for (const w of d.wege) { const { art, bytes } = adresseZuBytes(w.ip); s.u8(art | (HERKUNFT.indexOf(w.herkunft) << 4)).bytes(bytes).u16(w.port); }
  const inhalt = s.fertig(), aus = new Uint8Array(inhalt.length + 2), p = pruefsumme(inhalt);
  aus.set(inhalt); aus[inhalt.length] = p >> 8; aus[inhalt.length + 1] = p & 255;
  return btoa(String.fromCharCode(...aus)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Text -> Angaben. Wirft CodeFehler mit einem Satz, den man dem Spieler zeigen kann. */
export function entpacke(text, art) {
  const roh = String(text).slice(0, 2000).replace(/\s+/g, '');
  if (!roh) throw new CodeFehler('Füge zuerst einen Code ein.');
  if (!/^[A-Za-z0-9_-]{60,600}$/.test(roh)) throw new CodeFehler('Das ist kein vollständiger Code.');
  let b; try { b = Uint8Array.from(atob(roh.replace(/-/g, '+').replace(/_/g, '/')), (z) => z.charCodeAt(0)); } catch { throw new CodeFehler('Das ist kein vollständiger Code.'); }
  if (b[0] !== KENNUNG) throw new CodeFehler('Das ist kein Code aus Sonnensplitter.');
  if (b[1] !== FASSUNG) throw new CodeFehler('Der Code stammt aus einer anderen Version des Spiels.');
  const inhalt = b.subarray(0, -2);
  if (pruefsumme(inhalt) !== ((b.at(-2) << 8) | b.at(-1))) throw new CodeFehler('Der Code ist beschädigt. Kopiere ihn noch einmal ganz.');
  try {
    const l = new Leser(inhalt); l.bytes(2);
    const d = { art: l.aus(ARTEN), id: l.u16(), ufrag: iceText(l, 4, 32), pwd: iceText(l, 22, 64), finger: l.bytes(32), wege: [] }, n = l.u8();
    if (n < 1 || n > MAX_WEGE) throw new RangeError('Wege');
    for (let i = 0; i < n; i++) d.wege.push(leseWeg(l));
    l.ende();
    if (d.art !== art) throw new CodeFehler(art === 'antwort' ? 'Das ist eine Einladung. Hier gehört der Antwortcode deines Mitspielers hin.' : 'Das ist ein Antwortcode. Hier gehört die Einladung des Gastgebers hin.');
    return d;
  } catch (e) { throw e instanceof CodeFehler ? e : new CodeFehler('Der Code ist beschädigt. Kopiere ihn noch einmal ganz.'); }
}

function iceText(l, min, max) {
  const n = l.u8(); if (n < min || n > max) throw new RangeError('Länge');
  const t = String.fromCharCode(...l.bytes(n)); if (!ICE_ZEICHEN.test(t)) throw new RangeError('Zeichen');
  return t;
}
function leseWeg(l) {
  const kopf = l.u8(), herkunft = HERKUNFT[kopf >> 4], art = kopf & 15;
  if (!herkunft || art > 2) throw new RangeError('Weg');
  const ip = bytesZuAdresse(art, l.bytes(art === WEG.v4 ? 4 : 16)), port = l.u16();
  if (!ip || port < 1) throw new RangeError('Adresse');
  return { ip, port, herkunft };
}

// ------------------------------------------------------------------ Adressen
const MDNS = /^([0-9a-f]{8})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{4})-([0-9a-f]{12})\.local$/;
const hex = (b) => [...b].map((q) => q.toString(16).padStart(2, '0')).join('');
const ausHex = (t) => Uint8Array.from(t.match(/../g), (q) => parseInt(q, 16));

function adresseZuBytes(ip) {
  if (MDNS.test(ip)) return { art: WEG.mdns, bytes: ausHex(ip.slice(0, 36).replace(/-/g, '')) };
  if (ip.includes(':')) return { art: WEG.v6, bytes: v6Bytes(ip) };
  return { art: WEG.v4, bytes: Uint8Array.from(ip.split('.'), Number) };
}
function v6Bytes(ip) {
  const [a, b] = ip.split('::').map((t) => (t ? t.split(':') : [])), teile = b ? [...a, ...Array(8 - a.length - b.length).fill('0'), ...b] : a;
  return Uint8Array.from(teile.flatMap((t) => { const w = parseInt(t, 16); return [w >> 8, w & 255]; }));
}
/** Nur Adressen, die zu einem anderen Rechner führen können; sonst null. */
function bytesZuAdresse(art, b) {
  if (art === WEG.mdns) { const h = hex(b); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}.local`; }
  if (art === WEG.v4) return b[0] === 0 || b[0] === 127 || b[0] >= 224 ? null : b.join('.');
  if (b[0] === 0xff || b.subarray(0, 8).every((q) => q === 0)) return null; // Mehrfachadressen, ::1, ::
  return Array.from({ length: 8 }, (_, i) => ((b[i * 2] << 8) | b[i * 2 + 1]).toString(16)).join(':');
}

// ------------------------------------------------------------------ SDP
/** Liest aus dem SDP der eigenen Verbindung, was in den Code gehört. */
export function ausSdp(sdp, art, id) {
  const zeile = (k) => sdp.match(new RegExp(`^a=${k}:(.+?)\\r?$`, 'm'))?.[1] ?? '';
  const finger = ausHex(zeile('fingerprint').replace(/^sha-256 /i, '').replace(/:/g, '')), wege = [];
  for (const [, kandidat] of sdp.matchAll(/^a=candidate:(.+?)\r?$/gm)) {
    const [, , netz, , ip, port, , herkunft] = kandidat.split(' ');
    if (netz.toLowerCase() !== 'udp' || !HERKUNFT.includes(herkunft) || wege.some((w) => w.ip === ip && w.port === +port)) continue;
    const { art: a, bytes } = adresseZuBytes(ip);
    if (bytesZuAdresse(a, bytes)) wege.push({ ip, port: +port, herkunft });
  }
  wege.sort((a, b) => HERKUNFT.indexOf(b.herkunft) - HERKUNFT.indexOf(a.herkunft)); // Adressen im Internet zuerst: die dürfen nicht wegfallen
  return { art, id, ufrag: zeile('ice-ufrag'), pwd: zeile('ice-pwd'), finger, wege: wege.slice(0, MAX_WEGE) };
}

/** runde > 0 frischt denselben Weg auf: andere Kennung, sonst gälte er als schon bekannt. */
export const kandidat = (w, i, runde = 0) => `candidate:${100 + i + runde * 10} 1 udp ${(w.herkunft === 'host' ? 2122260223 : 1686052607) - i * 256 - runde} ${w.ip} ${w.port} typ ${w.herkunft}${w.herkunft === 'host' ? '' : ' raddr 0.0.0.0 rport 0'}`;

export function zuSdp(d) {
  return ['v=0', `o=- ${1000 + d.id} 2 IN IP4 127.0.0.1`, 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    ...d.wege.map((w, i) => `a=${kandidat(w, i)}`), `a=ice-ufrag:${d.ufrag}`, `a=ice-pwd:${d.pwd}`, `a=fingerprint:sha-256 ${hex(d.finger).toUpperCase().match(/../g).join(':')}`,
    `a=setup:${d.art === 'einladung' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
}

/** CRC-16: erkennt Tippfehler und abgeschnittene Codes. */
function pruefsumme(b) {
  let c = 0xffff;
  for (const w of b) { c ^= w << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c;
}
