// Partikel, Bodenzeichen, Lichtlinien und Schadenszahlen: alles in wenigen Sammelaufrufen.

import { THREE, ton } from './modelle.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);

// ------------------------------------------------------------------ Atlas (4 x 2 Felder, selbst gezeichnet)
export const FORM = { glut: 0, funke: 1, rauch: 2, ring: 3, splitter: 4, stern: 5, blatt: 6, flamme: 7 };

function baueAtlas() {
  const N = 128, c = document.createElement('canvas'); c.width = N * 4; c.height = N * 2;
  const x = c.getContext('2d');
  const feld = (i, fn) => { x.save(); x.translate((i % 4) * N + N / 2, Math.floor(i / 4) * N + N / 2); x.beginPath(); x.rect(-N / 2, -N / 2, N, N); x.clip(); fn(); x.restore(); };
  const kreis = (r, stops) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(-N / 2, -N / 2, N, N); };
  feld(0, () => kreis(62, [[0, 1], [0.18, 0.75], [0.5, 0.2], [1, 0]]));
  feld(1, () => { x.scale(1, 0.2); kreis(60, [[0, 1], [0.35, 0.9], [0.7, 0.3], [1, 0]]); });
  feld(2, () => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 10 + (i % 3) * 9; x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); kreis(34, [[0, 0.32], [0.6, 0.16], [1, 0]]); x.restore(); } });
  feld(3, () => { x.lineWidth = 7; x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 10; x.beginPath(); x.arc(0, 0, 48, 0, TAU); x.stroke(); });
  feld(4, () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -50); x.lineTo(20, 4); x.lineTo(4, 48); x.lineTo(-18, 8); x.fill(); x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.moveTo(0, -50); x.lineTo(4, 48); x.lineTo(-18, 8); x.fill(); });
  feld(5, () => { kreis(30, [[0, 1], [0.4, 0.4], [1, 0]]); x.fillStyle = '#fff'; for (let k = 0; k < 2; k++) { x.rotate(k * Math.PI / 2); x.beginPath(); x.moveTo(-58, 0); x.quadraticCurveTo(0, 0, 0, -5); x.quadraticCurveTo(0, 0, 58, 0); x.quadraticCurveTo(0, 0, 0, 5); x.fill(); } });
  feld(6, () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -46); x.quadraticCurveTo(34, 0, 0, 46); x.quadraticCurveTo(-34, 0, 0, -46); x.fill(); });
  feld(7, () => { x.translate(0, 14); x.scale(0.72, 1); kreis(42, [[0, 1], [0.45, 0.75], [0.8, 0.2], [1, 0]]); x.translate(0, -34); kreis(26, [[0, 0.7], [0.6, 0.3], [1, 0]]); });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

