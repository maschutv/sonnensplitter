// Erfolge: Übersicht im Menü und die Meldung, sobald einer geschafft ist.

import { ERFOLGE } from '../daten/erfolge.js';
import { neu, setzeSymbol } from './symbole.js';

const $ = (s) => document.querySelector(s);

export function zeigeErfolge(stand) {
  $('#erfolge header p').textContent = `${stand.erfolge.length} von ${ERFOLGE.length} geschafft. Der Lohn geht an jeden Helden.`;
  $('#erfolge .ehrungen').replaceChildren(...ERFOLGE.map((e) => {
    const da = stand.erfolge.includes(e.id), n = Math.min(e.ziel, e.wert(stand)), d = neu('div', da ? 'ehrung da' : 'ehrung'), text = neu('div'), balken = neu('div', 'balken'), voll = neu('i', 'voll');
    voll.style.transform = `scaleX(${da ? 1 : n / e.ziel})`; balken.append(voll);
    text.append(neu('b', '', e.name), neu('span', '', e.text), balken, neu('small', '', da ? 'Geschafft' : `${n.toLocaleString('de-DE')} / ${e.ziel.toLocaleString('de-DE')}`), neu('em', '', `+${e.lohn} Staub`));
    d.append(setzeSymbol(neu('div'), ...e.symbol), text); return d;
  }));
}

/** Meldungen nacheinander, damit keine die andere verdeckt. */
export class Erfolgsmeldung {
  constructor() { this.schlange = []; this.offen = false; }
  melde(liste) { this.schlange.push(...liste); this.weiter(); }
  weiter() {
    if (this.offen || !this.schlange.length) return;
    this.offen = true; const e = this.schlange.shift(), d = neu('div', 'meldekarte'), text = neu('div');
    text.append(neu('small', '', 'Erfolg geschafft'), neu('b', '', e.name), neu('span', '', `+${e.lohn} Sonnenstaub für jeden Helden`)); d.append(setzeSymbol(neu('div'), ...e.symbol), text); $('#erfolg').append(d);
    setTimeout(() => { d.remove(); this.offen = false; this.weiter(); }, 4200);
  }
}
