// Boden, Fluss und Bewuchs einer Welt.
//
// Der Boden ist gemalt, nicht fotografiert: wenige ruhige Farbflächen mit ausgefransten Pinselrändern.
// Alles Auffällige gehört den Figuren, dem Gras und den Effekten.

import { THREE, Dinge, uniformen, ton } from './modelle.js';
import { RADIUS, FLUSS, FLUSS_BREITE, bodenHoehe, flussMitte, BRUECKE } from '../spiel/gelaende.js';

const AUSSEN = RADIUS + 22;
const zahl = (z) => z.toFixed(4);
/** Dieselbe Formel wie flussMitte() im Shader; uPhase sind die drei Phasen der Karte. */
const FLUSS_GLSL = `${zahl(FLUSS.mitte)} + ${FLUSS.wellen.map(([a, f], i) => `${zahl(a)} * sin(q.x * ${zahl(f)} + uPhase.${'xy'[i]})`).join(' + ')} + ${zahl(FLUSS.bogen[0])} * (sin(q.x * ${zahl(FLUSS.bogen[1])} + uPhase.z) - sin(uPhase.z))`;
const RAUSCHEN = /* glsl */`
  float h2(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
  float ra(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  float fbm(vec2 q) { return ra(q) * .5 + ra(q * 2.03) * .27 + ra(q * 4.1) * .15 + ra(q * 8.2) * .08; }`;

/** Karte für den Bodenshader: Wege und Plätze (rot), Grasfelder (grün), weiche Schatten unter Großem (blau). */
function flaechenKarte(T) {
  const N = 2048, s = N / (2 * AUSSEN), p = (v) => (v + AUSSEN) * s, blatt = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d'); };
  const x = blatt(); x.fillStyle = '#000'; x.fillRect(0, 0, N, N);
  const lage = (farbe, weich, male) => { const k = blatt(); k.fillStyle = k.strokeStyle = farbe; male(k); x.globalCompositeOperation = 'lighter'; x.filter = `blur(${weich}px)`; x.drawImage(k.canvas, 0, 0); }; // einmal je Blatt weichzeichnen, nicht je Halm: Das kostete über eine Sekunde
  const punkt = (k, a, b, r) => { k.beginPath(); k.arc(p(a), p(b), r * s, 0, 7); k.fill(); };
  lage('#f00', 5, (k) => {
    k.lineCap = k.lineJoin = 'round'; k.lineWidth = 2.9 * s;
    for (const w of T.wege) { k.beginPath(); w.forEach(([a, b], i) => { if (!i) k.moveTo(p(a), p(b)); else { const [c, r] = w[i - 1]; k.quadraticCurveTo(p((a + c) / 2 + (b - r) * 0.1), p((b + r) / 2 - (a - c) * 0.1), p(a), p(b)); } }); k.stroke(); }
    punkt(k, 0, 0, 5); for (const t of T.teile) if (t.platz > 2.5) punkt(k, t.x, t.y, t.platz + 0.6);
  });
  lage('#0f0', 3, (k) => { for (const h of T.halme) if (h.feld) punkt(k, h.x, h.y, 0.36); }); // genau dort, wo Halme stehen
  lage('#00f', 6, (k) => { for (const t of T.teile) if (GROSS.has(t.id)) punkt(k, t.x, t.y, t.s * 1.25); });
  const t = new THREE.CanvasTexture(x.canvas); t.flipY = false; t.colorSpace = THREE.NoColorSpace; return t;
}
const GROSS = new Set(['laubbaum', 'laubbaum2', 'findling', 'findling2', 'baum_tot', 'kristallbaum', 'basalt']);

const KACHELN = 16, KACHEL = (2 * AUSSEN) / KACHELN;
/** Boden in Kacheln: Three.js zeichnet nur, was im Bild liegt. Fein unterteilt sind nur Flussbett und Rand, ebene Kacheln brauchen zwei Dreiecke. */
function kacheln(T) {
  const l = [], hier = (x, z) => bodenHoehe(T, x, z), E = 0.3;
  for (let i = 0; i < KACHELN; i++) for (let k = 0; k < KACHELN; k++) {
    const mx = -AUSSEN + (i + 0.5) * KACHEL, mz = -AUSSEN + (k + 0.5) * KACHEL; if (Math.hypot(mx, mz) - KACHEL * 0.71 > AUSSEN) continue; // Ecken hinter dem Wald
    let eben = true; for (let a = -4; a <= 4 && eben; a++) for (let b = -4; b <= 4 && eben; b++) eben = hier(mx + (a / 8) * KACHEL, mz + (b / 8) * KACHEL) === 0;
    const n = eben ? 1 : 34, g = new THREE.PlaneGeometry(KACHEL, KACHEL, n, n); g.rotateX(-Math.PI / 2); g.translate(mx, 0, mz);
    if (!eben) { // Neigung aus der Höhenformel, sonst sähe man die Nähte zwischen den Kacheln
      const p = g.attributes.position, w = g.attributes.normal, v = new THREE.Vector3();
      for (let q = 0; q < p.count; q++) { const x = p.getX(q), z = p.getZ(q); p.setY(q, hier(x, z)); v.set(hier(x - E, z) - hier(x + E, z), 2 * E, hier(x, z - E) - hier(x, z + E)).normalize(); w.setXYZ(q, v.x, v.y, v.z); }
      g.computeBoundingSphere();
    }
    l.push(g);
  }
  return l;
}

