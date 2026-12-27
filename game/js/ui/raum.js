// Bildschirme für das Online-Spiel: gründen oder beitreten, und der Raum, in dem sich die Gruppe sammelt.
// Zeigt nur an und ruft `tu`-Funktionen; Namen und Texte der Mitspieler landen immer als reiner Text im Bild.

import { HELDEN } from '../daten/helden.js';
import { SITZE } from '../netz/nachrichten.js';
import { WAFFEN } from '../daten/waffen.js';
import { NAME_MAX, saubererText } from '../core/text.js';
import { SPIELERFARBEN } from '../grafik/darstellung.js';
import { modusName } from './spielwahl.js';
import { neu, mitFokus, setzeSymbol } from './symbole.js';

const $ = (s) => document.querySelector(s);

/** Kopieren ohne Zugriff auf die Zwischenablage-Schnittstelle: Die ist im Spiel gesperrt. */
function kopiere(feld, knopf) {
  feld.focus(); feld.select(); const ok = document.execCommand('copy');
  knopf.textContent = ok ? 'Kopiert' : 'Drücke Strg + C'; setTimeout(() => { knopf.textContent = 'Kopieren'; }, 2200);
}

export class Raumansicht {
  /** tu: { gruende(), tritt(code), verlasse(), ladeEin(), bestaetige(antwort), held(id), waffe(nr), modi(), starte(), sichere() } */
  constructor(stand, tu) {
    this.stand = stand; this.tu = tu;
    const name = $('#o-name'); name.maxLength = NAME_MAX; name.value = stand.name; name.addEventListener('input', () => { stand.name = saubererText(name.value, NAME_MAX); tu.sichere(); });
    $('#gruenden').onclick = () => this.tu.gruende(); $('#beitreten').onclick = () => this.tu.tritt($('#einladung').value); $('#o-zurueck').onclick = () => this.tu.verlasse();
    $('#einladen').onclick = () => this.tu.ladeEin(); $('#verbinden').onclick = () => this.tu.bestaetige($('#antwort').value); $('#raum-weg').onclick = () => this.tu.verlasse(); $('#raum-modi').onclick = () => this.tu.modi(); $('#raum-los').onclick = () => this.tu.starte();
    for (const [knopf, feld] of [['#code-kopieren', '#code'], ['#antwort-kopieren', '#antwortcode']]) $(knopf).onclick = () => kopiere($(feld), $(knopf));
    for (const f of ['#code', '#antwortcode']) $(f).addEventListener('focus', (e) => e.target.select());
  }

  // ---------------------------------------------------------------- Gründen oder beitreten
  /** antwort: der Code, den der Gast zurückschicken muss, oder null. */
  online({ meldung = '', antwort = null, sucht = false } = {}) {
    $('#online .meldung').textContent = meldung; $('#online .wege').hidden = !!antwort; $('#online .antwortweg').hidden = !antwort; $('#antwortcode').value = antwort ?? '';
    for (const k of ['#gruenden', '#beitreten']) $(k).disabled = sucht; if (!sucht && !antwort) $('#einladung').value = '';
  }

  // ---------------------------------------------------------------- Raum
  /** r: { sitze, du, modus, gastgeber } */
  zeige(r) { mitFokus($('#raum'), () => this.baue(r)); }
  baue({ sitze, du, modus, gastgeber }) {
    $('#raum .sitze').replaceChildren(...Array.from({ length: SITZE }, (_, i) => {
      const s = sitze[i], d = neu('div', s ? (i === du ? 'sitz ich' : 'sitz') : 'sitz leer'); d.style.setProperty('--held', SPIELERFARBEN[i]);
      if (!s) { d.append(neu('span', '', 'Freier Platz')); return d; }
      const kopf = neu('img'), h = HELDEN.find((q) => q.id === s.held); kopf.src = `assets/bilder/kopf_${h.id}.png`; kopf.alt = ''; d.append(kopf, neu('b', '', s.name), neu('span', '', [h.name.split(' ')[0], i === 0 ? 'Gastgeber' : ''].filter(Boolean).join(', '))); return d;
    }));
    $('#raum .heldenwahl').replaceChildren(...HELDEN.map((h) => { const b = neu('button', sitze[du]?.held === h.id ? 'an' : ''), i = neu('img'); b.style.setProperty('--held', h.farbe); i.src = `assets/bilder/kopf_${h.id}.png`; i.alt = ''; b.append(i, neu('span', '', h.name.split(' ')[0])); b.onclick = () => this.tu.held(h.id); return b; }));
    const meiner = sitze[du]?.held, s = this.stand.schrein[meiner]; $('#raum .waffenwahl').replaceChildren(...(s ? WAFFEN[meiner] : []).map((w, nr) => { const b = neu('button', nr === s.waffe ? 'an' : ''); b.disabled = !s.waffen[nr]; b.append(setzeSymbol(neu('div'), 'waffe', `${meiner}.${nr}`), neu('span', '', w.waffe)); b.onclick = () => this.tu.waffe(nr); return b; }));
    $('#raum .wohin').textContent = modusName(modus); $('#raum-modi').hidden = $('#raum-los').hidden = !gastgeber; $('#raum-los').disabled = sitze.length < 2;
    $('#raum .einladen').hidden = !gastgeber; $('#raum .warten').hidden = gastgeber; $('#einladen').disabled = sitze.length >= SITZE;
  }
  /** Der offene Einladungscode; null blendet die beiden Schritte aus. */
  einladung(code) { $('#raum .schritte').hidden = !code; $('#code').value = code ?? ''; $('#antwort').value = ''; $('#einladen').textContent = code ? 'Neue Einladung' : 'Mitspieler einladen'; $('#verbinden').disabled = false; }
  meldung(text) { $('#raum .meldung').textContent = text; }
  verbindet(an) { $('#verbinden').disabled = an; }
}