const QUAD = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
const inst = (g, name, max, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
const hoch = (liste, n) => { for (const a of liste) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };

// ------------------------------------------------------------------ Partikel
/** Ein Topf je Mischart: leuchtend oder deckend (Rauch, Staub, Blätter). Leuchtendes deckt den hellen Boden halb ab und hat einen weißen Kern, sonst verblasst es darauf. */
export class Partikel {
  constructor(szene, max, leuchtend, atlas) {
    this.max = max; this.n = 0; this.menge = 1; this.d = new Float32Array(max * 18);
    const g = QUAD(); this.g = g;
    this.iOrt = inst(g, 'iOrt', max, 4); this.iTempo = inst(g, 'iTempo', max, 4); this.iFarbe = inst(g, 'iFarbe', max, 4);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uAtlas: { value: atlas } },
      vertexShader: /* glsl */`
        attribute vec4 iOrt; attribute vec4 iTempo; attribute vec4 iFarbe; varying vec4 vF; varying vec2 vUv; varying float vKern;
        void main() {
          vKern = smoothstep(1.6, .3, iOrt.w); // große Lichter bleiben farbig, sonst überstrahlen sie das Bild
          vec4 v = viewMatrix * vec4(iOrt.xyz, 1.); vec2 q = position.xy; float s = iOrt.w;
          float feld = floor(iTempo.w + .001), dreh = fract(iTempo.w) * 6.2831853;
          if (feld == 1.) { vec3 t = mat3(viewMatrix) * iTempo.xyz; float l = length(t.xy); vec2 r = l > .001 ? t.xy / l : vec2(1., 0.); v.xy += r * q.x * s * (1. + l * .09) + vec2(-r.y, r.x) * q.y * s; }
          else { float c = cos(dreh), n = sin(dreh); v.xy += mat2(c, n, -n, c) * q * s; }
          vUv = vec2(mod(feld, 4.) + q.x * .5 + .5, 1. - floor(feld / 4.) + q.y * .5 + .5) / vec2(4., 2.);
          vF = iFarbe; gl_Position = projectionMatrix * v; }`,
      fragmentShader: /* glsl */`uniform sampler2D uAtlas; varying vec4 vF; varying vec2 vUv; varying float vKern;
        void main() { vec4 t = texture2D(uAtlas, vUv); float a = t.a * vF.a; if (a < .004) discard; ${leuchtend ? 'vec3 f = mix(vF.rgb, vec3(1.15), smoothstep(.55, 1., t.a) * .75 * vKern); gl_FragColor = vec4(f * a, a * .72);' : 'gl_FragColor = vec4(vF.rgb * t.rgb * a, a);'} }`,
    });
    this.netz = new THREE.Mesh(g, m); this.netz.frustumCulled = false; this.netz.renderOrder = leuchtend ? 6 : 5; szene.add(this.netz);
  }

  /** menge (0 bis 1) lässt einen Teil der Teilchen weg; o.immer gilt trotzdem. o: x,y,z, vx,vy,vz, zeit, s0,s1 (Größe von/bis), farbe [r,g,b], a (Deckkraft), form, zug (Schwerkraft), brems, dreh, spin */
  neu(o) {
    if (this.menge < 1 && !o.immer && Math.random() > this.menge) return;
    // Voll: den ältesten Bereich überschreiben statt neue zu verwerfen
    const i = (this.n < this.max ? this.n++ : (Math.random() * this.max) | 0) * 18, d = this.d, f = o.farbe;
    d[i] = o.x; d[i + 1] = o.y; d[i + 2] = o.z; d[i + 3] = o.vx || 0; d[i + 4] = o.vy || 0; d[i + 5] = o.vz || 0; d[i + 6] = 0; d[i + 7] = o.zeit; d[i + 8] = o.s0; d[i + 9] = o.s1 ?? 0;
    d[i + 10] = f[0]; d[i + 11] = f[1]; d[i + 12] = f[2]; d[i + 13] = o.a ?? 1; d[i + 14] = o.form ?? 0; d[i + 15] = o.zug || 0; d[i + 16] = o.brems || 0; d[i + 17] = o.dreh ?? Math.random();
  }

  bewege(dt) {
    const d = this.d, A = this.iOrt.array, B = this.iTempo.array, C = this.iFarbe.array; let n = 0;
    for (let k = 0; k < this.n; k++) {
      const i = k * 18; d[i + 6] += dt; const t = d[i + 6] / d[i + 7];
      if (t >= 1) continue;
      const b = Math.exp(-d[i + 16] * dt); d[i + 3] *= b; d[i + 4] = d[i + 4] * b - d[i + 15] * dt; d[i + 5] *= b;
      d[i] += d[i + 3] * dt; d[i + 1] += d[i + 4] * dt; d[i + 2] += d[i + 5] * dt;
      if (d[i + 1] < 0.04 && d[i + 15] > 0) { d[i + 1] = 0.04; d[i + 4] *= -0.35; d[i + 3] *= 0.6; d[i + 5] *= 0.6; }
      const j = n * 18; if (j !== i) d.copyWithin(j, i, i + 18);
      const q = n * 4, aus = d[j + 14] === FORM.rauch ? Math.min(1, t * 5) * (1 - t) : 1 - t * t;
      A[q] = d[j]; A[q + 1] = d[j + 1]; A[q + 2] = d[j + 2]; A[q + 3] = d[j + 8] + (d[j + 9] - d[j + 8]) * t;
      B[q] = d[j + 3]; B[q + 1] = d[j + 4]; B[q + 2] = d[j + 5]; B[q + 3] = d[j + 14] + ((d[j + 17] + t * 0.25) % 1) * 0.999;
      C[q] = d[j + 10]; C[q + 1] = d[j + 11]; C[q + 2] = d[j + 12]; C[q + 3] = d[j + 13] * aus;
      n++;
    }
    this.n = n; this.g.instanceCount = n;
    if (n) hoch([this.iOrt, this.iTempo, this.iFarbe], n);
  }

  leer() { this.n = 0; }
}