function bodenNetz(T, welt) {
  const m = new THREE.MeshLambertMaterial(), farbe = (h) => ({ value: new THREE.Color(h) }), karte = flaechenKarte(T);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uKarte: { value: karte }, f0: farbe(welt.boden[0]), f1: farbe(welt.boden[1]), f2: farbe(welt.boden[2]), fMoos: farbe(welt.moos), fWiese: farbe(welt.wiese[0]), uPhase: { value: new THREE.Vector3(T.phase, T.phase2, T.phase3) }, uZeit: uniformen.uZeit, uSterne: { value: welt.fluss.sterne ? 1 : 0 }, uGlut: { value: welt.fluss.glut ? 1 : 0 }, uFluss: farbe(welt.fluss.farbe[1]) });
    s.vertexShader = 'varying vec3 vOrt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position;');
    s.fragmentShader = `varying vec3 vOrt; uniform sampler2D uKarte; uniform vec3 f0, f1, f2, fMoos, fWiese, uPhase; uniform float uGlut, uZeit, uSterne; uniform vec3 uFluss; ${RAUSCHEN}
      // Pinselstriche: in eine Richtung langgezogenes Rauschen franst die Ränder aus
      float strich(vec2 q) { return ra(vec2(q.x * .55 + q.y * .25, q.y * 3.4 - q.x * 1.1)) * .62 + ra(vec2(q.x * 1.3 + 9., q.y * 7.)) * .38; }
      float gemalt(float w, float schwelle) { float b = fwidth(w) + .006; return smoothstep(schwelle - b, schwelle + b, w); }\n` + s.fragmentShader
      .replace('#include <color_fragment>', /* glsl */`
        vec2 q = vOrt.xz; float gross = fbm(q * .055), fein = fbm(q * .5 + 7.), pinsel = strich(q) - .5;
        vec4 karte = texture2D(uKarte, (q + ${AUSSEN.toFixed(1)}) / ${(2 * AUSSEN).toFixed(1)}); float rauh = pinsel * .2 + (fein - .5) * .16;
        vec3 c = mix(f0, f1, gemalt(gross + rauh * .55, .52));
        c = mix(c, fMoos, gemalt(fbm(q * .09 + 40.) + rauh * .5, .64) * .85);
        float weg = gemalt(karte.r + rauh * 1.9, .62); c = mix(c, f2, weg);
        c = mix(c, f2 * 1.1, weg * gemalt(fbm(q * .16 + 3.) + rauh * .6, .56) * .75);
        float feld = gemalt(karte.g + rauh * .9, .42); c = mix(c, fWiese, feld);
        float mitte = ${FLUSS_GLSL}, df = abs(q.y - mitte) - ${(FLUSS_BREITE / 2).toFixed(2)};
        c = mix(c, f2, gemalt(-df + rauh * 3.4, -.95) * .95); c *= mix(1., .62, smoothstep(.3, -1.3, df)); // Ufersand, zum Wasser hin nass
        c *= (1. + pinsel * .09) * (1. - .34 * smoothstep(.1, .9, karte.b)); diffuseColor.rgb = c;`)
      .replace('#include <emissivemap_fragment>', /* glsl */`totalEmissiveRadiance += uFluss * uGlut * smoothstep(2., -.6, df) * .16;
        if (uGlut > .5) { // glühende Risse, die langsam atmen
          float ri = abs(fbm(q * .19 + 11.) - .5) + (fein - .5) * .03, wo = smoothstep(.54, .68, fbm(q * .06 + 31.));
          totalEmissiveRadiance += (vec3(1.9, .5, .07) * smoothstep(.011, .0, ri) + vec3(.55, .1, .02) * smoothstep(.045, .0, ri)) * wo * (1. - weg) * (1. - feld) * (.7 + .3 * sin(uZeit * 1.1 + q.x * .3)); }
        if (uSterne > .5) { vec2 g = q * 1.1, i = floor(g); float an = h2(i); totalEmissiveRadiance += vec3(.95, .8, 1.4) * step(.95, an) * smoothstep(.1, .0, length(fract(g) - .5 - (vec2(h2(i + 5.), h2(i + 9.)) - .5) * .6)) * (.4 + .6 * sin(uZeit * 1.6 + an * 90.)) * (1. - weg); }`);
  };
  const n = new THREE.Group(); n.userData.karte = karte; for (const g of kacheln(T)) { const k = new THREE.Mesh(g, m); k.receiveShadow = true; n.add(k); } return n;
}

