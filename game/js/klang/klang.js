// Ton: Geräusche und Musik entstehen im Programm (WebAudio), es gibt keine Klangdateien.

import { rnd } from '../core/util.js';

const hz = (n) => 440 * 2 ** ((n - 69) / 12);

// Musik je Ort: Grundton, Akkorde (Halbtöne über dem Grundton), Tonleiter, Tempo
const STUECKE = {
  menue: { bpm: 76, ton: 50, akkorde: [[0, 7, 15], [-4, 3, 12], [3, 10, 19], [-2, 5, 14]], leiter: [0, 2, 3, 7, 10, 12], ruhig: true },
  wald: { bpm: 122, ton: 50, akkorde: [[0, 7, 15], [-4, 3, 12], [3, 10, 19], [-2, 5, 14]], leiter: [0, 2, 3, 5, 7, 10, 12] },
  asche: { bpm: 130, ton: 48, akkorde: [[0, 7, 12], [1, 8, 13], [0, 7, 15], [-2, 5, 10]], leiter: [0, 1, 3, 5, 7, 8, 12] },
  sterne: { bpm: 126, ton: 52, akkorde: [[0, 7, 16], [2, 9, 18], [-3, 4, 12], [-5, 2, 11]], leiter: [0, 2, 4, 6, 7, 9, 11, 12] },
  boss: { bpm: 146, ton: 47, akkorde: [[0, 7, 12], [0, 7, 13], [3, 10, 15], [1, 8, 13]], leiter: [0, 1, 3, 5, 7, 8, 10, 12] },
};

export class Klang {
  constructor() { this.c = null; this.zuletzt = {}; this.laut = { musik: 0.5, klang: 0.7 }; this.stueck = 'menue'; this.spannung = 0; this.stimmen = 0; }

  /** Erst nach einem Klick oder Tastendruck erlaubt. */
  wecke() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    const c = (this.c = new AudioContext()), k = c.createDynamicsCompressor(); k.threshold.value = -16; k.ratio.value = 5; k.connect(c.destination);
    this.gK = c.createGain(); this.gM = c.createGain(); this.gK.connect(k); this.gM.connect(k);
    // Hall aus abklingendem Rauschen
    const n = c.sampleRate * 1.8, b = c.createBuffer(2, n, c.sampleRate); for (let s = 0; s < 2; s++) { const d = b.getChannelData(s); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    this.hall = c.createConvolver(); this.hall.buffer = b; const h = c.createGain(); h.gain.value = 0.32; this.hall.connect(h); h.connect(k);
    this.rausch = c.createBuffer(1, c.sampleRate, c.sampleRate); const r = this.rausch.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
    this.stelle(this.laut); this.takt = 0; this.naechster = c.currentTime + 0.1;
  }

  stelle(l) { this.laut = { musik: l.musik, klang: l.klang }; if (!this.c) return; this.gM.gain.setTargetAtTime(l.musik * 0.5, this.c.currentTime, 0.05); this.gK.gain.setTargetAtTime(l.klang * 0.8, this.c.currentTime, 0.02); }

