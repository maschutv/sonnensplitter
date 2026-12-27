// Karten beim Aufstieg. Jeder Spieler hat seine eigene Hand; im Koop liegen alle Hände nebeneinander
// und jeder wählt mit seinem eigenen Gerät, ohne auf die anderen zu warten.

import { FAEHIGKEITEN, PASSIVE, MAX_STUFE } from '../daten/ausbau.js';
import { RELIKTE } from '../daten/relikte.js';
import { BUENDE, BUND_AB, buendeVon } from '../daten/buende.js';
import { BEGLEITER, nummerVon } from '../daten/begleiter.js';
import { SPIELERFARBEN } from '../grafik/darstellung.js';
import { merkbar, verbannbar } from '../spiel/aufstieg.js';
import { beschrifte, beschrifteWeg, beschrifteEvo, beschrifteBund } from './beschriftung.js';
import { setzeSymbol, neu, punkte } from './symbole.js';

const TITEL = { start: 'Deine Ausrüstung', ei: 'Das Sternenei schlüpft', relikt: 'Auftrag erfüllt', segen: 'Sonnensegen' };
const SPERRE = 450; // ms: Wer beim Aufploppen noch eine Taste drückt, wählt nicht aus Versehen

export class Kartenwahl {
  constructor(feld) { this.feld = feld; this.haende = []; }

  /** Legt für jeden Spieler eine leere Hand an. */
  oeffne(spieler) {
    this.warten = '';
    document.activeElement?.blur();
    this.feld.className = `haende h${spieler.length}`;
    this.haende = spieler.map((s) => { const el = neu('div', 'hand'); el.style.setProperty('--held', SPIELERFARBEN[s.nr]); return { s, el, angebote: null, i: 0, seit: 0, tu: null }; });
    this.feld.replaceChildren(...this.haende.map((h) => h.el));
  }

  hand(nr) { return this.haende.find((h) => h.s.nr === nr); }

  /** hand: siehe spiel/austeilung.js; tu: { nimm(nummer), mische(), merke(nummer), verbanne(nummer), auslosen() } */
  zeige(s, hand, tu) {
    const { id, art, angebote, stufe, startkarten: uebrig, neuMischen, rest, merken = 0, verbannen = 0, gemerkt = null } = hand, h = this.hand(s.nr), koop = this.haende.length > 1, dieselbe = !!h.angebote && h.id === id; // nach Merken oder Verbannen liegt dieselbe Hand noch einmal da
    Object.assign(h, { id, hand, angebote, tu }, dieselbe ? { i: Math.min(h.i, angebote.length - 1) } : { i: 0, seit: performance.now() }); h.el.classList.toggle('ruhig', dieselbe);
    const kopf = neu('header'), titel = TITEL[art] ?? `Stufe ${stufe}`;
    const text = art === 'ei' ? (koop ? 'Wähle deinen Begleiter.' : 'Wähle deinen Begleiter. Mit jedem besiegten Gegner wächst er.') : art === 'relikt' ? (koop ? 'Wähle ein Relikt.' : 'Wähle ein Relikt. Es wirkt den ganzen Lauf.') : art === 'segen' ? 'Ein Geschenk des Lichts.' : art === 'start' ? (uebrig ? `Noch ${uebrig + 1} Karten vor dem Aufbruch.` : 'Die letzte Karte vor dem Aufbruch.') : koop ? '' : 'Wähle eine Karte mit Klick oder 1, 2, 3.';
    kopf.append(neu('h2', '', koop ? `${s.name}: ${titel}` : titel)); if (text) kopf.append(neu('p', '', text));
    const karten = neu('div', 'karten'); karten.append(...angebote.map((a, i) => {
      const platz = neu('div', i === gemerkt ? 'kartenplatz gemerkt' : 'kartenplatz'), k = karte(s, a); k.onclick = () => tu.nimm(i); platz.onmouseenter = () => { h.i = i; this.markiere(h); }; platz.append(k);
      if (merkbar(a)) {
        const leiste = neu('div', 'nadel'), m = neu('button', '', i === gemerkt ? 'Gemerkt' : 'Merken'), v = neu('button', '', 'Verbannen'); m.disabled = !merken; v.disabled = !verbannen || !verbannbar(a) || angebote.length < 2;
        m.title = 'Diese Karte kommt in der nächsten Hand wieder.'; v.title = 'Diese Karte kommt im ganzen Lauf nicht mehr.'; m.setAttribute('aria-pressed', i === gemerkt); m.onclick = () => tu.merke(i); v.onclick = () => tu.verbanne(i); leiste.append(m, v); platz.append(leiste);
      }
      return platz;
    }));
    const fuss = neu('nav', 'fuss'), mische = neu('button', 'neu', `Neu mischen (${neuMischen})`); mische.disabled = neuMischen <= 0; mische.hidden = art === 'ei'; mische.onclick = tu.mische; fuss.append(mische);
    if (art === 'start' && uebrig) { const los = neu('button', '', 'Rest auslosen'); los.onclick = tu.auslosen; fuss.append(los); }
    if (angebote.some(merkbar)) fuss.append(neu('span', 'vorrat', koop ? `Merken ${merken}×, Verbannen ${verbannen}×` : `Merken (F) noch ${merken}×, Verbannen (X) noch ${verbannen}×`));
    if (rest !== undefined) { h.uhr = neu('span', 'frist'); h.bis = performance.now() + rest * 1000; fuss.append(h.uhr); }
    h.el.classList.remove('fertig'); h.el.replaceChildren(kopf, karten, fuss); this.markiere(h);
  }