function wasserNetz(T, welt) {
  // Band entlang des Flusses statt einer großen Fläche
  const L = 260, pos = [], uv = [], idx = [];
  for (let i = 0; i <= L; i++) { const x = -AUSSEN + (2 * AUSSEN * i) / L, m = flussMitte(T, x); for (const s of [-1, 1]) { pos.push(x, -0.1, m + s * (FLUSS_BREITE / 2 + 0.4)); uv.push(x, s); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const f = welt.fluss;
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uZeit: uniformen.uZeit, uHeld: uniformen.uHeld, a: { value: new THREE.Color(f.farbe[0]) }, b: { value: new THREE.Color(f.farbe[1]) }, uGlut: { value: f.glut ? 1 : 0 }, uSterne: { value: f.sterne ? 1 : 0 } },
    vertexShader: 'varying vec3 w; varying vec2 vUv; void main() { w = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`varying vec3 w; varying vec2 vUv; uniform float uZeit, uGlut, uSterne; uniform vec3 a, b, uHeld; ${RAUSCHEN}
      float kante(float w, float s) { float d = fwidth(w) + .004; return smoothstep(s - d, s + d, w); }
      void main() { vec2 q = w.xz; float t = uZeit * mix(.8, .32, uGlut), y = abs(vUv.y), r = fbm(vec2(q.x * .3 - t * .5, vUv.y * 1.8 + 5.)), z = fbm(vec2(q.x * .8 - t * 1.4, vUv.y * 3.4 + r * 1.6));
        // zwei ruhige Farben, darauf helle Kämme
        vec3 c = mix(a, mix(a, b, .28), kante(r + y * .14, .55)), weiss = mix(vec3(.97, 1., 1.), vec3(1.25, .8, .24), uGlut);
        c = mix(c, b, kante(z, .69) * .6);
        // Schaum: dicke Linie am Ufer und eine dünnere, die sich langsam davon löst
        float wabbel = (ra(vec2(q.x * .8 + t * .5, vUv.y * 2.)) - .5) * .07 + (ra(vec2(q.x * 2.6 - t, 3.)) - .5) * .03, puls = fract(uZeit * .16 + ra(vec2(q.x * .12, vUv.y)) * .6);
        float rand = kante(y + wabbel, .7), zweite = kante(y + wabbel * 1.6, .655 - puls * .22) * (1. - kante(y + wabbel * 1.6, .685 - puls * .22)) * (1. - puls); // das Ufer steigt bei .8 aus dem Wasser
        c = mix(c, weiss, max(rand, zweite * .8));
        c += b * smoothstep(.6, .85, z) * uGlut * .35;
        vec2 s = floor(q * 5. + vec2(-t * 2., 0.)); c += vec3(1.1, 1., 1.3) * step(.95, h2(s)) * smoothstep(.16, .0, length(fract(q * 5. + vec2(-t * 2., 0.)) - .5)) * 2. * (.5 + .5 * sin(uZeit * 4. + h2(s + 3.) * 30.)) * uSterne;
        float d = length(q - uHeld.xz); c = mix(c, weiss, smoothstep(.3, .42, abs(fract(d * .8 - uZeit * 1.3) - .5)) * smoothstep(2.4, .5, d) * .8 * step(uHeld.y, -.2));
        gl_FragColor = vec4(c, mix(.93, .98, uGlut) * smoothstep(1., .975, y)); }`,
  }));
}

// ------------------------------------------------------------------ Aufbau
const LAUB = { laubbaum: 0.0045, laubbaum2: 0.004, strauch: 0.03 }, WEISS = [1, 1, 1];
const GLUEHT = new Set(['laterne', 'huette', 'lavaschlot', 'schmiede', 'altar', 'tempel', 'monolith', 'kristallgruppe', 'leuchtpilz']);

/** Fester Zufallswert eines Ortes, 0..1: dieselbe Pflanze sieht jedes Mal gleich aus. */
const zufall = (x, y) => (((x * 12.9 + y * 78.2) % 1) + 1) % 1;

const FELD = 9, FELDER = Math.ceil((2 * AUSSEN) / FELD);
/** Feststehendes in großer Zahl, nach Feldern sortiert: An die Grafikkarte geht nur, was um die Kamera herum steht. */
class Flur extends Dinge {
  /** Nach dem Einfüllen: sortieren. Danach steht nichts mehr im Bild, bis zeige() ein Fenster öffnet. */
  ordne() {
    const m = this.netz.instanceMatrix.array, f = this.iTon.array, n = this.n, wo = new Uint16Array(n), ab = (this.ab = new Uint32Array(FELDER * FELDER + 1));
    for (let i = 0; i < n; i++) { wo[i] = feld(m[i * 16 + 14]) * FELDER + feld(m[i * 16 + 12]); ab[wo[i] + 1]++; }
    for (let i = 0; i < FELDER * FELDER; i++) ab[i + 1] += ab[i];
    const frei = ab.slice(), M = (this.alleM = new Float32Array(n * 16)), F = (this.alleF = new Float32Array(n * 4));
    for (let i = 0; i < n; i++) { const z = frei[wo[i]]++; M.set(m.subarray(i * 16, i * 16 + 16), z * 16); F.set(f.subarray(i * 4, i * 4 + 4), z * 4); }
  }
  /** Zeigt die Felder von (x0, z0) bis (x1, z1), beide eingeschlossen. */
  zeige(x0, z0, x1, z1) {
    this.n = 0;
    for (let z = z0; z <= z1; z++) {
      const a = this.ab[z * FELDER + x0], b = this.ab[z * FELDER + x1 + 1]; if (a === b) continue;
      this.netz.instanceMatrix.array.set(this.alleM.subarray(a * 16, b * 16), this.n * 16); this.iTon.array.set(this.alleF.subarray(a * 4, b * 4), this.n * 4); this.n += b - a;
    }
    this.ende();
  }
}
const feld = (w) => Math.max(0, Math.min(FELDER - 1, Math.floor((w + AUSSEN) / FELD)));

export function baueWelt(szene, T, modelle) {
  const welt = T.welt, gruppe = new THREE.Group(), dinge = [], boden = bodenNetz(T, welt); szene.add(gruppe);
  gruppe.add(boden, wasserNetz(T, welt));
  const je = new Map();
  for (const t of T.teile) { if (!je.has(t.id)) je.set(t.id, []); je.get(t.id).push(t); }
  for (const [id, l] of je) {
    const d = new Flur(gruppe, modelle[id], l.length, { wehen: LAUB[id] || 0, randStaerke: LAUB[id] ? 0 : 0.2, durchsicht: 1, glut: GLUEHT.has(id) ? 2.1 : 1.4, rand: welt.umgebung });
    const farben = welt.farben[id]?.map(ton);
    for (const t of l) { const z = zufall(t.x, t.y), f = (0.92 + zufall(t.y, t.x) * 0.16) * (t.rand ? 0.72 : 1), c = farben ? farben[(z * farben.length) | 0] : WEISS; d.dazu(t.x, t.rand ? bodenHoehe(T, t.x, t.y) - 0.1 : 0, t.y, t.a, t.s, c.map((k) => k * f)); }
    d.ordne(); dinge.push(d);
  }
  const br = new Dinge(gruppe, modelle.bruecke, T.bruecken.length, { fest: true });
  for (const b of T.bruecken) br.dazu(b.x, 0.1, b.y, 0, BRUECKE.breite / 3.4);
  br.ende();
  const [fuss, g0, g1] = welt.wiese.map(ton), kraut = welt.farben.stachelkraut.map(ton);
  for (const id of new Set(T.halme.map((h) => h.id))) {
    const l = T.halme.filter((h) => h.id === id), gras = id === 'halmbund', d = new Flur(gruppe, modelle[id], l.length, { schatten: false, wehen: 0.55, randStaerke: 0, fuss: gras ? fuss : null });
    // Farbe in breiten Schwaden statt je Halm: aus der Ferne eine Fläche mit weichen Wellen
    for (const h of l) { const k = 0.5 + 0.5 * Math.sin(h.x * 0.42 + Math.sin(h.y * 0.31) * 2 + h.y * 0.24), m = gras ? g0.map((v, i) => (v + (g1[i] - v) * k) * (0.92 + h.f * 0.16)) : id === 'blume' ? WEISS : kraut[(h.f * kraut.length) | 0]; d.dazu(h.x, bodenHoehe(T, h.x, h.y), h.y, h.a, h.s, m, 0, 0, gras ? h.s * (1.05 + k * 0.35) : h.s); }
    d.ordne(); dinge.push(d);
  }
  let fenster = '';
  return { gruppe,
    /** Ausschnitt der Karte, der zu sehen sein soll (Meter). Kopiert nur, wenn die Kamera in ein neues Feld kommt. */
    zeige(x0, z0, x1, z1) { const f = [feld(x0), feld(z0), feld(x1), feld(z1)], neu = f.join(); if (neu === fenster) return; fenster = neu; for (const d of dinge) d.zeige(...f); },
    weg() { for (const d of [...dinge, br]) d.weg(gruppe); boden.userData.karte.dispose(); gruppe.traverse((o) => { o.geometry?.dispose(); }); szene.remove(gruppe); } };
}
