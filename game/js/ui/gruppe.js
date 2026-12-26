// Kleine Tafeln der Gruppe: am gemeinsamen Bildschirm für alle, online nur für die anderen.

import { SPIELERFARBEN } from '../grafik/darstellung.js';
import { setzeSymbol, neu } from './symbole.js';

export class Gruppe {
  constructor(feld) { this.feld = feld; this.tafeln = []; }

  starte(G) {
    this.tafeln = G.spieler.length < 2 ? [] : G.spieler.filter((s) => !G.frei || s !== G.ich).map((s) => {
      const el = neu('div', 'tafel'), kopf = neu('img'), mitte = neu('div'), leiste = neu('div', 'balken leben'), nach = neu('i', 'nach'), voll = neu('i', 'voll'), zahl = neu('span'), rollen = neu('div', 'rollen');
      el.style.setProperty('--held', SPIELERFARBEN[s.nr]); kopf.src = `assets/bilder/kopf_${s.held.id}.png`; kopf.alt = ''; leiste.append(nach, voll, zahl); mitte.append(neu('b', '', s.name), leiste, rollen);
      const taste = (art) => { const t = neu('div', 'taste'); t.append(setzeSymbol(neu('div'), art, s.held.id), neu('i')); return t; }, q = taste('q'), r = taste('r');
      el.append(kopf, mitte, q, r); return { s, el, voll, nach, zahl, rollen, q, r, alt: {} };
    });
    this.feld.replaceChildren(...this.tafeln.map((t) => t.el));
  }

  zeige() {
    for (const t of this.tafeln) {
      const { s } = t, p = s.p, setze = (k, wert, fn) => { if (t.alt[k] !== wert) { t.alt[k] = wert; fn(wert); } };
      const anteil = Math.round((p.unten ? p.rettung : Math.max(0, p.hp / s.stats.hp)) * 200) / 200;
      setze('leben', anteil, (v) => { t.voll.style.transform = t.nach.style.transform = `scaleX(${v})`; });
      setze('weg', s.weg, (v) => t.el.classList.toggle('weg', v)); if (s.weg) { setze('text', 'gegangen', (v) => { t.zahl.textContent = v; }); continue; }
      setze('waehlt', s.waehlt, (v) => t.el.classList.toggle('waehlt', v)); setze('text', p.unten ? 'Aufhelfen!' : s.waehlt ? 'Wählt Karten' : `${Math.ceil(p.hp)} / ${s.stats.hp}`, (v) => { t.zahl.textContent = v; });
      setze('unten', p.unten, (v) => t.el.classList.toggle('unten', v)); setze('knapp', !p.unten && anteil < 0.3, (v) => t.el.classList.toggle('knapp', v));
      setze('rollen', `${p.rollen}/${s.stats.dash}`, () => t.rollen.replaceChildren(...Array.from({ length: s.stats.dash }, (_, i) => neu('i', i < p.rollen ? 'an' : ''))));
      setze('q', Math.round((p.qCd > 0 ? 1 - p.qCd / (p.qMax || 1) : 1) * 40) / 40, (v) => { t.q.style.setProperty('--v', v); t.q.classList.toggle('bereit', v >= 1); });
      setze('r', Math.round((p.rAktiv > 0 ? p.rAktiv / p.rMax : p.ult / 100) * 40) / 40, (v) => t.r.style.setProperty('--v', v)); setze('rb', p.ult >= 100, (v) => t.r.classList.toggle('bereit', v));
    }
  }
}
