// Modelle laden und in großer Zahl zeichnen.
//
// Jede Figur bringt ihre Bewegungen als Knochenmatrizen mit (siehe blender/export.py). Sie liegen in einer
// Textur; der Vertex-Shader liest je Exemplar das passende Bild daraus. So bewegen sich Hunderte
// Gegner einzeln, und die Karte braucht je Art nur einen Zeichenaufruf.

import * as THREE from '../../vendor/three/three.module.min.js';

export async function ladeModell(name) {
  const res = await fetch(`assets/modelle/${name}.bin`);
  if (!res.ok) throw new Error(`Modell fehlt: ${name}`);
  return leseModell(await res.arrayBuffer());
}

export function leseModell(buf) {
  const n = new DataView(buf).getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let o = 4 + n; const V = kopf.verts;
  const nimm = (Typ, anzahl) => { const a = new Typ(buf, o, anzahl); o += Math.ceil(a.byteLength / 4) * 4; return a; };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(nimm(Float32Array, V * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nimm(Int8Array, V * 4), 4, true));
  g.setAttribute('farbe', new THREE.BufferAttribute(nimm(Uint8Array, V * 4), 4, true));
  g.setAttribute('knochen', new THREE.BufferAttribute(nimm(Uint8Array, V * 4), 4, false));
  g.setIndex(new THREE.BufferAttribute(nimm(Uint16Array, kopf.tris * 3), 1));
  const m = { ...kopf, geometrie: g, textur: null };
  if (kopf.frames) {
    const B = kopf.bones.length, t = new THREE.DataTexture(nimm(Float32Array, kopf.frames * B * 12), B * 3, kopf.frames, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true; m.textur = t;
    m.maske = kopf.bones.reduce((s, _, i) => s | (kopf.upper.includes(i) ? 1 << i : 0), 0);
  }
  return m;
}

// ------------------------------------------------------------------ Shaderbausteine
// iBild: (bild a, bild b, mischung, trefferblitz) · iOben: dasselbe für den Oberkörper, w = Gewicht · iTon: Farbton + Auflösung
const KNOCHEN = /* glsl */`
attribute vec4 farbe; attribute vec4 knochen;
attribute vec4 iBild; attribute vec4 iOben; attribute vec4 iTon;
varying vec4 vFarbe; varying vec4 vTon; varying float vBlitz; varying vec3 vOrt;
uniform highp sampler2D uKnochen; uniform int uMaske;
mat4 lies(int b, int f) {
  vec4 a = texelFetch(uKnochen, ivec2(b * 3, f), 0), c = texelFetch(uKnochen, ivec2(b * 3 + 1, f), 0), d = texelFetch(uKnochen, ivec2(b * 3 + 2, f), 0);
  return mat4(a.x, c.x, d.x, 0., a.y, c.y, d.y, 0., a.z, c.z, d.z, 0., a.w, c.w, d.w, 1.);
}
mat4 bild(int b, vec4 q) { return q.z < .01 ? lies(b, int(q.x)) : lies(b, int(q.x)) * (1. - q.z) + lies(b, int(q.y)) * q.z; }
mat4 knochenMatrix(int b) {
  mat4 m = bild(b, iBild);
  if (iOben.w > .01 && ((uMaske >> b) & 1) == 1) m = m * (1. - iOben.w) + bild(b, iOben) * iOben.w;
  return m;
}
mat4 gM;`;
const KNOCHEN_START = /* glsl */`
  vFarbe = vec4(farbe.rgb * farbe.rgb, farbe.a); vTon = iTon; vBlitz = iBild.w;
  gM = knochenMatrix(int(knochen.x));
  if (knochen.w > 1.) gM = gM * (knochen.z / 255.) + knochenMatrix(int(knochen.y)) * (knochen.w / 255.);`;
const STARR = /* glsl */`
attribute vec4 farbe; attribute vec4 iTon;
varying vec4 vFarbe; varying vec4 vTon; varying float vBlitz; varying vec3 vOrt;
uniform float uZeit; uniform float uWehen; uniform vec3 uHeld; uniform vec4 uFuss; mat4 gM;`;
const STARR_START = /* glsl */`
  vFarbe = vec4(farbe.rgb * farbe.rgb, farbe.a); vTon = vec4(mix(iTon.rgb, uFuss.rgb, uFuss.a * smoothstep(.5, .05, position.y)), iTon.a); vBlitz = 0.; gM = mat4(1.);`;

const FRAGMENT_KOPF = /* glsl */`
varying vec4 vFarbe; varying vec4 vTon; varying float vBlitz; varying vec3 vOrt;
uniform vec3 uHelden[4]; uniform vec3 uRand; uniform float uRandStaerke; uniform float uGlut; uniform float uDurchsicht;
float rausch3(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.55); }`;

/** Gemeinsame Zeitwerte aller Materialien. */
export const uniformen = { uZeit: { value: 0 }, uHeld: { value: new THREE.Vector3() }, uHelden: { value: Array.from({ length: 4 }, () => new THREE.Vector3(1e4, 0, 1e4)) } };

function patch(mat, { knochen, wehen = 0, durchsicht = 0, rand = '#9fc8ff', randStaerke = 0.5, glut = 1.5, fuss = null, modell }) {
  const u = {
    uFuss: { value: fuss ? new THREE.Vector4(...fuss, 1) : new THREE.Vector4(0, 0, 0, 0) }, // Farbe am unteren Ende (Gras geht in den Boden über)
    uKnochen: { value: modell.textur }, uMaske: { value: modell.maske || 0 }, uZeit: uniformen.uZeit, uHeld: uniformen.uHeld, uHelden: uniformen.uHelden, uWehen: { value: wehen },
    uRand: { value: new THREE.Color(rand) }, uRandStaerke: { value: randStaerke }, uGlut: { value: glut }, uDurchsicht: { value: durchsicht },
  };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = (knochen ? KNOCHEN : STARR) + '\n' + s.vertexShader
      .replace('void main() {', 'void main() {' + (knochen ? KNOCHEN_START : STARR_START))
      .replace('#include <beginnormal_vertex>', wehen > 0.5 ? 'vec3 objectNormal = vec3(0., 1., 0.);' : 'vec3 objectNormal = normalize(mat3(gM) * normal);') // Gras: Licht wie der Boden, sonst flackert es dunkel
      .replace('#include <begin_vertex>', `vec3 transformed = (gM * vec4(position, 1.)).xyz;
        ${wehen ? `{ vec3 w0 = instanceMatrix[3].xyz; float k = position.y * position.y * uWehen;
          transformed.xz += k * vec2(sin(uZeit * 1.7 + w0.x * .35 + w0.z * .2), cos(uZeit * 1.3 + w0.z * .4)) ;
          vec2 dh = w0.xz - uHeld.xz; float dd = length(dh); ${wehen > 0.5 ? 'transformed.xz += (dh / max(dd, .1)) * smoothstep(1.7, .3, dd) * position.y * 1.2; transformed.y *= 1. - .6 * smoothstep(1.5, .3, dd);' : ''} }` : ''}
        vOrt = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;`);
    s.fragmentShader = FRAGMENT_KOPF + '\n' + s.fragmentShader
      .replace('void main() {', `void main() {
        if (vTon.a > .001 && rausch3(vOrt * 26.) < vTon.a) discard;
        ${durchsicht ? `for (int i = 0; i < 4; i++) { vec3 h = uHelden[i], ab = cameraPosition - h; float t = dot(vOrt - h, ab) / dot(ab, ab); float d = length(vOrt - h - ab * t);
          float s = smoothstep(2.6, 1.2, d) * step(.035, t) * smoothstep(.9, 1.7, vOrt.y - h.y);
          if (s > 0. && fract(dot(floor(gl_FragCoord.xy), vec2(.7548777, .5698403))) < s * .82) discard; }` : ''}`);
    if (s.fragmentShader.includes('#include <color_fragment>')) {
      s.fragmentShader = s.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb = vFarbe.rgb * vTon.rgb;')
        .replace('#include <emissivemap_fragment>', `{
          float glueh = 1. - vFarbe.a; 
          // clamp statt max: gerundet kann das Skalarprodukt knapp über 1 liegen, und pow() einer negativen Zahl ist ungültig.
          // Ein einziger solcher Bildpunkt genügt, damit das Leuchten das ganze Bild verdirbt (Flackern).
          float kante = pow(clamp(1. - dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 2.6);
          totalEmissiveRadiance += vFarbe.rgb * vTon.rgb * glueh * uGlut + uRand * kante * uRandStaerke * (1. - glueh);
          totalEmissiveRadiance += vec3(1., .93, .8) * vBlitz * vBlitz * .5;
          if (vTon.a > .001) totalEmissiveRadiance += vec3(1.6, .8, .25) * smoothstep(.16, 0., rausch3(vOrt * 26.) - vTon.a); }`);
    }
  };
  mat.customProgramCacheKey = () => `${knochen}|${wehen > 0.5 ? 2 : wehen ? 1 : 0}|${durchsicht}|${mat.type}`;
  return mat;
}