// ------------------------------------------------------------------ Zeichen auf dem Boden
// Formen: 0 Warnkreis, 1 Warnlinie, 2 Warnkegel, 3 Druckwelle, 4 Brandfleck, 5 Hiebbogen, 6 Gift, 7 Feuer, 8 Sog, 9 Runenkreis, 10 Schatten, 11 Strahl, 12 Portal, 13 Pfeil (zeigt nach vorn)
export const ZEICHEN = { kreis: 0, linie: 1, kegel: 2, welle: 3, fleck: 4, hieb: 5, gift: 6, feuer: 7, sog: 8, rune: 9, schatten: 10, strahl: 11, portal: 12, pfeil: 13 };

export class Bodenzeichen {
  constructor(szene, max) {
    this.max = max; this.n = 0; const g = QUAD(); this.g = g;
    this.iOrt = inst(g, 'iOrt', max, 4); this.iMass = inst(g, 'iMass', max, 4); this.iFarbe = inst(g, 'iFarbe', max, 4); this.iArt = inst(g, 'iArt', max, 2);
    this.u = { uZeit: { value: 0 } };
    this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */`
        attribute vec4 iOrt; attribute vec4 iMass; attribute vec4 iFarbe; attribute vec2 iArt; varying vec2 p; varying vec4 vF; varying vec2 vArt; varying vec2 vMass;
        void main() { p = position.xy; vF = iFarbe; vArt = iArt; vMass = iMass.xy; float c = cos(iMass.z), s = sin(iMass.z); vec2 q = p * iMass.xy; if (iArt.x == 1. || iArt.x == 11.) q.x += iMass.x;
          gl_Position = projectionMatrix * viewMatrix * vec4(iOrt.x + c * q.x - s * q.y, iOrt.y, iOrt.z + s * q.x + c * q.y, 1.); }`,
      fragmentShader: /* glsl */`
        uniform float uZeit; varying vec2 p; varying vec4 vF; varying vec2 vArt; varying vec2 vMass;
        float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
        float ra(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
        float fbm(vec2 q) { return ra(q) * .55 + ra(q * 2.1) * .3 + ra(q * 4.3) * .15; }
        void main() {
          int art = int(vArt.x + .5); float k = vArt.y, d = length(p), w = atan(p.y, p.x); vec3 f = vF.rgb; float a = 0., licht = 0.;
          if (art == 0) { if (d > 1.) discard; float rand = smoothstep(1. - .1 / vMass.x * 1.6, 1., d); a = .3 + .3 * step(d, k); licht = rand * 1.3 + smoothstep(.05, 0., abs(d - k)) * .8; a = max(a, rand * .8); }
          else if (art == 1) { float y = abs(p.y), x = p.x * .5 + .5; a = .28 + .3 * step(x, k); licht = smoothstep(1. - .1 / vMass.y, 1., y) * 1.2 + step(x, k) * smoothstep(k - .06, k, x) * .7; a *= smoothstep(1., .92, x); licht *= smoothstep(1., .92, x); }
          else if (art == 2) { float hw = vF.a; if (d > 1. || abs(w) > hw) discard; a = .28 + .3 * step(d, k); licht = smoothstep(.97, 1., d) + smoothstep(hw - .03 / max(d, .05), hw, abs(w)); gl_FragColor = vec4(f * (a + licht), a); return; }
          else if (art == 3) { float r = k, b = .32 * (1. - k) + .03; float z = smoothstep(r - b, r, d) * smoothstep(r + .02, r, d); float kern = smoothstep(r - b * .3, r - b * .12, d) * smoothstep(r + .02, r - .01, d); licht = (z * .9 + kern * .7) * (1. - k * k); a = z * .75 * (1. - k * k); f = mix(f, vec3(1.), kern * .7); }
          else if (art == 4) { float z = fbm(p * 3.2 + vMass.z0) ; a = smoothstep(1., .45, d + z * .5) * .55 * k; f *= .12; licht = smoothstep(.62, .5, z) * smoothstep(.8, .1, d) * smoothstep(.55, 1., k) * 0.; }
          else if (art == 5) { float hw = vF.a, u = w / hw; if (d > 1. || abs(u) > 1.) discard; float kopf = k * 2.6 - 1.3; float zug = smoothstep(kopf - 1.7, kopf, u) * step(u, kopf);
            float streif = smoothstep(.35, .92, d) * smoothstep(1., .955, d); float schneide = smoothstep(.1, 0., abs(d - .9)); float borste = .55 + .75 * smoothstep(.3, .6, ra(vec2(d * 16., u * 2.5))), aus = 1. - k * k; licht = zug * (streif * .8 * borste + schneide * 1.5) * aus; a = zug * min(1., streif * .9 * borste + schneide) * aus * .8; f = mix(f, vec3(1.), schneide * .75); }
          else if (art == 6) { float z = fbm(p * 2.6 + vec2(uZeit * .35, -uZeit * .22)), r = d + (z - .5) * .5; if (r > 1.) discard; a = smoothstep(1., .72, r) * .24 * k; licht = (smoothstep(.07, 0., abs(r - .92)) * .34 + smoothstep(.56, .74, z) * .3) * k; }
          else if (art == 7) { float z = fbm(p * 3.4 + vec2(0., uZeit * 1.1)) * .6 + fbm(p * 6. - uZeit * .7) * .4, r = d + (z - .5) * .7; if (r > 1.) discard; a = smoothstep(1., .6, r) * .5 * k; licht = smoothstep(.4, .72, z) * smoothstep(1., .55, r) * 1.9 * k; f = mix(f, vec3(1., .82, .3), smoothstep(.55, .8, z)); }
          else if (art == 8) { if (d > 1.) discard; float z = sin(w * 5. + d * 13. + uZeit * 11.); licht = smoothstep(.35, 1., z) * smoothstep(1., .6, d) * .34 + smoothstep(.03, 0., abs(d - .97)) * .4; a = smoothstep(1., 0., d) * .22; }
          else if (art == 9) { if (d > 1.) discard; float z = smoothstep(.025, 0., abs(d - .96)) + smoothstep(.02, 0., abs(d - .8)) * .7; float s = step(.5, fract(w * 12. / 6.2831 + uZeit * .15)); z += s * smoothstep(.02, 0., abs(d - .88)) * 1.2; float bogen = step(fract(w / 6.2831 + .25), k); z += bogen * smoothstep(.06, .03, abs(d - .88)) * 1.4; licht = z; a = .12 * smoothstep(1., .2, d) + z * .2; }
          else if (art == 10) { a = smoothstep(1., .1, d) * .5 * k; f = vec3(0.); }
          else if (art == 11) { float y = abs(p.y), x = p.x * .5 + .5, v = 1. - k; licht = (smoothstep(.55 * v + .02, 0., y) * 1.5 + smoothstep(v, 0., y) * .3) * v * smoothstep(1., .8, x) * smoothstep(0., .04, x); a = licht * .2; f = mix(f, vec3(1.), smoothstep(.3 * v, 0., y) * .7); }
          else if (art == 12) { if (d > 1.) discard; float z = fbm(vec2(w * 1.6 + d * 5. - uZeit * 1.4, d * 4. + uZeit)); licht = smoothstep(.35, .8, z) * smoothstep(1., .4, d) * 1.5 + smoothstep(.07, 0., abs(d - .92)) * 1.6 + smoothstep(.4, 0., d) * 1.2; a = smoothstep(1., .85, d) * .8; licht *= k; a *= k; f = mix(f, vec3(1., .95, .8), smoothstep(.5, 0., d)); }
          else if (art == 13) { float y = abs(p.y), v = abs(p.x + y * .85 - .4), kern = smoothstep(.24, .18, v) * smoothstep(.86, .8, y); a = smoothstep(.4, .32, v) * smoothstep(1., .94, y) * .85; licht = kern * 1.15; f *= kern; }
          float o = art == 5 ? 1. : vF.a; gl_FragColor = vec4(f * (a * .55 + licht) * o, a * o); }`.replace('+ vMass.z0', ''),
    }));
    this.netz.frustumCulled = false; this.netz.renderOrder = 2; szene.add(this.netz);
  }

  start() { this.n = 0; }

  /** x, z: Ort; h: Höhe über Boden; b/l: halbe Maße; a: Deckkraft (Bogenformen: halber Winkel); k: Fortschritt 0..1 */
  dazu(art, x, h, z, b, l, dreh, farbe, a, k) {
    if (this.n >= this.max) return;
    const i = this.n++; this.iOrt.array.set([x, h, z, 0], i * 4); this.iMass.array.set([b, l, dreh, 0], i * 4); this.iFarbe.array.set([farbe[0], farbe[1], farbe[2], a], i * 4); this.iArt.array.set([art, k], i * 2);
  }

  ende(zeit) { this.u.uZeit.value = zeit; this.g.instanceCount = this.n; if (this.n) hoch([this.iOrt, this.iMass, this.iFarbe, this.iArt], this.n); }
}