  // ---------------------------------------------------------------- Bausteine
  ton({ f, f2 = f, zeit = 0.2, laut = 0.2, form = 'sine', an = 0.003, start = 0, ziel = this.gK, hall = 0, filter = 0 }) {
    const c = this.c, t = c.currentTime + start, o = c.createOscillator(), g = c.createGain(); o.type = form; o.frequency.setValueAtTime(Math.max(20, f), t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + zeit);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(zeit, an + 0.02));
    let e = o; if (filter) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = filter; o.connect(q); e = q; }
    e.connect(g); g.connect(ziel); if (hall) { const h = c.createGain(); h.gain.value = hall; g.connect(h); h.connect(this.hall); }
    o.start(t); o.stop(t + zeit + 0.05);
  }
  zisch({ f = 1200, f2 = f, q = 1, zeit = 0.2, laut = 0.2, art = 'bandpass', start = 0, ziel = this.gK, hall = 0, an = 0.002 }) {
    const c = this.c, t = c.currentTime + start, s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rausch; s.loop = true; k.type = art; k.Q.value = q; k.frequency.setValueAtTime(f, t); if (f2 !== f) k.frequency.exponentialRampToValueAtTime(f2, t + zeit);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut, t + an); g.gain.exponentialRampToValueAtTime(0.0001, t + zeit); s.connect(k); k.connect(g); g.connect(ziel); if (hall) { const h = c.createGain(); h.gain.value = hall; g.connect(h); h.connect(this.hall); }
    s.start(t, Math.random() * 0.8); s.stop(t + zeit + 0.05);
  }

  /** Höchstens alle `abstand` Sekunden, sonst wird aus Hunderten Treffern nur Lärm. */
  darf(name, abstand) { const t = this.c.currentTime; if (t - (this.zuletzt[name] ?? -9) < abstand) return false; this.zuletzt[name] = t; return true; }

  ereignisse(liste) { if (!this.c || this.c.state !== 'running' || this.laut.klang <= 0) return; for (const e of liste) KLAENGE[e.t]?.(this, e); }
  menue(art = 'klick') { if (this.c) KLAENGE['ui_' + art]?.(this, {}); }

  // ---------------------------------------------------------------- Musik
  musik(stueck, spannung = 0) { this.spannung = spannung; if (stueck !== this.stueck) { this.stueck = stueck; this.takt = 0; } }

  /** Plant Noten knapp voraus; einmal je Bild aufrufen. */
  schritt() {
    if (!this.c || this.c.state !== 'running' || this.laut.musik <= 0) return;
    const M = STUECKE[this.stueck] || STUECKE.menue, sech = 60 / M.bpm / 4;
    if (this.naechster < this.c.currentTime - 0.5) this.naechster = this.c.currentTime + 0.05;
    while (this.naechster < this.c.currentTime + 0.14) { this.note(M, this.takt++, this.naechster - this.c.currentTime, sech); this.naechster += sech; }
  }

  note(M, n, start, sech) {
    const s = n % 16, takt = Math.floor(n / 16), ak = M.akkorde[Math.floor(takt / 2) % 4], ziel = this.gM, z = M.ruhig ? 0 : this.spannung;
    if (s === 0 && takt % 2 === 0) for (const a of ak) this.ton({ f: hz(M.ton + a + 12), zeit: sech * 32, an: sech * 6, laut: 0.045, form: 'triangle', start, ziel, hall: 0.6 }), this.ton({ f: hz(M.ton + a + 12) * 1.004, zeit: sech * 32, an: sech * 8, laut: 0.022, form: 'sawtooth', filter: 700 + z * 900, start, ziel });
    // Melodie: wiederkehrendes Motiv, aus der Taktzahl abgeleitet statt gewürfelt
    const m = (takt % 8) * 16 + s, spiel = M.ruhig ? s % 4 === 0 : [0, 3, 6, 8, 11, 14].includes(s) || (z > 0.5 && s % 2 === 0);
    if (spiel && (takt % 4 !== 3 || s < 10)) { const i = (m * 7 + ((m * m) >> 3) + (takt % 4) * 2) % M.leiter.length; this.ton({ f: hz(M.ton + 24 + M.leiter[i] + (ak[0] === -4 ? 0 : 0)), zeit: M.ruhig ? 0.9 : 0.28, laut: M.ruhig ? 0.05 : 0.032 + z * 0.012, form: 'triangle', start, ziel, hall: 0.9 }); }
    if (M.ruhig) return;
    if (s % 2 === 0 && (s % 8 !== 6 || z > 0.4)) this.ton({ f: hz(M.ton - 12 + ak[0] + (s % 8 === 4 ? 12 : 0)), zeit: sech * 1.7, laut: 0.12, form: 'sawtooth', filter: 260 + z * 520, start, ziel });
    if (s % 8 === 0 || (z > 0.55 && s % 4 === 0) || (z > 0.8 && s === 14)) this.ton({ f: 135, f2: 42, zeit: 0.2, laut: 0.34, start, ziel });
    if (s % 8 === 4) { this.zisch({ f: 1700, q: 0.7, zeit: 0.15, laut: 0.13, start, ziel, hall: 0.25 }); this.ton({ f: 210, f2: 120, zeit: 0.1, laut: 0.1, form: 'triangle', start, ziel }); }
    if (z > 0.2 && s % 2 === (z > 0.6 ? n % 2 : 0)) this.zisch({ f: 8200, art: 'highpass', zeit: s % 4 === 2 ? 0.07 : 0.028, laut: 0.035, start, ziel });
  }
}