  fertig(s) { const h = this.hand(s.nr); h.angebote = null; h.uhr = null; h.el.classList.add('fertig'); h.el.replaceChildren(neu('h2', '', s.name), neu('p', '', this.warten || 'Bereit')); }
  /** Online: auf wen gerade noch gewartet wird. */
  wartet(namen) { this.warten = namen.length ? `Bereit. Es ${namen.length > 1 ? 'wählen' : 'wählt'} noch: ${namen.join(', ')}` : 'Bereit'; for (const h of this.haende) if (!h.angebote) this.fertig(h.s); }
  /** Online: Restzeit der eigenen Hand. */
  schritt() { for (const h of this.haende) if (h.uhr) { const t = `Noch ${Math.max(0, Math.ceil((h.bis - performance.now()) / 1000))} s`; if (h.uhr.textContent !== t) h.uhr.textContent = t; } }

  // ---------------------------------------------------------------- Bedienung mit Tasten und Gamepad
  markiere(h) { const n = h.angebote?.length ?? 0; [...h.el.querySelectorAll('.karte')].forEach((k, i) => k.classList.toggle('an', i === h.i && n > 0)); }
  richtung(nr, dx) { const h = this.hand(nr); if (!h?.angebote || !dx) return; h.i = (h.i + dx + h.angebote.length) % h.angebote.length; this.markiere(h); }
  waehle(nr, i = this.hand(nr)?.i) { const h = this.hand(nr); if (h?.angebote?.[i] && performance.now() - h.seit > SPERRE) h.tu.nimm(i); }
  merke(nr) { const h = this.hand(nr), a = h?.angebote?.[h.i]; if (a && merkbar(a)) h.tu.merke(h.i); }
  verbanne(nr) { const h = this.hand(nr), a = h?.angebote?.[h.i]; if (a && verbannbar(a)) h.tu.verbanne(h.i); }
  mische(nr) { const h = this.hand(nr); if (h?.angebote) h.tu.mische(); }
}

