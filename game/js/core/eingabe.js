// Tastatur, Maus und Gamepads. Jedes Eingabegerät hat eine Kennung:
//   'alles'   allein spielen: Tastatur, Maus und irgendein Gamepad zugleich
//   'maus'    WASD und Maus          'pfeile'  Pfeiltasten daneben auf derselben Tastatur
//   'pad0'…   ein bestimmtes Gamepad
// lies() liefert Bewegung und Zielpunkt eines Geräts; Tastendrücke gehen als aktion(name, geraet, knopf) hinaus.

const WASD = { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const PFEILE = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const TASTEN = { Space: 'rolle', ShiftLeft: 'rolle', ShiftRight: 'rolle', KeyQ: 'q', KeyE: 'q', KeyR: 'r', Escape: 'pause', KeyP: 'pause', Digit1: 'wahl1', Digit2: 'wahl2', Digit3: 'wahl3', Numpad1: 'wahl1', Numpad2: 'wahl2', Numpad3: 'wahl3', Enter: 'ok', NumpadEnter: 'ok', KeyF: 'merke', KeyX: 'verbanne', KeyM: 'karte', Tab: 'karte' };
// Nur wenn zwei an einer Tastatur sitzen: rechte Seite für die Pfeiltasten
const TASTEN_PFEILE = { ShiftRight: 'rolle', Numpad0: 'rolle', Period: 'q', Numpad1: 'q', Slash: 'r', Numpad2: 'r', Enter: 'ok', NumpadEnter: 'ok' };
const PAD = { 0: 'rolle', 1: 'rolle', 2: 'q', 3: 'r', 4: 'merke', 5: 'rolle', 7: 'q', 8: 'karte', 9: 'pause' };
const STEUERKREUZ = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] };
const TOT = 0.22; // Totzone der Sticks

export const geraetName = (id) => (id === 'maus' ? 'WASD + Maus' : id === 'pfeile' ? 'Pfeiltasten' : id === 'alles' ? 'Alle Eingaben' : `Gamepad ${Number(id.slice(3)) + 1}`);

const pads = () => [...(navigator.getGamepads?.() ?? [])].filter(Boolean);
/** Alle Geräte, mit denen gerade jemand mitspielen könnte. */
export const geraete = () => ['maus', ...pads().map((p) => `pad${p.index}`), 'pfeile'];

export class Eingabe {
  /** aktion(name, geraet, knopf) liefert true, wenn der Browser die Taste nicht mehr auswerten soll; richtung(dx, dy, geraet) für Menüs */
  constructor(aktion, richtung) {
    this.unten = new Set(); this.maus = { x: innerWidth / 2, y: innerHeight / 2, links: false }; this.padAlt = {}; this.zuletztPad = null; this.aktion = aktion; this.richtung = richtung;
    this.getrennt = false; // true: Pfeiltasten gehören einem eigenen Spieler
    addEventListener('keydown', (e) => this.taste(e));
    addEventListener('keyup', (e) => this.unten.delete(e.code));
    addEventListener('blur', () => { this.unten.clear(); this.maus.links = false; aktion('verlassen'); });
    addEventListener('gamepaddisconnected', () => aktion('verlassen'));
    addEventListener('mousemove', (e) => { this.maus.x = e.clientX; this.maus.y = e.clientY; this.zuletztPad = null; });
    addEventListener('mousedown', (e) => { if (e.target.id !== 'spiel') return; if (e.button === 0) this.maus.links = true; if (e.button === 2) aktion('rolle', 'maus'); });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.maus.links = false; });
    addEventListener('contextmenu', (e) => e.preventDefault());
  }

  taste(e) {
    if (e.target.tagName === 'TEXTAREA' || e.target.type === 'text') { if (e.code === 'Escape' && !e.repeat) e.target.blur(); return; } // wer schreibt, spielt nicht
    const imFeld = ['INPUT', 'SELECT'].includes(e.target.tagName), pfeil = PFEILE[e.code], weg = pfeil || WASD[e.code];
    if (weg) { this.unten.add(e.code); if (pfeil && !imFeld) e.preventDefault(); if (!e.repeat && !imFeld) this.richtung(...weg, pfeil && this.getrennt ? 'pfeile' : 'maus'); }
    if (e.repeat) return;
    const rechts = this.getrennt && TASTEN_PFEILE[e.code], a = rechts || TASTEN[e.code]; if (!a) return;
    if (e.code === 'Space' && !e.target.closest?.('button')) e.preventDefault();
    if (this.aktion(a, rechts ? 'pfeile' : 'maus') === true) e.preventDefault(); // Tab wechselt in Menüs weiter den Knopf
  }

  /** Einmal je Bild: Knöpfe der Gamepads abfragen (der Browser meldet sie nicht von selbst). */
  schritt() {
    for (const pad of pads()) {
      const id = `pad${pad.index}`, alt = (this.padAlt[id] ||= { knopf: {}, weg: false });
      pad.buttons.forEach((k, i) => {
        if (k.pressed && !alt.knopf[i]) { this.zuletztPad = pad.index; if (STEUERKREUZ[i]) this.richtung(...STEUERKREUZ[i], id); else if (PAD[i]) this.aktion(PAD[i], id, i); }
        alt.knopf[i] = k.pressed;
      });
      const [x = 0, y = 0] = pad.axes, weit = Math.hypot(x, y);
      if (weit > TOT) this.zuletztPad = pad.index;
      if (weit > 0.6 && !alt.weg) { alt.weg = true; this.richtung(...(Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]), id); } else if (weit < 0.35) alt.weg = false;
    }
  }

  /** Bewegung (Länge höchstens 1) und Zielpunkt auf dem Boden für die Figur p. */
  lies(geraet, buehne, G, p) {
    if (geraet.startsWith('pad')) return this.vomPad(pads().find((q) => `pad${q.index}` === geraet), G, p);
    if (geraet === 'pfeile') return { ...this.vonTasten(PFEILE), ...vonSelbst(G, p) };
    const alles = geraet === 'alles', weg = this.vonTasten(alles ? { ...WASD, ...PFEILE } : WASD);
    if (alles && this.zuletztPad !== null) { const q = this.vomPad(pads().find((k) => k.index === this.zuletztPad), G, p); return weg.x || weg.y ? { ...q, ...weg } : q; }
    const b = buehne.aufBoden(this.maus.x, this.maus.y, ort);
    return { ...weg, zielt: this.maus.links, zielX: b ? b.x : undefined, zielY: b ? b.z : undefined };
  }

  vonTasten(belegung) {
    let x = 0, y = 0;
    for (const c of this.unten) if (belegung[c]) { x += belegung[c][0]; y += belegung[c][1]; }
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
  }

  vomPad(pad, G, p) {
    let [x = 0, y = 0, bx = 0, by = 0] = pad?.axes ?? []; const l = Math.hypot(x, y);
    if (l < TOT) x = y = 0; else if (l > 1) { x /= l; y /= l; }
    if (Math.hypot(bx, by) > 0.35) return { x, y, zielt: true, zielX: p.x + bx * 8, zielY: p.y + by * 8 };
    return { x, y, ...vonSelbst(G, p) };
  }
}

/** Ohne Maus zielt der Held von selbst: auf den nächsten Gegner, sonst nach vorn. */
function vonSelbst(G, p) {
  const n = G.gitter.nearest(p.x, p.y, 11);
  return { zielt: false, zielX: n ? n.x : p.x + Math.cos(p.face) * 7, zielY: n ? n.y : p.y + Math.sin(p.face) * 7 };
}
const ort = { x: 0, y: 0, z: 0, copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }, addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; } };