// ------------------------------------------------------------------ Lichtlinien (Blitze, Spuren, Schnitte)
export class Linien {
  constructor(szene, max) {
    this.max = max; this.n = 0; this.liste = []; const g = QUAD(); this.g = g;
    this.iA = inst(g, 'iA', max, 4); this.iB = inst(g, 'iB', max, 4); this.iFarbe = inst(g, 'iFarbe', max, 4);
    this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: /* glsl */`attribute vec4 iA; attribute vec4 iB; attribute vec4 iFarbe; varying vec4 vF; varying vec2 p;
        void main() { p = position.xy; vF = iFarbe; vec4 a = viewMatrix * vec4(iA.xyz, 1.), b = viewMatrix * vec4(iB.xyz, 1.); vec2 r = normalize(b.xy - a.xy + 1e-5); float t = p.x * .5 + .5; vec4 v = mix(a, b, t); v.xy += vec2(-r.y, r.x) * p.y * mix(iA.w, iB.w, t) + r * p.x * .04; gl_Position = projectionMatrix * v; }`,
      fragmentShader: /* glsl */`varying vec4 vF; varying vec2 p; void main() { float y = abs(p.y); float k = smoothstep(1., 0., y); vec3 f = mix(vF.rgb, vec3(1.), smoothstep(.35, 0., y) * .8); float a = vF.a * k; gl_FragColor = vec4(f * (k * k * 1.2 + smoothstep(.3, 0., y) * 1.6) * a, a * .6); }`,
    }));
    this.netz.frustumCulled = false; this.netz.renderOrder = 7; szene.add(this.netz);
  }

  /** Strecke, die in `zeit` Sekunden verblasst. */
  strecke(a, b, breite, farbe, zeit, breite2 = breite) { if (this.liste.length < this.max) this.liste.push({ a, b, breite, breite2, farbe, zeit, t: 0 }); }

  blitz(x0, y0, z0, x1, y1, z1, farbe, breite = 0.13) {
    const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.max(3, Math.min(14, Math.round(len * 1.6)));
    let a = [x0, y0, z0];
    for (let i = 1; i <= n; i++) {
      const t = i / n, w = i < n ? Math.min(0.55, len * 0.11) : 0, b = [x0 + (x1 - x0) * t + rnd(-w, w), y0 + (y1 - y0) * t + rnd(-w, w), z0 + (z1 - z0) * t + rnd(-w, w)];
      this.strecke(a, b, breite, farbe, rnd(0.12, 0.2));
      if (i < n && Math.random() < 0.25) this.strecke(b, [b[0] + rnd(-0.8, 0.8), b[1] + rnd(-0.5, 0.5), b[2] + rnd(-0.8, 0.8)], breite * 0.5, farbe, 0.1, 0.01);
      a = b;
    }
  }

  bewege(dt) {
    this.n = 0;
    this.liste = this.liste.filter((l) => (l.t += dt) < l.zeit);
    for (const l of this.liste) { const k = 1 - l.t / l.zeit, i = this.n++ * 4; this.iA.array.set([...l.a, l.breite * k], i); this.iB.array.set([...l.b, l.breite2 * k], i); this.iFarbe.array.set([...l.farbe, k], i); }
    this.g.instanceCount = this.n; if (this.n) hoch([this.iA, this.iB, this.iFarbe], this.n);
  }
}

