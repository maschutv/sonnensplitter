// Kleine Werkzeuge, um Zahlen platzsparend in Bytes zu schreiben und geprüft wieder zu lesen.
//
// Alles, was über das Netz kommt, gilt als fremd: Der Leser wirft bei jedem Wert außerhalb des Erlaubten.
// Wer ihn benutzt, fängt das ab und verwirft die Nachricht.

import { saubererText } from '../core/text.js';

const JE_METER = 200;
export const ORT_MAX = 160;

export class Schreiber {
  constructor(groesse = 2048) { this.b = new Uint8Array(groesse); this.v = new DataView(this.b.buffer); this.n = 0; }

  platz(k) {
    if (this.n + k > this.b.length) { const alt = this.b; this.b = new Uint8Array(Math.max(alt.length * 2, this.n + k)); this.b.set(alt); this.v = new DataView(this.b.buffer); }
    const i = this.n; this.n += k; return i;
  }
  u8(w) { const i = this.platz(1); this.v.setUint8(i, klemme(w, 0, 255)); return this; }
  u16(w) { const i = this.platz(2); this.v.setUint16(i, klemme(w, 0, 65535)); return this; }
  u32(w) { const i = this.platz(4); this.v.setUint32(i, klemme(w, 0, 0xffffffff)); return this; }
  i8(w) { const i = this.platz(1); this.v.setInt8(i, klemme(w, -128, 127)); return this; }
  i16(w) { const i = this.platz(2); this.v.setInt16(i, klemme(w, -32768, 32767)); return this; }
  f32(w) { const i = this.platz(4); this.v.setFloat32(i, Number.isFinite(w) ? w : 0); return this; }
  bytes(q) { const i = this.platz(q.length); this.b.set(q, i); return this; }

  /** Ort auf der Karte (Meter, auf 5 mm genau, höchstens ±ORT_MAX). */
  ort(w) { return this.i16(w * JE_METER); }
  /** Winkel im Bogenmaß als 1/65536 einer Umdrehung. */
  winkel(w) { return this.u16(((w / TAU) % 1 + 1) % 1 * 65535); }
  /** Farbe '#rrggbb' in zwei Bytes. */
  farbe(hex) { const c = parseInt(hex.slice(1), 16) || 0; return this.u16(((c >> 19) & 31) << 11 | ((c >> 10) & 63) << 5 | ((c >> 3) & 31)); }
  text(t, max = 90) { const q = KODIERER.encode(String(t).slice(0, max)); return this.u16(q.length).bytes(q); }

  /** Fertige Bytes als eigene Kopie; der Schreiber ist danach wieder leer. */
  fertig() { const aus = this.b.slice(0, this.n); this.n = 0; return aus; }
}

export class Leser {
  constructor(bytes) { this.v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); this.b = bytes; this.n = 0; }

  get rest() { return this.b.length - this.n; }
  platz(k) { const i = this.n; if (i + k > this.b.length) throw new RangeError('Nachricht zu kurz'); this.n += k; return i; }
  u8() { return this.v.getUint8(this.platz(1)); }
  u16() { return this.v.getUint16(this.platz(2)); }
  u32() { return this.v.getUint32(this.platz(4)); }
  i8() { return this.v.getInt8(this.platz(1)); }
  i16() { return this.v.getInt16(this.platz(2)); }
  f32(a = -1e9, b = 1e9) { const w = this.v.getFloat32(this.platz(4)); if (!(w >= a && w <= b)) throw new RangeError('Zahl außerhalb des Erlaubten'); return w; }
  bytes(k) { const i = this.platz(k); return this.b.slice(i, i + k); }
  /** Nummer in einer Liste mit n Einträgen. */
  aus(liste) { const i = this.u8(); if (i >= liste.length) throw new RangeError('unbekannte Kennung'); return liste[i]; }

  ort() { return this.i16() / JE_METER; }
  winkel() { return (this.u16() / 65535) * TAU; }
  farbe() { return farbText(this.u16()); }
  text(max = 90) { const l = this.u16(); if (l > max * 4) throw new RangeError('Text zu lang'); return saubererText(DEKODIERER.decode(this.bytes(l)), max); }
  ende() { if (this.rest) throw new RangeError('Nachricht zu lang'); }
}

const TAU = Math.PI * 2, KODIERER = new TextEncoder(), DEKODIERER = new TextDecoder('utf-8', { fatal: true });
const klemme = (w, a, b) => { const g = Math.round(w); return g >= a ? (g <= b ? g : b) : a; }; // NaN wird zu a

const farben = new Map(); // Die Grafik merkt sich Farben als Text, deshalb gleiche Zahl = gleicher Text
function farbText(w) {
  let t = farben.get(w);
  if (!t) { const r = (w >> 11) & 31, g = (w >> 5) & 63, b = w & 31; farben.set(w, (t = '#' + [(r * 255) / 31, (g * 255) / 63, (b * 255) / 31].map((q) => Math.round(q).toString(16).padStart(2, '0')).join(''))); }
  return t;
}
