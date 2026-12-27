// Der Fertigkeitenbaum als Übersicht: aus der Heldenwahl (alles, was der Held lernen kann) und aus der Pause (was schon gelernt ist).

import { EVO_AB } from '../spiel/aufstieg.js';
import { BAUM, WEG_AB } from '../daten/baum.js';
import { HELDEN } from '../daten/helden.js';
import { BUENDE, BUND_AB, buendeVon } from '../daten/buende.js';
import { FAEHIGKEITEN, MAX_STUFE } from '../daten/ausbau.js';
import { SPIELERFARBEN } from '../grafik/darstellung.js';
import { beschrifte, beschrifteWeg, beschrifteEvo, beschrifteBund } from './beschriftung.js';
import { setzeSymbol, neu, punkte, mitFokus } from './symbole.js';

const $ = (s) => document.querySelector(s);
const LEER = { faehigkeiten: { held: 1, q: 1, r: 1 }, wege: {}, passive: {}, evo: {}, bund: {} };

export class Baumansicht {
  /** Vor dem Lauf: Helden zum Durchblättern. Im Lauf: ein Reiter je Spieler. */
  zeige(G, heldId) {
    this.reiter = G ? G.spieler.map((s) => ({ held: s.held, stand: s, farbe: G.spieler.length > 1 ? SPIELERFARBEN[s.nr] : s.held.farbe })) : HELDEN.map((held) => ({ held, stand: LEER, farbe: held.farbe }));
    this.lauf = !!G; this.i = G ? 0 : Math.max(0, HELDEN.findIndex((h) => h.id === heldId)); this.baue();
  }

  baue() { mitFokus($('#baum .reiter'), () => this.reiterzeile()); this.tafel(); }
  reiterzeile() {
    const z = $('#baum .reiter'); z.hidden = this.reiter.length < 2;
    z.replaceChildren(...this.reiter.map((r, i) => { const b = neu('button', i === this.i ? 'an' : '', r.held.name.split(' ')[0]); b.style.setProperty('--held', r.farbe); b.onclick = () => { this.i = i; this.baue(); }; return b; }));
  }

  tafel() {
    const { held, stand, farbe } = this.reiter[this.i], B = BAUM[held.id]; this.held = held; this.stand = stand; $('#baum').style.setProperty('--held', farbe);
    $('#baum h2').textContent = held.name;
    $('#baum header p').textContent = this.lauf ? 'Was du in diesem Lauf gelernt hast. Blasses fehlt noch.' : `Jede Karte beim Aufstieg stammt aus diesem Baum. Q und R gabeln sich ab Stufe ${WEG_AB}: Du wählst einen von zwei Wegen.`;
    const stamm = neu('div', 'stamm'), krone = neu('div', 'krone'), buende = neu('div', 'buende'), wurzel = neu('div', 'wurzel');
    stamm.append(this.ast('held', [this.evo('held', `ab Heldenstufe ${EVO_AB}`)]), ...['q', 'r'].map((a) => this.ast(a, ['a', 'b'].map((w) => this.weg(a, w)))));
    krone.append(...B.faehigkeiten.map((id) => { const p = FAEHIGKEITEN[id].passiv; return this.ast(id, [this.evo(id, `mit ${beschrifte(held, p).name}`, !!stand.passive[p])]); }));
    buende.append(...buendeVon(held.id).map((id) => { const b = beschrifteBund(id), d = this.knoten(b, `Bündnis ${b.name}`, b.text, !!stand.bund[id]); d.lastChild.append(neu('small', BUENDE[id].paar.every((f) => stand.faehigkeiten[f] >= BUND_AB) ? 'da' : '', `${BUENDE[id].paar.map((f) => FAEHIGKEITEN[f].name).join(' und ')}, beide Stufe ${BUND_AB}`)); return d; }));
    wurzel.append(...B.passive.map((id) => { const b = beschrifte(held, id), n = stand.passive[id] || 0, d = this.knoten(b, b.name, b.text, n > 0); if (this.lauf) d.lastChild.append(punkte(n, MAX_STUFE)); return d; }));
    $('#baum .aeste').replaceChildren(stamm, krone, buende, wurzel);
  }

  knoten(b, name, text, an, klasse = '') {
    const d = neu('div', `knoten ${klasse}${an || !this.lauf ? '' : ' blass'}`), t = neu('div'); d.style.setProperty('--k', b.farbe);
    t.append(neu('b', '', name), neu('span', '', text)); d.append(setzeSymbol(neu('div'), ...b.symbol), t); return d;
  }
  /** Eine Fähigkeit mit dem, was am Ende ihres Astes hängt. */
  ast(id, enden) {
    const b = beschrifte(this.held, id), n = this.stand.faehigkeiten[id] || 0, d = neu('div', 'ast'), k = this.knoten(b, b.taste ? `${b.name} (${b.taste})` : b.name, b.text, n > 0);
    if (this.lauf) k.lastChild.append(punkte(n, MAX_STUFE)); d.append(k, ...enden); return d;
  }
  weg(ast, w) { const b = beschrifteWeg(this.held, ast, w), d = this.knoten(b, b.name, b.text, this.stand.wege[ast] === w, 'ende'); d.classList.toggle('verbaut', !!this.stand.wege[ast] && this.stand.wege[ast] !== w); return d; }
  evo(id, wodurch, bereit = false) {
    const b = beschrifte(this.held, id), e = beschrifteEvo(this.held, id), d = this.knoten({ ...b, farbe: '#ffc23a' }, e.name, e.text, !!this.stand.evo[id], 'ende evo');
    d.lastChild.append(neu('small', bereit ? 'da' : '', `Stufe ${MAX_STUFE} ${wodurch}`)); return d;
  }
}
