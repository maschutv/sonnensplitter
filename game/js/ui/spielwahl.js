// Auswahl vor dem Lauf: Spielart, Level oder Welt. Und das Team: wer spielt mit welchem Helden an welchem Gerät.

import { MODI, LEVEL, NAECHTE, REGELN, heute, tagesprobe } from '../daten/modi.js';
import { WELTEN } from '../daten/welten.js';
import { HELDEN } from '../daten/helden.js';
import { levelOffen, weltOffen } from '../core/speicher.js';
import { geraete, geraetName } from '../core/eingabe.js';
import { MAX_SPIELER } from '../spiel/spieler.js';
import { SPIELERFARBEN } from '../grafik/darstellung.js';
import { fmtTime } from '../core/util.js';
import { GEGNER, SCHAREN } from '../daten/gegner.js';
import { PAKTE, PAKTE_AB, kenntPakte, paktlohn } from '../daten/pakte.js';
import { neu, mitFokus } from './symbole.js';

const $ = (s) => document.querySelector(s);

export const lohnText = (pakte) => `+${Math.round(paktlohn(pakte) * 100)} %`;
export const modusName = (m) => { const name = m.art === 'level' ? `Level ${m.nr + 1}` : MODI.find((x) => x.id === m.art).name; return m.pakte?.length ? `${name}, ${m.pakte.length > 1 ? `${m.pakte.length} Nachtpakte` : 'ein Nachtpakt'} (${lohnText(m.pakte)} Staub)` : name; };

export class Modiwahl {
  /** tu: { geaendert() } wird nach jeder Auswahl gerufen */
  constructor(stand, tu) { this.stand = stand; this.tu = tu; this.paktsicht = false; }

  /** Die Auswahl in der Form, die createGame erwartet. */
  modus() {
    const w = this.stand.wahl; if (!kenntPakte(w.art)) return tagesprobe(heute());
    return { ...(w.art === 'level' ? { art: 'level', nr: w.nr } : { art: w.art, welt: w.welt }), pakte: this.kennt ? w.pakte : [] };
  }
  /** Nachtpakte gibt es erst, wenn ein Level geschafft ist. */
  get kennt() { return this.stand.level >= PAKTE_AB; }

  zeige() { mitFokus($('#modi'), () => this.baue()); }
  baue() {
    const w = this.stand.wahl;
    $('.modiliste').replaceChildren(...MODI.map((m) => { const b = neu('button', m.id === w.art && !this.paktsicht ? 'an' : '', m.name); b.onclick = () => { this.paktsicht = false; this.setze({ art: m.id }); }; return b; }), this.paktknopf());
    $('.moditafel').classList.toggle('paktsicht', this.paktsicht); if (this.paktsicht) return this.pakte();
    const m = MODI.find((x) => x.id === w.art); $('.moditafel h3').textContent = m.name; $('.moditafel > p').textContent = m.text;
    $('.wahlfeld').replaceChildren(...(w.art === 'level' ? this.level() : ['endlos', 'wacht'].includes(w.art) ? [this.welten()] : w.art === 'tag' ? this.tag() : [this.bestzeit(w.art)]));
  }
  paktknopf() {
    const { pakte, art } = this.stand.wahl, b = neu('button', this.paktsicht ? 'pakt an' : 'pakt', 'Nachtpakte'), an = this.kennt && kenntPakte(art);
    b.disabled = !an; if (!an) this.paktsicht = false; b.append(neu('small', '', !this.kennt ? 'Erst ein Level schaffen' : !an ? 'Nicht in der Tagesprobe' : pakte.length ? `${pakte.length} an, ${lohnText(pakte)} Sonnenstaub` : 'Schwerer für mehr Lohn'));
    b.onclick = () => { this.paktsicht = !this.paktsicht; this.tu.geaendert(); this.zeige(); }; return b;
  }
  /** Pakte zum An- und Abwählen; sie gelten für jede Spielart außer der Tagesprobe. */
  pakte() {
    const { pakte } = this.stand.wahl, r = neu('div', 'pakte');
    $('.moditafel h3').textContent = 'Nachtpakte'; $('.moditafel > p').textContent = pakte.length ? `Jeder Pakt macht die Nacht gefährlicher. Dein Lohn: ${lohnText(pakte)} Sonnenstaub.` : 'Mach die Nacht gefährlicher, dann bringt dir jeder Lauf mehr Sonnenstaub.';
    r.append(...Object.entries(PAKTE).map(([id, P]) => { const an = pakte.includes(id), b = neu('button', an ? 'an' : ''); b.setAttribute('aria-pressed', an); b.append(neu('b', '', P.name), neu('em', '', lohnText([id])), neu('span', '', P.text)); b.onclick = () => this.setze({ pakte: an ? pakte.filter((x) => x !== id) : [...pakte, id] }); return b; }));
    $('.wahlfeld').replaceChildren(r);
  }
  setze(neues) { Object.assign(this.stand.wahl, neues); this.tu.geaendert(); this.zeige(); }

