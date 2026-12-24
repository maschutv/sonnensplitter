// Eine direkte Verbindung zwischen Gastgeber und einem Gast (WebRTC, verschlüsselt, ohne eigenen Server).
//
// Zwei Kanäle: `fest` kommt vollständig und in Reihenfolge an (Absprachen, Karten, Beute), `flink` darf Verluste haben
// (Spielstand und Eingaben, die gleich wieder überholt sind). Größe und Menge eingehender Nachrichten sind begrenzt.

import { ausSdp, entpacke, kandidat, packe, zuSdp } from './code.js';

/** Diese beiden Server verraten dem Rechner nur, unter welcher Adresse er im Internet zu sehen ist. */
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const SAMMELN_MS = 5000, AUFFRISCHEN_MS = 8000, PULS_MS = 2000, STILLE_MS = 12000;
const STAU = 96 * 1024; // so viel darf in `flink` warten; danach werden Bilder ausgelassen
export const GRENZEN = {
  vomGast: { text: 4096, bytes: 128, jeSekunde: 200, vorrat: 400 },
  vomGastgeber: { text: 32768, bytes: 16384, jeSekunde: 1500, vorrat: 4000 },
};

/** Lässt im Schnitt n Nachrichten je Sekunde durch, kurze Schübe bis `vorrat`. */
export class Zaehler {
  constructor(jeSekunde, vorrat, jetzt = performance.now()) { Object.assign(this, { jeSekunde, vorrat, rest: vorrat, zuletzt: jetzt }); }
  darf(jetzt = performance.now()) {
    this.rest = Math.min(this.vorrat, this.rest + ((jetzt - this.zuletzt) / 1000) * this.jeSekunde); this.zuletzt = jetzt;
    return this.rest >= 1 && (this.rest--, true);
  }
}

export class Leitung {
  /** bei: { offen(), json(objekt), fest(bytes), flink(bytes), weg(grund) } */
  constructor(rolle, bei) {
    this.rolle = rolle; this.bei = bei; this.offen = false; this.zu = false; this.latenz = 0; this.uhren = []; this.gehoert = performance.now();
    this.grenze = rolle === 'gastgeber' ? GRENZEN.vomGast : GRENZEN.vomGastgeber; this.zaehler = new Zaehler(this.grenze.jeSekunde, this.grenze.vorrat);
    const pc = (this.pc = new RTCPeerConnection({ iceServers: STUN, bundlePolicy: 'max-bundle' }));
    // Beide Seiten kennen die Kanäle schon; weitere, die die Gegenseite öffnen will, werden geschlossen.
    this.fest = pc.createDataChannel('fest', { negotiated: true, id: 0 });
    this.flink = pc.createDataChannel('flink', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    pc.ondatachannel = (e) => e.channel.close();
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && this.offen) this.ende('verloren'); };
    for (const k of [this.fest, this.flink]) {
      k.binaryType = 'arraybuffer'; k.onopen = () => this.pruefeOffen(); k.onclose = () => { if (this.offen) this.ende('verloren'); };
      k.onmessage = (e) => this.empfange(k, e.data);
    }
  }

  pruefeOffen() {
    if (this.offen || this.zu || this.fest.readyState !== 'open' || this.flink.readyState !== 'open') return;
    this.offen = true; this.gehoert = performance.now(); clearInterval(this.uhrAuffrischen);
    this.uhren.push(setInterval(() => this.puls(), PULS_MS)); this.puls(); this.bei.offen();
  }

  // ---------------------------------------------------------------- Verbinden
  /** Gastgeber, Schritt 1: Einladungscode. */
  async einladen(id) {
    this.id = id; await this.pc.setLocalDescription(await this.pc.createOffer());
    return this.eigenerCode('einladung');
  }
  /** Gast: liest die Einladung und liefert den Antwortcode. Sucht danach weiter, bis der Gastgeber ihn eingegeben hat. */
  async beitreten(text) {
    const d = entpacke(text, 'einladung'); this.id = d.id;
    await this.pc.setRemoteDescription({ type: 'offer', sdp: zuSdp(d) }); await this.pc.setLocalDescription(await this.pc.createAnswer());
    let runde = 0; // Ohne Auffrischen gäbe der Gast nach etwa 20 Sekunden auf, bevor der Gastgeber den Code eingefügt hat
    this.uhren.push((this.uhrAuffrischen = setInterval(() => { runde = (runde % 200) + 1; d.wege.forEach((w, i) => this.pc.addIceCandidate({ candidate: kandidat(w, i, runde), sdpMid: '0' }).catch(() => {})); }, AUFFRISCHEN_MS)));
    return this.eigenerCode('antwort');
  }
  /** Gastgeber, Schritt 2: Antwortcode des Gastes. */
  async annehmen(text) {
    const d = entpacke(text, 'antwort');
    if (d.id !== this.id) throw new Error('Dieser Antwortcode gehört zu einer anderen Einladung.');
    await this.pc.setRemoteDescription({ type: 'answer', sdp: zuSdp(d) });
  }
  async eigenerCode(art) {
    const pc = this.pc;
    if (pc.iceGatheringState !== 'complete') await new Promise((r) => { const uhr = setTimeout(r, SAMMELN_MS); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(uhr); r(); } }); });
    const d = ausSdp(pc.localDescription.sdp, art, this.id);
    if (!d.wege.length) throw new Error('Keine Netzwerkverbindung gefunden.');
    return packe(d);
  }

  // ---------------------------------------------------------------- Senden und Empfangen
  sende(objekt) { if (this.offen) this.fest.send(JSON.stringify(objekt)); }
  sendeFest(bytes) { if (this.offen) this.fest.send(bytes); }
  sendeFlink(bytes) { if (this.offen && this.flink.bufferedAmount < STAU) this.flink.send(bytes); }

  empfange(kanal, daten) {
    if (this.zu) return;
    const text = typeof daten === 'string', g = this.grenze;
    if (!this.zaehler.darf() || (text ? daten.length > g.text || kanal !== this.fest : daten.byteLength > g.bytes)) return this.ende('regel');
    this.gehoert = performance.now();
    if (!text) return kanal === this.fest ? this.bei.fest(new Uint8Array(daten)) : this.bei.flink(new Uint8Array(daten));
    let o; try { o = JSON.parse(daten); } catch { return this.ende('regel'); }
    if (!o || typeof o !== 'object') return this.ende('regel');
    if (o.t === 'puls') { if (Number.isFinite(o.z)) this.sende({ t: 'echo', z: o.z }); return; }
    if (o.t === 'echo') { const ms = this.gehoert - o.z; if (ms >= 0 && ms < 10000) this.latenz = this.latenz ? this.latenz * 0.7 + ms * 0.3 : ms; return; }
    this.bei.json(o);
  }
  puls() {
    if (performance.now() - this.gehoert > STILLE_MS) return this.ende('verloren');
    this.sende({ t: 'puls', z: performance.now() });
  }

  /** Schließt die Verbindung; grund: 'verloren' | 'regel' | 'selbst'. */
  ende(grund = 'selbst') {
    if (this.zu) return;
    this.zu = true; this.offen = false; this.uhren.forEach(clearInterval); this.pc.close();
    if (grund !== 'selbst') this.bei.weg(grund);
  }
}