/** Was die nächste Stufe bringt. */
function zuwachs(d, a) {
  const f = FAEHIGKEITEN[a.id], i = a.stufe - 1, alt = i - 1 - (a.glanz || 0); if (!f) return d.zuwachs ?? '';
  if (alt < 0) return `Entwickelt sich mit ${PASSIVE[f.passiv].name}.`;
  return [`Schaden ${f.dmg[alt]} → ${f.dmg[i]}`, ...(f.n[i] > f.n[alt] ? [`Anzahl ${f.n[alt]} → ${f.n[i]}`] : [])].join(', ');
}

/** Mit welcher Fähigkeit, die der Held schon hat, sich diese verbünden kann. */
function bundhinweis(s, id) {
  const b = buendeVon(s.held.id).find((k) => !s.bund[k] && BUENDE[k].paar.includes(id) && BUENDE[k].paar.some((f) => f !== id && s.faehigkeiten[f])); if (!b) return '';
  return `Bündnis mit ${FAEHIGKEITEN[BUENDE[b].paar.find((f) => f !== id)].name} ab Stufe ${BUND_AB}.`;
}

function inhalt(s, a) {
  if (a.art === 'gold') return { symbol: ['passiv', 'vielfalt'], art: 'Vorrat', name: '15 Sonnenstaub', text: 'Für den Sonnenschrein.' };
  if (a.art === 'heilung') return { symbol: ['passiv', 'herz'], art: 'Vorrat', name: 'Stärkung', text: 'Heilt 35 % deines Lebens.' };
  if (a.art === 'relikt') return { ...RELIKTE[a.id], symbol: ['relikt', a.id], art: 'Relikt', farbe: '#ffc23a' };
  if (a.art === 'bund') return { ...beschrifteBund(a.id), art: 'Bündnis', mehr: `Aus ${BUENDE[a.id].paar.map((f) => FAEHIGKEITEN[f].name).join(' und ')}.` };
  if (a.art === 'begleiter') { const b = BEGLEITER[nummerVon(a.id)]; return { ...b, symbol: ['begleiter', a.id], art: 'Begleiter', mehr: `Wächst zweimal: ${b.wuchs[0]}. ${b.wuchs[1]}.` }; }
  const d = beschrifte(s.held, a.id);
  if (a.art === 'weg') return { ...beschrifteWeg(s.held, a.id, a.weg), art: `Weg für ${d.taste}`, mehr: `Verändert ${d.name}. Gilt für den ganzen Lauf.` };
  if (a.art === 'evo') return { ...d, ...beschrifteEvo(s.held, a.id), farbe: '#ffc23a', art: 'Entwicklung' };
  if (a.art === 'passiv') return { ...d, art: 'Passiv' };
  return { ...d, art: d.taste ? `Fähigkeit ${d.taste}` : a.id === 'held' ? 'Grundangriff' : a.stufe === 1 ? 'Neue Fähigkeit' : 'Fähigkeit', mehr: [zuwachs(d, a), bundhinweis(s, a.id)].filter(Boolean).join(' ') };
}

const KARTENART = { evo: 'evo', relikt: 'evo', weg: 'weg', bund: 'bund', begleiter: 'weg' };
function karte(s, a) {
  const c = inhalt(s, a), k = neu('button', ['karte', KARTENART[a.art], a.glanz && `glanz g${a.glanz}`].filter(Boolean).join(' ')); if (a.glanz) c.art = a.glanz > 1 ? 'Sternkarte: 3 Stufen' : 'Glanzkarte: 2 Stufen'; if (c.farbe) k.style.setProperty('--k', c.farbe);
  k.append(setzeSymbol(neu('div'), ...c.symbol), neu('span', 'art', c.art), neu('b', '', c.name), neu('span', '', c.text)); if (c.mehr) k.append(neu('span', 'mehr', c.mehr));
  if (a.art === 'faehigkeit' || a.art === 'passiv') k.append(punkte(a.stufe - 1 - (a.glanz || 0), MAX_STUFE, a.stufe));
  return k;
}