  /** Kachel mit dem Boden der Welt als Bild. */
  kachel(welt, oben, unten, offen, an, klick) {
    const b = neu('button', `kachel k-${WELTEN[welt].id}${an ? ' an' : ''}`); b.disabled = !offen; b.append(neu('b', '', oben), neu('span', '', unten)); b.onclick = klick; return b;
  }
  level() {
    const { wahl, beste } = this.stand, [arten, gast] = SCHAREN[wahl.nr], namen = [...arten, gast].filter(Boolean).map((typ) => GEGNER[typ].name);
    return [...NAECHTE.map((name, n) => {
      const r = neu('div', 'nacht'), l = LEVEL.filter((x) => x.nacht === n); r.append(neu('h4', '', name));
      r.append(...l.map((x) => { const offen = levelOffen(this.stand, x.nr); return this.kachel(x.welt, `${x.nr + 1}  ${WELTEN[x.welt].name}`, !offen ? `Erst Level ${x.nr} schaffen` : beste.level[x.nr] ? `Geschafft in ${fmtTime(beste.level[x.nr])}` : 'Offen', offen, wahl.nr === x.nr, () => this.setze({ nr: x.nr })); }));
      return r;
    }), neu('p', 'lauert', `In Level ${wahl.nr + 1} lauern ${namen.slice(0, -1).join(', ')} und ${namen.at(-1)}.`)];
  }
  welten() {
    const { wahl, beste } = this.stand, r = neu('div', 'nacht'), endlos = wahl.art === 'endlos';
    r.append(neu('h4', '', 'Ort'), ...WELTEN.map((w, i) => { const b = beste[wahl.art][i], offen = weltOffen(this.stand, i); return this.kachel(i, w.name, !offen ? `Erst Level ${i} schaffen` : b ? (endlos ? `Rekord: Welle ${b}` : `Kristall zu ${b} % gerettet`) : 'Noch kein Rekord', offen, wahl.welt === i, () => this.setze({ welt: i })); }));
    return r;
  }
  tag() {
    const t = tagesprobe(heute()), b = this.stand.beste.tag, d = neu('dl', 'regeln');
    d.append(neu('dt', '', WELTEN[t.welt].name), neu('dd', '', 'Der Ort von heute')); for (const id of t.regeln) d.append(neu('dt', '', REGELN[id].name), neu('dd', '', REGELN[id].text));
    return [d, neu('p', 'beste', b.datum === t.datum && b.zeit ? `Heute geschafft in ${fmtTime(b.zeit)}` : 'Heute noch nicht geschafft')];
  }
  bestzeit(art) { const B = this.stand.beste, z = B[art], alt = art === 'jagd' && B.jagdAlt; return neu('p', 'beste', `${z ? `Bestzeit: ${fmtTime(z)}` : 'Noch keine Bestzeit'}${alt ? `. Vor Version 1.6.0, als die Jagd leichter war: ${fmtTime(alt)}` : ''}${B.zugabe ? `. Längste Zugabe: ${fmtTime(B.zugabe)}` : ''}`); }
}