/** Schwarzer oder farbiger Umriss: Rückseiten, entlang der Normalen aufgeblasen. */
function umriss(modell, farbe, breite) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uKnochen: { value: modell.textur }, uMaske: { value: modell.maske || 0 }, uFarbe: { value: new THREE.Color(farbe) }, uBreite: { value: breite } },
    vertexShader: KNOCHEN + /* glsl */`
      uniform float uBreite;
      void main() { ${KNOCHEN_START}
        vec3 p = (gM * vec4(position, 1.)).xyz, n = normalize(mat3(gM) * normal);
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); w.xyz += normalize(mat3(instanceMatrix) * n) * uBreite; vOrt = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`varying vec4 vTon; varying vec4 vFarbe; varying float vBlitz; varying vec3 vOrt; uniform vec3 uFarbe;
      float rausch3(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.55); }
      void main() { if (vTon.a > .001 && rausch3(vOrt * 26.) < vTon.a) discard; gl_FragColor = vec4(uFarbe, 1.); }`,
  });
}

// ------------------------------------------------------------------ Schwarm bewegter Figuren
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();

export class Figurenschar {
  constructor(szene, modell, max, { rand, randStaerke, umrissFarbe = '#0a0714', umrissBreite = 0.028, glut } = {}) {
    this.modell = modell; this.max = max; this.n = 0;
    const g = modell.geometrie.clone();
    for (const [k, teile] of [['iBild', 4], ['iOben', 4], ['iTon', 4]]) { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * teile), teile); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); this[k] = a; }
    const opt = { knochen: true, modell, rand, randStaerke, glut };
    this.netz = new THREE.InstancedMesh(g, patch(new THREE.MeshLambertMaterial(), opt), max);
    this.netz.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), opt);
    this.netz.castShadow = true; this.netz.receiveShadow = true;
    this.hof = new THREE.InstancedMesh(g, umriss(modell, umrissFarbe, umrissBreite), max);
    this.hof.instanceMatrix = this.netz.instanceMatrix;
    this.netz.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (const n of [this.netz, this.hof]) { n.frustumCulled = false; n.count = 0; szene.add(n); }
  }

  start() { this.n = 0; }

  /** Bildnummern für eine Bewegung zur Zeit t (Sekunden). */
  bilder(clip, t, ziel) {
    const c = this.modell.clips[clip] || this.modell.clips.move || Object.values(this.modell.clips)[0];
    let f = Math.max(0, t) * c.fps;
    if (c.loop) f %= c.frames; else f = Math.min(f, c.frames - 1.001);
    const a = Math.floor(f);
    ziel[0] = c.start + a; ziel[1] = c.start + (c.loop ? (a + 1) % c.frames : Math.min(a + 1, c.frames - 1)); ziel[2] = f - a;
    return ziel;
  }

  /** o: { x, y, z, dreh, s, clip, t, blitz, ton:[r,g,b], loesung, oben:{clip,t,w}, rx, rz, stauch, bild:[a,b,mix] } */
  dazu(o) {
    if (this.n >= this.max) return;
    const i = this.n++, s = o.s ?? 1, st = o.stauch ?? 0;
    M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.rx || 0, o.dreh, o.rz || 0, 'YXZ')), S.set(s * (1 + st), s * (1 - st), s * (1 + st)));
    M.toArray(this.netz.instanceMatrix.array, i * 16);
    const b = o.bild || this.bilder(o.clip, o.t, tmp);
    this.iBild.array.set([b[0], b[1], b[2], o.blitz || 0], i * 4);
    if (o.oben && o.oben.w > 0) { const q = this.bilder(o.oben.clip, o.oben.t, tmp2); this.iOben.array.set([q[0], q[1], q[2], o.oben.w], i * 4); } else this.iOben.array[i * 4 + 3] = 0;
    const t = o.ton || WEISS; this.iTon.array.set([t[0], t[1], t[2], o.loesung || 0], i * 4);
  }

  ende() {
    this.netz.count = this.hof.count = this.n;
    if (!this.n) return;
    for (const [a, k] of [[this.netz.instanceMatrix, 16], [this.iBild, 4], [this.iOben, 4], [this.iTon, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; }
  }

  weg(szene) { szene.remove(this.netz, this.hof); this.netz.geometry.dispose(); this.netz.material.dispose(); this.hof.material.dispose(); this.netz.dispose(); this.hof.dispose(); }
}
const tmp = [0, 0, 0], tmp2 = [0, 0, 0], WEISS = [1, 1, 1];

// ------------------------------------------------------------------ Starre Dinge (Welt, Beute, Geschosse)
export class Dinge {
  constructor(szene, modell, max, { schatten = true, wehen = 0, durchsicht = 0, glut = 1.5, rand, randStaerke = 0.28, fuss = null, fest = false } = {}) {
    this.max = max; this.n = 0;
    const g = modell.geometrie.clone();
    this.iTon = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); g.setAttribute('iTon', this.iTon);
    const opt = { knochen: false, modell, wehen, durchsicht, glut, rand, randStaerke, fuss };
    this.netz = new THREE.InstancedMesh(g, patch(new THREE.MeshLambertMaterial(), opt), max);
    if (schatten) this.netz.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { ...opt, durchsicht: 0 });
    this.netz.castShadow = schatten; this.netz.receiveShadow = true;
    if (!fest) { this.netz.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.iTon.setUsage(THREE.DynamicDrawUsage); }
    this.netz.frustumCulled = false; this.netz.count = 0; szene.add(this.netz);
  }

  start() { this.n = 0; }

  dazu(x, y, z, dreh, s, ton = WEISS, rx = 0, rz = 0, sy = s) {
    if (this.n >= this.max) return;
    const i = this.n++;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, dreh, rz, 'YXZ')), S.set(s, sy, s)).toArray(this.netz.instanceMatrix.array, i * 16);
    const a = this.iTon.array; a[i * 4] = ton[0]; a[i * 4 + 1] = ton[1]; a[i * 4 + 2] = ton[2]; a[i * 4 + 3] = 0;
  }

  ende() {
    this.netz.count = this.n;
    if (!this.n) return;
    for (const [a, k] of [[this.netz.instanceMatrix, 16], [this.iTon, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; }
  }

  // Materialien bleiben mit Absicht liegen: Mit dem letzten verschwände auch sein Shader, und die nächste Welt müsste ihn neu übersetzen.
  weg(szene) { szene.remove(this.netz); this.netz.geometry.dispose(); this.netz.dispose(); }
}

const farben = new Map();
/** '#rrggbb' -> lineares [r, g, b], gemerkt. */
export function ton(hex) {
  let c = farben.get(hex);
  if (!c) { const f = new THREE.Color(hex); farben.set(hex, (c = [f.r, f.g, f.b])); }
  return c;
}
export { THREE };