// ------------------------------------------------------------------ Lebensbalken über Figuren
export class Balken {
  constructor(szene, max) {
    this.max = max; this.n = 0; const g = QUAD(); this.g = g;
    this.iOrt = inst(g, 'iOrt', max, 4); this.iFarbe = inst(g, 'iFarbe', max, 4);
    this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      vertexShader: /* glsl */`attribute vec4 iOrt; attribute vec4 iFarbe; varying vec4 vF; varying vec2 p; varying float vB;
        void main() { p = position.xy; vF = iFarbe; vB = iOrt.w; vec4 v = viewMatrix * vec4(iOrt.xyz, 1.); v.xy += vec2(p.x * iOrt.w + p.y * .06, p.y * .13); gl_Position = projectionMatrix * v; }`,
      fragmentShader: /* glsl */`varying vec4 vF; varying vec2 p; varying float vB;
        void main() { vec2 r = vec2((1. - abs(p.x)) * vB, (1. - abs(p.y)) * .13); float innen = step(.035, min(r.x, r.y)), x = (p.x * vB / (vB - .035)) * .5 + .5;
          vec3 f = mix(vec3(.05, .03, .1), vF.rgb * (p.y > 0. ? 1.25 : .95), innen * step(x, vF.a)); gl_FragColor = vec4(f, .92); }`,
    }));
    this.netz.frustumCulled = false; this.netz.renderOrder = 8; szene.add(this.netz);
  }
  start() { this.n = 0; }
  dazu(x, y, z, breite, farbe, anteil) { if (this.n >= this.max) return; const i = this.n++ * 4; this.iOrt.array.set([x, y, z, breite], i); this.iFarbe.array.set([...farbe, Math.max(0, Math.min(1, anteil))], i); }
  ende() { this.g.instanceCount = this.n; if (this.n) hoch([this.iOrt, this.iFarbe], this.n); }
}