export class Team {
  /** tu: { gewechselt(heldId) } wenn ein anderer Platz oder Held gezeigt werden soll */
  constructor(stand, tu) { this.tu = tu; this.plaetze = [{ geraet: 'alles', held: stand.held }]; this.aktiv = 0; }

  get helden() { return this.plaetze.map((p) => p.held); }
  get geraete() { return this.plaetze.map((p) => p.geraet); }

  dazu(geraet) {
    const P = this.plaetze; if (P.length >= MAX_SPIELER || P.some((p) => p.geraet === geraet)) return;
    if (P.length === 1) P[0].geraet = 'maus'; // ab zwei Spielern braucht jeder sein eigenes Gerät
    const frei = geraet && geraet !== P[0].geraet ? geraet : geraete().find((g) => !P.some((p) => p.geraet === g)); if (!frei) return;
    P.push({ geraet: frei, held: HELDEN.find((h) => !P.some((p) => p.held === h.id)).id }); this.aktiv = P.length - 1; this.zeige();
  }
  weg(i) { this.plaetze.splice(i, 1); if (this.plaetze.length === 1) this.plaetze[0].geraet = 'alles'; this.aktiv = Math.min(this.aktiv, this.plaetze.length - 1); this.zeige(); }
  /** Nächstes freies Gerät für diesen Platz. */
  wechsle(i) { const alle = geraete(), jetzt = alle.indexOf(this.plaetze[i].geraet); for (let k = 1; k <= alle.length; k++) { const g = alle[(jetzt + k) % alle.length]; if (!this.plaetze.some((p, n) => n !== i && p.geraet === g)) { this.plaetze[i].geraet = g; break; } } this.zeige(); }
  held(id) { this.plaetze[this.aktiv].held = id; this.zeige(); }

  zeige() { mitFokus($('.team'), () => this.baue()); }
  baue() {
    const allein = this.plaetze.length === 1;
    const el = this.plaetze.map((p, i) => {
      const d = neu('div', i === this.aktiv ? 'platz an' : 'platz'), b = neu('button', 'wer'), kopf = neu('img'); d.style.setProperty('--held', SPIELERFARBEN[i]);
      kopf.src = `assets/bilder/kopf_${p.held}.png`; kopf.alt = ''; b.append(kopf, neu('span', '', `Spieler ${i + 1}`)); b.onclick = () => { this.aktiv = i; this.zeige(); };
      d.append(b); if (allein) return d;
      const g = neu('button', 'geraet', geraetName(p.geraet)); g.title = 'Anderes Gerät'; g.onclick = () => this.wechsle(i); d.append(g);
      if (i > 0) { const x = neu('button', 'weg', '×'); x.title = 'Entfernen'; x.onclick = () => this.weg(i); d.append(x); }
      return d;
    });
    if (this.plaetze.length < MAX_SPIELER && geraete().length > this.plaetze.length) { const b = neu('button', 'dazu', 'Mitspieler dazu'); b.onclick = () => this.dazu(); el.push(b); }
    const hinweis = allein ? 'Gemeinsam an einem PC: bis zu vier Spieler. Auf einem Gamepad einfach Y drücken.' : this.plaetze.some((p) => p.geraet === 'pfeile') ? 'Pfeiltasten: Umschalt rechts rollt, Punkt ist Q, Minus ist R.' : 'Wer fällt, schwebt als Geist weiter. Bleib bei ihm stehen, und er kehrt zurück.';
    $('.team').replaceChildren(...el, neu('p', '', hinweis)); this.tu.gewechselt(this.plaetze[this.aktiv].held);
  }
}
