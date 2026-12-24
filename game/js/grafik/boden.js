// Boden, Fluss und Bewuchs einer Welt.

import { THREE, Dinge, uniformen, ton } from './modelle.js';
import { RADIUS, FLUSS_BREITE, bodenHoehe, flussMitte, BRUECKE } from '../spiel/gelaende.js';

const AUSSEN = RADIUS + 22;
const RAUSCHEN = /* glsl */`
  float h2(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
  float ra(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  float fbm(vec2 q) { return ra(q) * .5 + ra(q * 2.03) * .27 + ra(q * 4.1) * .15 + ra(q * 8.2) * .08; }`;

/** Karte mit Wegen (rot) und Plätzen, als kleine Textur für den Bodenshader. */
function wegeKarte(T) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), s = N / (2 * AUSSEN), p = (v) => (v + AUSSEN) * s;
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.filter = 'blur(5px)'; x.strokeStyle = x.fillStyle = '#f00'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 3.1 * s;
  for (const w of T.wege) { x.beginPath(); w.forEach(([a, b], i) => { if (!i) x.moveTo(p(a), p(b)); else { const [q, r] = w[i - 1]; x.quadraticCurveTo(p((a + q) / 2 + (b - r) * 0.1), p((b + r) / 2 - (a - q) * 0.1), p(a), p(b)); } }); x.stroke(); }
  x.beginPath(); x.arc(p(0), p(0), 4.5 * s, 0, 7); x.fill();
  for (const t of T.teile) if (t.platz > 2) { x.beginPath(); x.arc(p(t.x), p(t.y), (t.platz + 0.4) * s, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}

function bodenNetz(T, welt, texturen) {
  const N = 230, g = new THREE.PlaneGeometry(2 * AUSSEN, 2 * AUSSEN, N, N); g.rotateX(-Math.PI / 2);
  const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, bodenHoehe(T, a.getX(i), a.getZ(i)));
  g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uWege: { value: wegeKarte(T) }, uGrund: { value: texturen[welt.id] }, uWeg: { value: texturen.weg }, f0: { value: new THREE.Color(welt.boden[0]) }, f1: { value: new THREE.Color(welt.boden[1]) }, f2: { value: new THREE.Color(welt.boden[2]) }, uPhase: { value: new THREE.Vector2(T.phase, T.phase2) }, uZeit: uniformen.uZeit, uSterne: { value: welt.fluss.sterne ? 1 : 0 }, uGlut: { value: welt.fluss.glut ? 1 : 0 }, uFluss: { value: new THREE.Color(welt.fluss.farbe[1]) } });
    s.vertexShader = 'varying vec3 vOrt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position;');
    s.fragmentShader = `varying vec3 vOrt; uniform sampler2D uWege; uniform sampler2D uGrund; uniform sampler2D uWeg; uniform vec3 f0, f1, f2; uniform vec2 uPhase; uniform float uGlut, uZeit, uSterne; uniform vec3 uFluss; ${RAUSCHEN}\n` + s.fragmentShader
      .replace('#include <color_fragment>', /* glsl */`
        vec2 q = vOrt.xz; float gross = fbm(q * .07), fein = fbm(q * .55 + 7.);
        // zwei verdrehte Lagen gemischt: die Kachelung fällt nicht auf
        vec3 ta = texture2D(uGrund, q * .115).rgb, tb = texture2D(uGrund, mat2(.8, .6, -.6, .8) * q * .083 + .37).rgb;
        vec3 tex = mix(ta, tb, smoothstep(.38, .62, fbm(q * .21 + 3.))); float hell = dot(tex, vec3(.33)) * 2.;
        vec3 grund = mix(f0, f1, smoothstep(.32, .68, gross + (fein - .5) * .5)); vec3 c = grund * mix(.55, 1.5, hell) * .85 + tex * grund * .9;
        float weg = texture2D(uWege, (q + ${AUSSEN.toFixed(1)}) / ${(2 * AUSSEN).toFixed(1)}).r; weg = smoothstep(.62, .86, weg + (fein - .5) * .55);
        vec3 wt = texture2D(uWeg, q * .21).rgb; c = mix(c, wt * mix(vec3(.75), f2 * 1.9, .7), weg * .88);
        float mitte = 21. + 7. * sin(q.x * .055 + uPhase.x) + 2.5 * sin(q.x * .13 + uPhase.y), df = abs(q.y - mitte) - ${(FLUSS_BREITE / 2).toFixed(2)};
        float ufer = smoothstep(1.7, .1, df + (fein - .5) * 1.4); c = mix(c, wt * f2 * 1.25, ufer * .8); c *= mix(1., .5, smoothstep(.2, -1.4, df));
        c *= .82 + .36 * gross; diffuseColor.rgb = c;`)
      .replace('#include <emissivemap_fragment>', /* glsl */`totalEmissiveRadiance += uFluss * uGlut * smoothstep(2.4, -.4, df) * .55;
        if (uGlut > .5) { // glühende Risse, die langsam atmen
          float ri = abs(fbm(q * .19 + 11.) - .5) + (fein - .5) * .035, wo = smoothstep(.5, .66, fbm(q * .06 + 31.));
          totalEmissiveRadiance += (vec3(1.9, .5, .07) * smoothstep(.011, .0, ri) + vec3(.55, .1, .02) * smoothstep(.05, .0, ri)) * wo * (1. - weg) * (.7 + .3 * sin(uZeit * 1.1 + q.x * .3)); }
        if (uSterne > .5) { vec2 g = q * 1.4, i = floor(g); float an = h2(i); totalEmissiveRadiance += vec3(.95, .75, 1.5) * step(.93, an) * smoothstep(.12, .0, length(fract(g) - .5 - (vec2(h2(i + 5.), h2(i + 9.)) - .5) * .6)) * (.4 + .6 * sin(uZeit * 1.6 + an * 90.)) * (1. - weg); }`);
  };
  const n = new THREE.Mesh(g, m); n.receiveShadow = true; return n;
}