// ------------------------------------------------------------------ Schadenszahlen
const ZIFFERN = '0123456789+!KM';
export class Zahlen {
  constructor(szene, max) {
    this.max = max; this.liste = []; const g = QUAD(); this.g = g;
    this.iOrt = inst(g, 'iOrt', max, 4); this.iVers = inst(g, 'iVers', max, 4); this.iFarbe = inst(g, 'iFarbe', max, 4);
    const N = 64, c = document.createElement('canvas'); c.width = N * ZIFFERN.length; c.height = 80; const x = c.getContext('2d');
    x.font = 'italic 900 58px "Segoe UI Black", "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    [...ZIFFERN].forEach((z, i) => { x.lineWidth = 13; x.strokeStyle = '#000'; x.strokeText(z, i * N + N / 2, 42); x.fillStyle = '#fff'; x.fillText(z, i * N + N / 2, 42); });
    const t = new THREE.CanvasTexture(c); this.seite = { value: 1.6 };
    this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: { value: t }, uSeite: this.seite },
      vertexShader: /* glsl */`attribute vec4 iOrt; attribute vec4 iVers; attribute vec4 iFarbe; uniform float uSeite; varying vec2 vUv; varying vec4 vF;
        void main() { vF = iFarbe; vUv = vec2((iVers.z + position.x * .5 + .5) / ${ZIFFERN.length}., position.y * .5 + .5); vec4 c = projectionMatrix * viewMatrix * vec4(iOrt.xyz, 1.); c.xy += (vec2(iVers.x, iVers.y) + position.xy * vec2(.8, 1.) * iOrt.w) * vec2(1. / uSeite, 1.) * c.w; gl_Position = c; }`,
      fragmentShader: /* glsl */`uniform sampler2D uT; varying vec2 vUv; varying vec4 vF; void main() { vec4 t = texture2D(uT, vUv); if (t.a * vF.a < .02) discard; gl_FragColor = vec4(vF.rgb * t.rgb, t.a * vF.a); }`,
    }));
    this.netz.frustumCulled = false; this.netz.renderOrder = 9; szene.add(this.netz);
  }

  neu(x, y, z, text, farbe, gross) {
    if (this.liste.length > 110) this.liste.shift();
    this.liste.push({ x: x + rnd(-0.25, 0.25), y, z, text: String(text), farbe, gross, t: 0, zeit: gross > 1.2 ? 0.95 : 0.7, sx: rnd(-0.03, 0.03) });
  }

  bewege(dt) {
    let n = 0; this.liste = this.liste.filter((q) => (q.t += dt) < q.zeit);
    for (const q of this.liste) {
      const t = q.t / q.zeit, plopp = t < 0.16 ? 1.7 - (t / 0.16) * 0.7 : 1, s = 0.024 * q.gross * plopp, a = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1, w = s * 1.12;
      for (let i = 0; i < q.text.length && n < this.max; i++, n++) {
        const k = n * 4; this.iOrt.array.set([q.x, q.y, q.z, s], k); this.iVers.array.set([(i - (q.text.length - 1) / 2) * w + q.sx * t, 0.02 + t * 0.09, Math.max(0, ZIFFERN.indexOf(q.text[i])), 0], k); this.iFarbe.array.set([...q.farbe, a], k);
      }
    }
    this.g.instanceCount = n; if (n) hoch([this.iOrt, this.iVers, this.iFarbe], n);
  }
}

export { baueAtlas, rnd, ton };