const KLAENGE = {
  treffer(k, e) {
    if (e.still || !k.darf('treffer', e.crit ? 0.03 : 0.042)) return;
    k.zisch({ f: rnd(900, 1500), f2: 280, zeit: 0.075, laut: e.crit ? 0.2 : 0.11, q: 0.8 }); k.ton({ f: rnd(170, 230), f2: 70, zeit: 0.08, laut: e.crit ? 0.22 : 0.12, form: 'triangle' });
    if (e.crit && k.darf('crit', 0.09)) k.ton({ f: rnd(1500, 1800), f2: 900, zeit: 0.12, laut: 0.06, form: 'square', filter: 3500 });
  },
  tod(k, e) { if (!k.darf('tod', 0.05)) return; const t = rnd(0.85, 1.2); k.ton({ f: 380 * t, f2: 75, zeit: 0.15, laut: 0.1, form: 'square', filter: 1500 }); k.zisch({ f: 700, f2: 200, zeit: 0.16, laut: 0.1 }); if (e.elite) KLAENGE.beben(k, { gross: true }); },
  hieb(k, e) { if (k.darf('hieb', 0.07)) k.zisch({ f: e.r > 2.9 ? 420 : 900, f2: e.r > 2.9 ? 1500 : 3400, zeit: 0.15, an: 0.04, laut: 0.12, q: 1.6 }); },
  beben(k, e) { if (!k.darf(e.gross ? 'bebeng' : 'beben', 0.09)) return; const g = e.gross ? 1 : 0.55; k.ton({ f: 120, f2: 30, zeit: e.gross ? 0.65 : 0.32, laut: 0.5 * g }); k.zisch({ f: 900, f2: 90, zeit: e.gross ? 0.6 : 0.3, laut: 0.34 * g, art: 'lowpass', hall: 0.3 * g }); },
  platzer(k) { if (k.darf('platzer', 0.07)) { k.ton({ f: 420, f2: 130, zeit: 0.1, laut: 0.12 }); k.zisch({ f: 1600, f2: 500, zeit: 0.1, laut: 0.08 }); } },
  muendung(k) { if (k.darf('muendung', 0.07)) { k.ton({ f: rnd(880, 1050), f2: 220, zeit: 0.08, laut: 0.07, form: 'sawtooth', filter: 3000 }); } },
  blitz(k) { if (k.darf('blitz', 0.08)) k.zisch({ f: 5200, f2: 1300, zeit: 0.12, laut: 0.1, q: 2.5 }); },
  einschlag(k) { if (k.darf('einschlag', 0.09)) { k.zisch({ f: 6000, f2: 400, zeit: 0.22, laut: 0.18, hall: 0.3 }); k.ton({ f: 95, f2: 40, zeit: 0.2, laut: 0.22 }); } },
  schnitt(k) { if (k.darf('schnitt', 0.06)) k.zisch({ f: 1800, f2: 6500, zeit: 0.13, an: 0.02, laut: 0.15, q: 3 }); },
  dampf(k) { if (k.darf('dampf', 0.09)) k.zisch({ f: rnd(700, 1000), f2: 380, zeit: 0.2, an: 0.03, laut: 0.09, q: 0.7 }); },
  erz(k) { if (k.darf('erz', 0.06)) { k.ton({ f: rnd(1850, 1950), zeit: 0.3, laut: 0.07, form: 'triangle', hall: 0.7 }); k.ton({ f: 2850, zeit: 0.22, laut: 0.04, start: 0.05, hall: 0.8 }); } },
  strahl(k) { if (k.darf('strahl', 0.1)) { k.ton({ f: 1200, f2: 300, zeit: 0.35, laut: 0.1, form: 'sawtooth', filter: 2600, hall: 0.5 }); k.zisch({ f: 3000, f2: 900, zeit: 0.3, laut: 0.1 }); } },
  frost(k) { for (let i = 0; i < 4; i++) k.ton({ f: 1500 + i * 420, zeit: 0.4, laut: 0.035, start: i * 0.03, hall: 0.8 }); k.zisch({ f: 5000, f2: 1500, zeit: 0.4, laut: 0.09 }); },
  dorn(k) { if (k.darf('dorn', 0.055)) k.zisch({ f: 500, f2: 1500, zeit: 0.09, laut: 0.13, q: 2 }); },
  wurzeln(k) { k.zisch({ f: 200, f2: 900, zeit: 0.4, laut: 0.28, q: 1.5 }); k.ton({ f: 70, f2: 130, zeit: 0.35, laut: 0.25 }); },
  meteor(k) { if (k.darf('meteor', 0.15)) k.zisch({ f: 2600, f2: 380, zeit: 0.5, an: 0.2, laut: 0.12, q: 2 }); },
  gift(k) { k.zisch({ f: 380, f2: 900, zeit: 0.35, an: 0.1, laut: 0.1, q: 4 }); },
  rolle(k) { k.zisch({ f: 600, f2: 2600, zeit: 0.18, an: 0.05, laut: 0.2 }); },
  knapp(k) { if (k.darf('knapp', 0.1)) k.ton({ f: 1300, f2: 2100, zeit: 0.12, laut: 0.08, hall: 0.4 }); },
  autsch(k) { k.ton({ f: 210, f2: 60, zeit: 0.26, laut: 0.4, form: 'sawtooth', filter: 900 }); k.zisch({ f: 500, f2: 150, zeit: 0.2, laut: 0.25 }); },
  heilung(k) { [0, 4, 7].forEach((n, i) => k.ton({ f: hz(76 + n), zeit: 0.35, laut: 0.07, start: i * 0.06, hall: 0.6 })); },
  xp(k) { if (!k.darf('xp', 0.045)) return; k.reihe = k.c.currentTime - (k.reiheZeit || 0) < 0.35 ? Math.min(14, (k.reihe || 0) + 1) : 0; k.reiheZeit = k.c.currentTime; k.ton({ f: hz(79 + [0, 2, 4, 7, 9][k.reihe % 5] + 12 * ((k.reihe / 5) | 0)), zeit: 0.09, laut: 0.045 }); },
  muenze(k) { if (k.darf('muenze', 0.06)) { k.ton({ f: 1568, zeit: 0.07, laut: 0.06, form: 'square', filter: 5000 }); k.ton({ f: 2093, zeit: 0.16, laut: 0.06, form: 'square', filter: 5000, start: 0.06 }); } },
  stufe(k) { [0, 4, 7, 12, 16].forEach((n, i) => k.ton({ f: hz(67 + n), zeit: 0.5, laut: 0.1, form: 'triangle', start: i * 0.055, hall: 0.8 })); },
  gerettet(k) { KLAENGE.stufe(k); },
  ui_erfolg(k) { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => k.ton({ f: hz(72 + n), zeit: 0.4, laut: 0.09, form: 'triangle', start: i * 0.09, hall: 0.8 })); },
  stern(k) { k.ton({ f: 2400, f2: 420, zeit: 1.3, laut: 0.1, hall: 0.9 }); k.zisch({ f: 5200, f2: 700, zeit: 1.3, an: 0.5, laut: 0.1, q: 3, hall: 0.6 }); },
  kraft(k) { [0, 7, 12, 19, 24, 31].forEach((n, i) => k.ton({ f: hz(62 + n), zeit: 0.55, laut: 0.11, form: 'sawtooth', filter: 3200, start: i * 0.045, hall: 0.8 })); k.ton({ f: 70, f2: 280, zeit: 0.5, laut: 0.3 }); },
  waechst(k, e) { [0, 4, 7, 11, 14, 19].forEach((n, i) => k.ton({ f: hz(66 + n + e.stufe * 2), zeit: 0.4, laut: 0.09, form: 'triangle', start: i * 0.06, hall: 0.8 })); k.ton({ f: 900, f2: 1700, zeit: 0.16, laut: 0.08, start: 0.4 }); k.ton({ f: 1200, f2: 2100, zeit: 0.14, laut: 0.07, start: 0.56 }); },
  licht(k) { if (k.darf('licht', 0.07)) k.ton({ f: rnd(1300, 1900), f2: 2600, zeit: 0.18, laut: 0.035, hall: 0.7 }); },
  truhe(k) { [0, 5, 9, 12, 17, 21].forEach((n, i) => k.ton({ f: hz(65 + n), zeit: 0.6, laut: 0.1, form: 'triangle', start: i * 0.07, hall: 0.9 })); },
  sog(k) { k.ton({ f: 300, f2: 1500, zeit: 0.5, laut: 0.14, hall: 0.5 }); },
  wirkt(k, e) { if (e.art === 'r') { k.ton({ f: 80, f2: 640, zeit: 0.45, laut: 0.24, form: 'sawtooth', filter: 1800, hall: 0.6 }); k.zisch({ f: 300, f2: 7000, zeit: 0.55, an: 0.3, laut: 0.25 }); KLAENGE.beben(k, { gross: true }); } else k.zisch({ f: 700, f2: 3000, zeit: 0.22, an: 0.05, laut: 0.18 }); },
  boss(k) { k.ton({ f: 62, f2: 38, zeit: 1.8, an: 0.15, laut: 0.55, form: 'sawtooth', filter: 420, hall: 0.8 }); k.zisch({ f: 240, f2: 90, zeit: 1.7, an: 0.2, laut: 0.4, q: 2, hall: 0.6 }); },
  wut(k) { KLAENGE.boss(k); },
  bossTot(k) { k.ton({ f: 180, f2: 24, zeit: 2, laut: 0.6, hall: 0.8 }); k.zisch({ f: 3000, f2: 60, zeit: 2, laut: 0.4, art: 'lowpass', hall: 0.7 }); [0, 7, 12, 16, 19, 24].forEach((n, i) => k.ton({ f: hz(62 + n), zeit: 1.6, laut: 0.09, form: 'triangle', start: 0.7 + i * 0.1, hall: 1 })); },
  ansage(k, e) { if (e.art === 'gefahr') { k.ton({ f: 233, zeit: 0.28, laut: 0.13, form: 'sawtooth', filter: 1300, hall: 0.5 }); k.ton({ f: 220, zeit: 0.5, laut: 0.13, form: 'sawtooth', filter: 1300, start: 0.22, hall: 0.5 }); } else [0, 7, 12].forEach((n, i) => k.ton({ f: hz(74 + n), zeit: 0.8, laut: 0.07, start: i * 0.1, hall: 1 })); },
  schnauben(k) { if (k.darf('schnauben', 0.15)) k.zisch({ f: 320, f2: 700, zeit: 0.3, laut: 0.14, q: 2 }); },
  spuckt(k) { if (k.darf('spuckt', 0.12)) k.ton({ f: 520, f2: 190, zeit: 0.14, laut: 0.07, form: 'square', filter: 1400 }); },
  ring(k) { if (k.darf('ring', 0.15)) k.ton({ f: 640, f2: 320, zeit: 0.4, laut: 0.09, hall: 0.7 }); },
  zuender(k) { if (k.darf('zuender', 0.12)) for (let i = 0; i < 4; i++) k.ton({ f: 1200 + i * 160, zeit: 0.05, laut: 0.05, form: 'square', filter: 4000, start: i * 0.12 }); },
  gefallen(k) { [12, 8, 5, 0].forEach((n, i) => k.ton({ f: hz(50 + n), zeit: 1.1, laut: 0.16, form: 'triangle', start: i * 0.24, hall: 1 })); },
  rausch(k) { [0, 7, 12].forEach((n, i) => k.ton({ f: hz(69 + n), zeit: 0.25, laut: 0.08, form: 'square', filter: 2600, start: i * 0.05, hall: 0.4 })); },
  ui_klick(k) { k.ton({ f: 620, f2: 880, zeit: 0.07, laut: 0.1, form: 'triangle' }); },
  ui_kauf(k) { KLAENGE.stufe(k); },
  ui_nein(k) { k.ton({ f: 200, f2: 150, zeit: 0.14, laut: 0.12, form: 'square', filter: 900 }); },
  ui_wahl(k) { [0, 7, 12].forEach((n, i) => k.ton({ f: hz(72 + n), zeit: 0.3, laut: 0.08, form: 'triangle', start: i * 0.04, hall: 0.6 })); },
};
export { KLAENGE };
