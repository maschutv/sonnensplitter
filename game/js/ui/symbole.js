// Symbole liegen zu zwölft auf einem Blatt (4 x 3 Felder).
import { FAEHIGKEITEN, PASSIVE } from '../daten/ausbau.js';
import { RELIKTE } from '../daten/relikte.js';
import { HELDEN } from '../daten/helden.js';
import { BUENDE } from '../daten/buende.js';
import { BEGLEITER } from '../daten/begleiter.js';

const F = Object.keys(FAEHIGKEITEN), P = Object.keys(PASSIVE), R = Object.keys(RELIKTE), W = HELDEN.flatMap((h) => ['q.a', 'q.b', 'r.a', 'r.b'].map((w) => `${h.id}.${w}`));
/** Blatt und Feld eines Symbols. Die acht neuen Fähigkeiten und Brams vier Wege teilen sich das Blatt „neu“. */
function feld(art, id) {
  if (art === 'passiv') return ['passiv', P.indexOf(id)];
  if (art === 'relikt') return ['relikte', R.indexOf(id)];
  if (art === 'begleiter') { const [tier, stufe = 1] = id.split('.'); return ['tiere', (BEGLEITER.findIndex((b) => b?.id === tier) - 1) * 4 + Number(stufe) - 1]; }
  if (art === 'ei') return ['tiere', 3];
  if (art === 'waffe') { const [held, nr] = id.split('.'); return ['waffen', HELDEN.findIndex((h) => h.id === held) * 3 + Number(nr)]; }
  if (art === 'faehigkeit') { const i = F.indexOf(id); return i < 12 ? ['faehig', i] : ['neu', i - 12]; }
  if (art === 'weg') { const i = W.indexOf(id); return i < 4 ? ['neu', i + 8] : ['wege', i - 4]; }
  return ['helden', HELDEN.findIndex((h) => h.id === id) * 3 + { angriff: 0, q: 1, r: 2 }[art]];
}

/** Setzt das Symbol auf ein Element. art: 'faehigkeit' | 'passiv' | 'relikt' | 'bund' | 'begleiter' (id „tier.stufe“) | 'ei' | 'waffe' (id „held.nummer“) | 'weg' (id „held.ast.weg“) | 'angriff' | 'q' | 'r' */
export function setzeSymbol(el, art, id) {
  if (art === 'bund') { el.className = 'symbol bund'; el.replaceChildren(...BUENDE[id].paar.map((f) => setzeSymbol(neu('div'), 'faehigkeit', f))); return el; }
  const [blatt, i] = feld(art, id);
  el.className = `symbol s-${blatt}`;
  el.style.backgroundPosition = `${((i % 4) / 3) * 100}% ${(Math.floor(i / 4) / 2) * 100}%`;
  return el;
}

/** Kleiner Helfer für DOM-Elemente; Texte werden immer als Text gesetzt, nie als HTML. */
export function neu(tag, klasse, text) {
  const e = document.createElement(tag); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e;
}
/** Baut einen Bereich neu auf und lässt die Markierung (Tastatur, Gamepad) auf demselben Knopf stehen. */
export function mitFokus(bereich, baue) {
  const knoepfe = () => [...bereich.querySelectorAll('button')], i = knoepfe().indexOf(document.activeElement);
  baue();
  if (i >= 0) { const k = knoepfe(); k[Math.min(i, k.length - 1)]?.focus(); }
}
export function punkte(n, max, neuer) { const d = neu('div', 'punkte'); for (let i = 1; i <= max; i++) d.append(neu('i', i <= n ? 'an' : i <= neuer ? 'neu' : '')); return d; }
