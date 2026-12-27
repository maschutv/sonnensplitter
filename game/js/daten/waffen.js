// Waffen je Held. Die erste gehört ihm von Anfang an, die anderen schmiedet er im Sonnenschrein aus Sternerz.
// Das Verhalten steht in spiel/angriffe.js in derselben Reihenfolge, die Modelle heißen wie der Held mit Nummer (bram, bram1, bram2).

import { HELDEN } from './helden.js';

const erste = (id) => HELDEN.find((h) => h.id === id).angriff;

export const WAFFEN = {
  bram: [
    { ...erste('bram'), waffe: 'Gluthammer' },
    { waffe: 'Kettenstern', name: 'Sternkreisen', text: 'Schwingt rund um dich. Jeder dritte Schwung fliegt weit hinaus und kommt zurück.', meister: 'Der Stern fliegt bei jedem Schwung und setzt alles in Brand.' },
    { waffe: 'Zwillingsäxte', name: 'Axtwirbel', text: 'Sehr schnelle Hiebe aus der Nähe. Jeder dritte wirft beide Äxte.', meister: 'Vier Äxte fliegen, und jeder Hieb entzündet Gegner.' },
  ],
  liss: [
    { ...erste('liss'), waffe: 'Doppelsichel' },
    { waffe: 'Sternenspeer', name: 'Sternstoß', text: 'Durchstößt alles in einer Linie. Jeder dritte Stoß schickt einen Lichtspeer hinterher.', meister: 'Jeder Stoß schickt einen Lichtspeer, jeder dritte gleich drei.' },
    { waffe: 'Federbogen', name: 'Federschuss', text: 'Schießt suchende Federn aus sicherer Entfernung. Jeder dritte Schuss fächert auf.', meister: 'Mehr Federn, und sie durchschlagen ganze Reihen.' },
  ],
  oona: [
    { ...erste('oona'), waffe: 'Sporenstab' },
    { waffe: 'Dornenpeitsche', name: 'Rankenhieb', text: 'Weiter Peitschenhieb, der bremst, vergiftet und dir etwas Leben zurückgibt.', meister: 'Der Hieb reicht fast rundherum und heilt doppelt.' },
    { waffe: 'Bienenkorb', name: 'Bienenflug', text: 'Schickt Leuchtbienen aus, die sich ihre Ziele selbst suchen.', meister: 'Vier Bienen mehr, und jede sticht viermal.' },
  ],
  tikk: [
    { ...erste('tikk'), waffe: 'Spulenkanone' },
    { waffe: 'Dampfwerfer', name: 'Glutdampf', text: 'Ein Kegel aus heißem Dampf. Kurze Reichweite, setzt alles in Brand.', meister: 'Der Kegel wird viel breiter und bremst.' },
    { waffe: 'Schienengewehr', name: 'Schienenschuss', text: 'Langsam, aber jeder Schuss geht durch das ganze Rudel. Jeder dritte schlägt Blitze.', meister: 'Aus jedem Getroffenen springen Blitze.' },
  ],
};

export const WAFFEN_JE_HELD = 3;
/** Sternerz für eine neue Waffe und für jede Stufe Schärfe. */
export const SCHMIEDEPREIS = 30, SCHAERFEPREIS = [12, 20, 30, 45];
export const MAX_SCHAERFE = SCHAERFEPREIS.length;
/** Mehr Schaden des Grundangriffs je Stufe Schärfe. */
export const SCHAERFE_WERT = 0.08;

/** Der Held mit dieser Waffe in der Hand: Name und Text seines Grundangriffs sind die der Waffe. */
export function mitWaffe(held, nr = 0) {
  const waffe = WAFFEN[held.id][nr] ? nr : 0;
  return { ...held, waffe, angriff: WAFFEN[held.id][waffe] };
}