function wasserNetz(T, welt) {
  // Band entlang des Flusses statt einer großen Fläche
  const L = 150, pos = [], uv = [], idx = [];
  for (let i = 0; i <= L; i++) { const x = -AUSSEN + (2 * AUSSEN * i) / L, m = flussMitte(T, x); for (const s of [-1, 1]) { pos.push(x, -0.2, m + s * (FLUSS_BREITE / 2 + 0.4)); uv.push(x, s); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const f = welt.fluss;
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uZeit: uniformen.uZeit, uHeld: uniformen.uHeld, a: { value: new THREE.Color(f.farbe[0]) }, b: { value: new THREE.Color(f.farbe[1]) }, uGlut: { value: f.glut ? 1 : 0 }, uSterne: { value: f.sterne ? 1 : 0 } },
    vertexShader: 'varying vec3 w; varying vec2 vUv; void main() { w = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`varying vec3 w; varying vec2 vUv; uniform float uZeit, uGlut, uSterne; uniform vec3 a, b, uHeld; ${RAUSCHEN}
      void main() { vec2 q = w.xz; float t = uZeit * mix(.9, .35, uGlut); float r = fbm(vec2(q.x * .35 - t, vUv.y * 1.6 + sin(q.x * .3) * .3)), z = fbm(vec2(q.x * 1.1 - t * 1.8, vUv.y * 4.2 + r * 2.));
        float rand = smoothstep(.74, .93, abs(vUv.y) + (z - .5) * .22), kamm = smoothstep(.56, .66, z) * smoothstep(.8, .66, z);
        vec3 c = mix(a, b, r * .75 + kamm * .55); c += b * rand * .8;
        c += mix(vec3(.0), b * 1.1 + vec3(.6, .3, .05), smoothstep(.5, .8, z)) * uGlut;
        vec2 s = floor(q * 5. + vec2(-t * 2., 0.)); c += vec3(1.1, 1., 1.3) * step(.95, h2(s)) * smoothstep(.16, .0, length(fract(q * 5. + vec2(-t * 2., 0.)) - .5)) * 2. * (.5 + .5 * sin(uZeit * 4. + h2(s + 3.) * 30.)) * uSterne;
        float d = length(q - uHeld.xz); c += b * smoothstep(.12, 0., abs(fract(d * 1.1 - uZeit * 1.6) - .5)) * smoothstep(2.6, .3, d) * .7 * step(uHeld.y, -.2);
        gl_FragColor = vec4(c, mix(.8 + rand * .2, .97, uGlut) * smoothstep(1., .93, abs(vUv.y))); }`,
  }));
}

// ------------------------------------------------------------------ Aufbau
const GLUEHT = new Set(['laterne', 'huette', 'lavaschlot', 'schmiede', 'altar', 'tempel', 'monolith', 'kristallgruppe', 'leuchtpilz']);

export function baueWelt(szene, T, modelle, texturen) {
  const welt = T.welt, gruppe = new THREE.Group(), dinge = []; szene.add(gruppe);
  gruppe.add(bodenNetz(T, welt, texturen), wasserNetz(T, welt));
  const je = new Map();
  for (const t of T.teile) { if (!je.has(t.id)) je.set(t.id, []); je.get(t.id).push(t); }
  for (const [id, l] of je) {
    const d = new Dinge(gruppe, modelle[id], l.length, { fest: true, wehen: id.startsWith('baum') && id !== 'baum_tot' ? 0.0035 : 0, durchsicht: 1, glut: GLUEHT.has(id) ? 2.1 : 1.4, rand: welt.umgebung });
    for (const t of l) { const f = 0.88 + ((t.x * 12.9 + t.y * 78.2) % 1 + 1) % 1 * 0.24; d.dazu(t.x, t.rand ? bodenHoehe(T, t.x, t.y) - 0.1 : 0, t.y, t.a, t.s, t.rand ? [f * 0.62, f * 0.66, f * 0.75] : [f, f, f]); }
    d.ende(); dinge.push(d);
  }
  const br = new Dinge(gruppe, modelle.bruecke, 2, { fest: true });
  for (const b of T.bruecken) br.dazu(b.x, 0.1, b.y, 0, BRUECKE.breite / 3.4);
  br.ende(); dinge.push(br);
  const g0 = ton(welt.gras[0]), g1 = ton(welt.gras[1]);
  for (const id of new Set(welt.halme)) {
    const l = T.halme.filter((h) => h.id === id), d = new Dinge(gruppe, modelle[id], l.length || 1, { fest: true, schatten: false, wehen: 0.55, randStaerke: 0 }), blume = id === 'blume';
    // Das Grasmodell ist grün gefärbt; der Farbton je Welt gleicht das aus
    for (const h of l) { const k = h.f, m = blume ? [1, 1, 1] : [0, 1, 2].map((i) => 1.7 * (g0[i] + (g1[i] - g0[i]) * k) / [0.1, 0.42, 0.26][i]); d.dazu(h.x, bodenHoehe(T, h.x, h.y), h.y, h.a, h.s * (blume ? 0.95 : 1.65), m); }
    d.ende(); dinge.push(d);
  }
  return { gruppe, weg() { for (const d of dinge) d.weg(gruppe); gruppe.traverse((o) => { o.geometry?.dispose(); }); szene.remove(gruppe); } };
}
