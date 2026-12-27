// Bühne: Renderer, Licht, Kamera und Nachbearbeitung (Leuchten, Farbstimmung).

import { THREE } from './modelle.js';
import { EffectComposer } from '../../vendor/three/EffectComposer.js';
import { RenderPass } from '../../vendor/three/RenderPass.js';
import { ShaderPass } from '../../vendor/three/ShaderPass.js';
import { UnrealBloomPass } from '../../vendor/three/UnrealBloomPass.js';
import { damp, clamp } from '../core/util.js';

/** Gewöhnlicher Kameraabstand. Weit und steil: Man sieht den Schwarm kommen. Das Auftauchen der Gegner (spiel/schwarm.js) richtet sich danach. */
export const ABSTAND = 26;
const HOCH = 0.885, ZURUECK = 0.466; // Blickwinkel rund 62 Grad

const ABSCHLUSS = {
  uniforms: { tDiffuse: { value: null }, uZeit: { value: 0 }, uSchaden: { value: 0 }, uBlitz: { value: 0 }, uTon: { value: new THREE.Color('#ffffff') }, uStoss: { value: 0 }, uDunkel: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uZeit, uSchaden, uBlitz, uStoss, uDunkel; uniform vec3 uTon; varying vec2 vUv;
    vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main() {
      vec2 m = vUv - .5; float d = dot(m, m); vec2 v = m * (uStoss * .008 + uSchaden * .006) * d * 4.;
      vec3 c = vec3(texture2D(tDiffuse, vUv - v).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + v).b);
      c = film(c * 1.12); float hell = dot(c, vec3(.3, .59, .11));
      c = mix(vec3(hell), c, 1.2); c *= mix(uTon, vec3(1.), smoothstep(.1, .7, hell));
      c *= 1. - smoothstep(.2, .7, d) * .34; c = mix(c, c * vec3(1.35, .28, .3), uSchaden * smoothstep(.06, .4, d));
      c = mix(c, vec3(1.), uBlitz); c *= 1. - uDunkel;
      c = pow(c, vec3(1. / 2.2)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
      gl_FragColor = vec4(c, 1.); }`,
};

/** Leuchten, das ungültige Bildpunkte auslässt. Sonst breitet sich ein einzelner über den Weichzeichner auf das ganze Bild aus.
 *  Geprüft werden die Bits: isnan() streicht der Direct3D-Übersetzer als angeblich überflüssig. */
function leuchten(w, h) {
  const p = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.3, 0.45, 1.05), m = p.materialHighPassFilter, stelle = 'float v = luminance( texel.xyz );';
  if (!m.fragmentShader.includes(stelle)) throw new Error('Leuchten: Shader von Three.js hat sich geändert');
  m.fragmentShader = m.fragmentShader.replace(stelle, `if (any(equal(floatBitsToUint(texel) & 0x7f800000u, uvec4(0x7f800000u)))) texel = vec4(0.); ${stelle}`);
  return p;
}

export class Buehne {
  constructor(leinwand) {
    this.r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.info.autoReset = false;
    this.szene = new THREE.Scene(); this.szene.fog = new THREE.Fog('#5b7f8c', 38, 92); this.szene.background = new THREE.Color('#0c1a26');
    this.kamera = new THREE.PerspectiveCamera(36, 1.6, 1, 140);
    this.himmel = new THREE.HemisphereLight('#9fc8e8', '#26304a', 1.5); this.szene.add(this.himmel);
    this.sonne = new THREE.DirectionalLight('#bcd8ff', 2); this.sonne.castShadow = true;
    const s = this.sonne.shadow; s.mapSize.set(2048, 2048); s.camera.left = s.camera.bottom = -27; s.camera.right = s.camera.top = 27; s.camera.near = 5; s.camera.far = 80; s.bias = -0.0006; s.normalBias = 0.03; s.radius = 2.5;
    this.szene.add(this.sonne, this.sonne.target);
    this.heldLicht = new THREE.PointLight('#ffcf8a', 30, 13, 1.7); this.szene.add(this.heldLicht);
    // Kurze Lichtblitze für Explosionen: fester Vorrat, damit sich die Shader nie neu übersetzen
    this.blitze = Array.from({ length: 4 }, () => { const l = new THREE.PointLight('#ffffff', 0, 12, 1.8); l.userData = { t: 1, zeit: 1, kraft: 0 }; this.szene.add(l); return l; });
    this.ziel = new THREE.Vector3(); this.abstand = ABSTAND; this.wackel = 0; this.schaden = 0; this.weiss = 0; this.stoss = 0; this.dunkel = 0; this.zeit = 0;
    this.qualitaet = 'hoch'; this.nah = 0; this.groesse(innerWidth, innerHeight);
  }

  groesse(w, h) {
    if (w < 1 || h < 1) return;
    this.w = w; this.h = h;
    const dichte = Math.min(devicePixelRatio || 1, { hoch: 1.5, mittel: 1, niedrig: 0.75 }[this.qualitaet]);
    this.r.setPixelRatio(dichte); this.r.setSize(w, h, false); this.kamera.aspect = w / h; this.kamera.updateProjectionMatrix();
    this.komponist?.dispose(); this.ziel1?.dispose();
    this.ziel1 = new THREE.WebGLRenderTarget(w * dichte, h * dichte, { type: THREE.HalfFloatType, samples: this.qualitaet === 'hoch' ? 4 : 0 });
    const k = (this.komponist = new EffectComposer(this.r, this.ziel1)); k.setPixelRatio(dichte); k.setSize(w, h);
    k.addPass(new RenderPass(this.szene, this.kamera));
    if (this.qualitaet !== 'niedrig') k.addPass(leuchten(w, h));
    this.abschluss = new ShaderPass(ABSCHLUSS); this.abschluss.uniforms.uTon.value = this.tonwert || new THREE.Color('#ffffff'); k.addPass(this.abschluss);
    this.sonne.castShadow = this.qualitaet !== 'niedrig';
  }

  setzeQualitaet(q) { if (q === this.qualitaet) return; this.qualitaet = q; this.groesse(this.w, this.h); }

  stimmung(welt) {
    this.szene.fog.color.set(welt.nebel); this.szene.background.set(welt.nebel);
    this.himmel.color.set(welt.umgebung); this.himmel.groundColor.set(welt.himmel); this.himmel.intensity = welt.licht * 1.15; this.sonne.color.set(welt.sonne); this.sonne.intensity = welt.licht * 1.55;
    this.tonwert = new THREE.Color(welt.umgebung).lerp(new THREE.Color('#ffffff'), 0.72); this.abschluss.uniforms.uTon.value = this.tonwert;
  }

  lichtblitz(x, y, z, farbe, kraft, zeit = 0.28, weite = 12) {
    const l = this.blitze.reduce((a, b) => (a.userData.t / a.userData.zeit > b.userData.t / b.userData.zeit ? a : b));
    l.position.set(x, y, z); l.color.setRGB(...farbe); l.distance = weite; l.userData = { t: 0, zeit, kraft: kraft * (this.blitzkraft ?? 1) };
  }

  /** Kamera folgt dem Helden weich, schaut etwas in Laufrichtung voraus. */
  folge(x, y, z, vx, vz, abstand, dt, sofort) {
    const zx = x + clamp(vx * 0.24, -1.8, 1.8), zz = z + clamp(vz * 0.2, -1.4, 1.4), k = sofort ? 1e6 : 5.5;
    this.ziel.set(damp(this.ziel.x, zx, k, dt), damp(this.ziel.y, y * 0.4, k, dt), damp(this.ziel.z, zz, k, dt)); this.abstand = damp(this.abstand, abstand, sofort ? 1e6 : 2, dt);
  }

  /** Welcher Teil des Bodens ist im Bild? [x0, z0, x1, z1] in Metern, mit Zugabe für hohe Bäume und lange Schatten. */
  sichtfeld() {
    const { x, z } = this.ziel, a = this.abstand; if (this.nah) return [x - 70, z - 100, x + 70, z + 14];
    const t = Math.tan((this.kamera.fov * Math.PI) / 360), unter = Math.atan2(HOCH * a - 0.6, ZURUECK * a + 0.4), halb = (this.kamera.fov * Math.PI) / 360; // Neigung des Blicks, halber Bildwinkel
    const hoch = HOCH * a + this.ziel.y, oben = hoch / Math.tan(unter - halb), unten = hoch / Math.tan(unter + halb), breit = (hoch / Math.sin(unter - halb)) * Math.cos(halb) * t * this.kamera.aspect, kz = z + ZURUECK * a;
    return [x - breit - 9, kz - oben - 8, x + breit + 7, kz - unten + 8];
  }

  /** Übersetzt alle Shader der Szene, solange der Ladebalken steht. Sonst stünde das erste Bild sekundenlang. */
  async waerme() {
    this.r.setRenderTarget(this.ziel1); const fertig = this.r.compileAsync(this.szene, this.kamera); this.r.setRenderTarget(null); // im selben Ziel wie später, sonst passen sie nicht
    await fertig;
    // Der Treiber übersetzt erst beim ersten echten Zeichnen. Leere Scharen zeichnen darum einmal ein Exemplar ohne Ausdehnung.
    const leer = []; this.szene.traverse((o) => { const g = o.geometry; if (o.isInstancedMesh ? !o.count : g?.isInstancedBufferGeometry && !g.instanceCount) leer.push(o); });
    const zahl = (n) => { for (const o of leer) if (o.isInstancedMesh) o.count = n; else o.geometry.instanceCount = n; };
    zahl(1); this.zeichne(0, 0); this.r.getContext().finish(); zahl(0);
  }

  zeichne(dt, wackel) {
    this.zeit += dt; const t = this.zeit, w = wackel * wackel, a = this.abstand;
    const sx = (Math.sin(t * 71) + Math.sin(t * 43.7)) * 0.32 * w, sy = (Math.sin(t * 63.1 + 1) + Math.sin(t * 51.3)) * 0.28 * w;
    if (this.nah) { // Heldenwahl: Figur groß in der rechten Bildhälfte
      this.kamera.position.set(this.ziel.x - 0.9, 1.75, this.ziel.z + 5.6); this.kamera.lookAt(this.ziel.x - 0.9, 0.95, this.ziel.z);
    } else { this.kamera.position.set(this.ziel.x + sx, this.ziel.y + a * HOCH + sy, this.ziel.z + a * ZURUECK); this.kamera.lookAt(this.ziel.x + sx * 0.6, this.ziel.y + 0.6, this.ziel.z - 0.4); } this.kamera.rotateZ(Math.sin(t * 38) * 0.012 * w);
    this.sonne.position.set(this.ziel.x - 21, 25, this.ziel.z + 6); this.sonne.target.position.set(this.ziel.x, 0, this.ziel.z);
    for (const l of this.blitze) { const u = l.userData; u.t += dt; l.intensity = u.t < u.zeit ? u.kraft * (1 - u.t / u.zeit) ** 2 : 0; }
    this.schaden = Math.max(0, this.schaden - dt * 2.4); this.weiss = Math.max(0, this.weiss - dt * 3); this.stoss = Math.max(0, this.stoss - dt * 3.2);
    const u = this.abschluss.uniforms; u.uZeit.value = t; u.uSchaden.value = this.schaden; u.uBlitz.value = this.weiss * (this.blitzkraft ?? 1); u.uStoss.value = this.stoss; u.uDunkel.value = this.dunkel;
    this.r.info.reset(); this.komponist.render(dt);
  }

  /** Ort in der Szene auf den Bildschirm (Pixel); null, wenn er hinter der Kamera liegt. */
  aufBild(x, y, z) {
    p3.set(x, y, z).applyMatrix4(this.kamera.matrixWorldInverse); if (p3.z > -0.1) return null;
    p3.applyMatrix4(this.kamera.projectionMatrix); return { x: (p3.x * 0.5 + 0.5) * this.w, y: (0.5 - p3.y * 0.5) * this.h };
  }

  /** Bildschirmpunkt (Pixel) auf die Bodenebene. */
  aufBoden(px, py, aus) {
    strahl.setFromCamera(p2.set((px / this.w) * 2 - 1, 1 - (py / this.h) * 2), this.kamera);
    return strahl.ray.intersectPlane(ebene, aus);
  }
}
const strahl = new THREE.Raycaster(), p2 = new THREE.Vector2(), p3 = new THREE.Vector3(), ebene = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
