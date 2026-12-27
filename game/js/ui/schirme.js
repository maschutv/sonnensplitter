// Menüs: Titel, Spielart, Heldenwahl, Sonnenschrein, Pause, Bilanz. Ruft nur `tu`-Funktionen von main.js auf.

import { HELDEN } from '../daten/helden.js';
import { FAEHIGKEITEN, DAUERHAFT } from '../daten/ausbau.js';
import { fmtTime } from '../core/util.js';
import { erzpreis, preis } from '../core/speicher.js';
import { MAX_SCHAERFE, SCHAERFE_WERT, WAFFEN, mitWaffe } from '../daten/waffen.js';
import { angriffssymbol } from './beschriftung.js';
import { LEVEL } from '../daten/modi.js';
import { setzeSymbol, neu, punkte, mitFokus } from './symbole.js';
import { Kartenwahl } from './kartenwahl.js';
import { Baumansicht } from './baum.js';
import { Modiwahl, Team, modusName } from './spielwahl.js';
import { zeigeErfolge } from './erfolge.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const QUELLE = { q: (h) => h.q.name, r: (h) => h.r.name, held: (h) => h.angriff.name, gift: () => 'Gift', brand: () => 'Brand', sonst: () => 'Sonstiges', relikt: () => 'Relikte', hagel: () => 'Sternhagel', stern: () => 'Sternschnuppen', begleiter: () => 'Begleiter' };
const quellenName = (id, h) => QUELLE[id]?.(h) ?? FAEHIGKEITEN[id]?.name ?? id;

export class Schirme {
  constructor(stand, tu) {
    this.stand = stand; this.tu = tu; this.jetzt = 'laden'; this.vorher = 'titel'; this.wahl = new Kartenwahl($('#wahl .haende')); this.baum = new Baumansicht(); this.modi = new Modiwahl(stand, { geaendert: () => { tu.sichere(); tu.klang('klick'); } }); this.team = new Team(stand, { gewechselt: (id) => this.heldentafel(id) });
    document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.zu) this.oeffne(b.dataset.zu); else if (b.classList.contains('zurueck')) this.oeffne(this.vorher); });
    $('#los').onclick = () => tu.starte(); $('#beenden').onclick = () => window.close(); $('#weiter').onclick = () => tu.weiter(); $('#aufgeben').onclick = () => tu.aufgeben(); $('#heim').onclick = () => tu.heim(); $('#nochmal').onclick = () => tu.starte(); $('#zumraum').onclick = () => tu.zumRaum(); $('#naechstes').onclick = () => { stand.wahl.nr = this.frei; tu.starte(); };
    const o = stand.optionen, stelle = () => { Object.assign(o, { musik: +$('#o-musik').value, klang: +$('#o-klang').value, guete: $('#o-guete').value, wackeln: $('#o-wackeln').checked, zahlen: $('#o-zahlen').checked, effekte: +$('#o-effekte').value }); tu.optionen(); };
    $('#o-effekte').value = o.effekte; $('#o-musik').value = o.musik; $('#o-klang').value = o.klang; $('#o-guete').value = o.guete; $('#o-wackeln').checked = o.wackeln; $('#o-zahlen').checked = o.zahlen; for (const i of $$('.regler input:not(#o-vollbild), .regler select')) i.addEventListener('input', stelle);
    $('#o-vollbild').addEventListener('input', (e) => tu.vollbild(e.target.checked)); $('#vollbild').onclick = () => tu.vollbild(!stand.optionen.vollbild); this.vollbild(o.vollbild);
  }

  /** Zeigt an, ob das Spiel gerade im Vollbild läuft. */
  vollbild(an) { $('#o-vollbild').checked = an; $('#vollbild').textContent = an ? 'Fenstermodus' : 'Vollbild'; }

  /** Öffnet einen Bildschirm; null = nur das Spiel. */
  oeffne(id) {
    if (['titel', 'helden', 'pause', 'raum'].includes(this.jetzt)) this.vorher = this.jetzt;
    this.jetzt = id; for (const s of $$('.schirm')) s.classList.toggle('offen', s.id === id);
    if (id === 'titel') this.titel(); if (id === 'modi') this.spielarten(); if (id === 'erfolge') zeigeErfolge(this.stand); if (id === 'helden') this.helden(); if (id === 'werkstatt') { this.schrein = HELDEN.find((h) => h.id === this.stand.held); this.werkstatt(); } if (id === 'baum') this.baum.zeige(this.vorher === 'pause' ? this.lauf : null, this.team.plaetze[this.team.aktiv].held); if (id) this.tu.klang('klick');
    this.tu.schirm(id);
  }

  /** Wer eine Online-Gruppe leitet, wählt hier für alle und kehrt in den Raum zurück. */
  spielarten() {
    const online = this.tu.raum() === 'gastgeber', [zurueck, weiter] = document.querySelectorAll('#modi .fuss button');
    zurueck.hidden = online; weiter.dataset.zu = online ? 'raum' : 'helden'; weiter.textContent = online ? 'Übernehmen' : 'Helden wählen'; this.modi.zeige();
  }

  titel() {
    const { level, beste, rekord } = this.stand, welle = Math.max(...beste.endlos);
    $('#rekord').textContent = rekord.kills ? [`${level} von ${LEVEL.length} Leveln geschafft`, welle ? `Endlose Nacht bis Welle ${welle}` : '', rekord.siege ? `Sonne gerettet: ${rekord.siege}×` : ''].filter(Boolean).join('. ') : '';
  }

  helden() {
    $('#helden .wohin').textContent = modusName(this.modi.modus());
    $('.heldenreihe').replaceChildren(...HELDEN.map((h) => { const b = neu('button'), i = neu('img'); b.dataset.held = h.id; b.style.setProperty('--held', h.farbe); i.src = `assets/bilder/kopf_${h.id}.png`; i.alt = ''; b.append(i, neu('span', '', h.name.split(' ')[0])); b.onclick = () => { this.team.held(h.id); this.tu.klang('klick'); }; return b; }));
    this.team.zeige();
  }
  heldentafel(id) {
    const s = this.stand.schrein[id], h = mitWaffe(HELDEN.find((q) => q.id === id), s.waffe), t = $('.heldentafel'); $('#helden').style.setProperty('--held', h.farbe); if (this.team.aktiv === 0) this.stand.held = id;
    t.querySelector('.rolle').textContent = h.rolle; t.querySelector('h2').textContent = h.name; t.querySelector('.text').textContent = h.text;
    t.querySelector('.sterne').replaceChildren(...Object.entries(h.sterne).flatMap(([k, n]) => { const d = neu('div'); for (let i = 0; i < 5; i++) d.append(neu('i', i < n ? 'an' : '')); return [neu('span', '', k), d]; }));
    t.querySelector('.koennen').replaceChildren(...['angriff', 'q', 'r'].map((k) => { const li = neu('li'), d = neu('div'); d.append(neu('b', '', h[k].name + (k === 'q' ? ' (Q)' : k === 'r' ? ' (R)' : '')), neu('span', '', h[k].text)); li.append(setzeSymbol(neu('div'), ...(k === 'angriff' ? angriffssymbol(h) : [k, id])), d); return li; }));
    mitFokus(t.querySelector('.waffenwahl'), () => t.querySelector('.waffenwahl').replaceChildren(...WAFFEN[id].map((w, nr) => { const da = s.waffen[nr] > 0, b = neu('button', nr === s.waffe ? 'an' : ''); b.disabled = !da; b.title = da ? w.name : `${w.waffe}: im Sonnenschrein für ${erzpreis(0)} Sternerz schmieden`; b.append(setzeSymbol(neu('div'), 'waffe', `${id}.${nr}`), neu('span', '', w.waffe)); b.onclick = () => { this.tu.trage(id, nr); this.heldentafel(id); }; return b; })));
    for (const b of $$('.heldenreihe button')) b.classList.toggle('an', b.dataset.held === id);
    this.tu.vorschau(h);
  }

  werkstatt() { mitFokus($('#werkstatt .reiter'), () => this.schreinReiter()); mitFokus($('.regal'), () => this.regal()); mitFokus($('.waffenregal'), () => this.waffenregal()); }
  schreinReiter() {
    $('#werkstatt .reiter').replaceChildren(...HELDEN.map((h) => { const b = neu('button', h === this.schrein ? 'an' : '', `${h.name.split(' ')[0]}  ${this.stand.schrein[h.id].staub.toLocaleString('de-DE')}`); b.style.setProperty('--held', h.farbe); b.onclick = () => { this.schrein = h; this.tu.klang('klick'); this.werkstatt(); }; return b; }));
  }
  /** Drei Waffen je Held: schmieden, in die Hand nehmen und schärfen. Bezahlt wird mit Sternerz. */
  waffenregal() {
    const held = this.schrein, s = this.stand.schrein[held.id];
    $('.waffenregal').replaceChildren(...WAFFEN[held.id].map((w, nr) => {
      const stufe = s.waffen[nr], p = erzpreis(stufe), an = nr === s.waffe, d = neu('div', ['waffe', an && 'an', !stufe && 'fehlt'].filter(Boolean).join(' ')), text = neu('div'), knoepfe = neu('nav');
      text.append(neu('b', '', w.waffe), neu('span', '', w.text)); if (stufe) text.append(neu('small', '', stufe > 1 ? `Schärfe ${stufe - 1}: +${Math.round((stufe - 1) * SCHAERFE_WERT * 100)} % Schaden` : 'Noch nicht geschärft'), punkte(stufe - 1, MAX_SCHAERFE));
      if (stufe) { const t = neu('button', an ? 'an' : '', an ? 'In der Hand' : 'Tragen'); t.disabled = an; t.onclick = () => { this.tu.trage(held.id, nr); this.werkstatt(); }; knoepfe.append(t); }
      const k = neu('button', 'preis', !stufe ? `Schmieden: ${p} Sternerz` : p ? `Schärfen: ${p} Sternerz` : 'Ganz scharf'); k.disabled = !p || p > s.erz; k.onclick = () => { this.tu.schmiede(held.id, nr); this.werkstatt(); }; knoepfe.append(k);
      d.append(setzeSymbol(neu('div'), 'waffe', `${held.id}.${nr}`), text, knoepfe); return d;
    }));
  }
  regal() {
    const held = this.schrein, { staub, erz, gekauft } = this.stand.schrein[held.id], z = (n) => n.toLocaleString('de-DE');
    $('#werkstatt header p').textContent = `${held.name.split(' ')[0]} hat ${z(staub)} Sonnenstaub und ${z(erz)} Sternerz. Jeder Held sammelt für sich. Sternerz steckt in leuchtenden Adern, in Alphawesen und in jedem Nachtfürsten.`;
    $('.regal').replaceChildren(...Object.entries(DAUERHAFT).map(([id, d]) => { const st = gekauft[id] || 0, voll = st >= d.max, p = preis(id, st), b = neu('button'); b.disabled = voll || p > staub; b.append(neu('b', '', d.name), neu('span', '', d.text + ' je Stufe'), punkte(st, d.max), neu('span', 'preis', voll ? 'Voll ausgebaut' : `${p} Sonnenstaub`)); b.onclick = () => { this.tu.kaufe(held.id, id); this.werkstatt(); }; return b; }));
  }

  // ---------------------------------------------------------------- Bedienung ohne Maus
  /** Bewegt die Markierung zum nächsten Knopf in dieser Richtung. */
  fokus(dx, dy) {
    const alle = $$('.schirm.offen button:not(:disabled), .schirm.offen input, .schirm.offen select').filter((e) => e.offsetParent), a = document.activeElement;
    if (!alle.includes(a)) return ($('.schirm.offen .an:not(div), .schirm.offen .haupt') ?? alle[0])?.focus();
    const m = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [ax, ay] = m(a); let best = null, bd = Infinity;
    for (const e of alle) { if (e === a) continue; const [x, y] = m(e), vor = (x - ax) * dx + (y - ay) * dy, quer = Math.abs((x - ax) * dy) + Math.abs((y - ay) * dx), d = vor + quer * 2.5; if (vor > 4 && d < bd) { bd = d; best = e; } }
    best?.focus();
  }
  druecke() { const a = document.activeElement; if (a?.closest?.('.schirm.offen')) a.click(); else this.fokus(0, 0); }
  zurueck() {
    if (this.jetzt === 'modi' && this.tu.raum()) return this.oeffne('raum');
    $('.schirm.offen .fuss [data-zu="titel"], .schirm.offen .fuss [data-zu="modi"], .schirm.offen .fuss .zurueck')?.click();
  }

  // ---------------------------------------------------------------- Zahlen
  zahlen(paare) { const d = neu('div', 'zahlen'); for (const [a, b] of paare) d.append(neu('span', '', a), neu('b', '', b)); return d; }
  quellen(G) {
    const d = neu('div', 'quellen'), l = Object.entries(G.quellen).sort((a, b) => b[1] - a[1]).slice(0, 7);
    for (const [id, w] of l) { const b = neu('div', 'balken'), i = neu('i', 'voll'); i.style.transform = `scaleX(${w / l[0][1]})`; b.append(i); d.append(neu('span', '', quellenName(id, G.held)), b, neu('b', '', `${Math.round((w / Math.max(1, G.schaden)) * 100)} %`)); }
    return d;
  }
  /** Anteil jedes Spielers am Schaden (nur im Koop). Online kennt ihn der Gast erst am Ende. */
  anteile(G) { return G.schaden <= 0 ? [] : G.spieler.map((s) => [`Schaden ${s.name}`, `${Math.round((s.schaden / Math.max(1, G.schaden)) * 100)} %`]); }
  /** online: { wer, darf, gastgeber }; wer = Name dessen, der angehalten hat ('' = man selbst) */
  pause(G, online = null) {
    this.lauf = G; $('#pause header p').textContent = online?.wer ? `${online.wer} hat angehalten.${online.darf ? '' : ' Weiter geht es, sobald die Pause dort endet.'}` : online ? 'Das Spiel steht für alle.' : ''; $('#weiter').disabled = !!online && !online.darf; $('#aufgeben').textContent = online && !online.gastgeber ? 'Gruppe verlassen' : 'Lauf beenden';
    const S = G.stats, pr = (v) => `${Math.round(v * 100)} %`, koop = G.spieler.length > 1;
    $('.werte').replaceChildren(this.zahlen(koop ? [...this.anteile(G), ['Stufe', G.p.stufe], ['Zeit', fmtTime(G.zeit)], ['Besiegt', G.kills.toLocaleString('de-DE')]] : [['Schaden', pr(S.dmg)], ['Abklingzeit', pr(S.cd)], ['Fläche', pr(S.area)], ['Kritisch', pr(S.crit)], ['Lauftempo', pr(S.speed)], ['Rüstung', S.armor], ['Heilung je Sekunde', S.regen.toFixed(1)], ['Reichweite', pr(S.magnet)]]), this.quellen(G)); this.oeffne('pause');
  }
  /** e: Rückgabe von verbuche(); online: { gastgeber } */
  ende(G, sieg, abgebrochen, e, online = null) {
    const m = G.modus, wer = G.spieler.length > 1 ? 'Ihr fallt' : `${G.held.name} fällt`, endlos = m.art === 'endlos';
    const titel = sieg ? { level: `Level ${m.nr + 1} geschafft`, reise: 'Die Sonne brennt wieder', jagd: 'Alle Fürsten erlegt', titan: 'Drei Titanen erlegt', wacht: 'Der Kristall leuchtet weiter', tag: 'Tagesprobe bestanden' }[m.art] : endlos ? `Welle ${G.welle}` : abgebrochen ? 'Lauf beendet' : m.art === 'wacht' && G.stein.hp <= 0 ? 'Der Kristall ist zerbrochen' : 'Das Licht erlischt';
    const text = [sieg ? (e.frei !== null ? `Level ${e.frei + 1} ist jetzt offen.` : m.art === 'level' && this.stand.level >= LEVEL.length ? 'Alle neun Level sind geschafft.' : G.zugabe ? 'Der Sieg war schon sicher.' : '') : abgebrochen ? '' : endlos ? `${wer} in der Endlosen Nacht.` : `${wer}. Der Sonnenstaub bleibt.`, e.bestwert ? 'Neuer Bestwert!' : '', online && !online.gastgeber ? 'Der Gastgeber entscheidet, wie es weitergeht.' : ''].filter(Boolean).join(' ');
    $('#ende h2').textContent = titel; $('#ende header p').textContent = text;
    this.frei = m.art === 'level' && sieg && m.nr + 1 < LEVEL.length ? m.nr + 1 : null; const gast = !!online && !online.gastgeber; $('#nochmal').hidden = gast; $('#zumraum').hidden = !online?.gastgeber; $('#heim').textContent = online ? 'Gruppe verlassen' : 'Zum Titel'; $('#naechstes').hidden = gast || this.frei === null; $('#nochmal').classList.toggle('haupt', this.frei === null);
    const wert = G.stein ? [['Kristall', `${Math.ceil((G.stein.hp / G.stein.maxHp) * 100)} %`]] : endlos ? [['Welle', G.welle]] : G.zugabe ? [['Gesiegt nach', fmtTime(G.siegZeit)], ['Zugabe', fmtTime(G.zugabe.t)]] : [];
    const erz = e.erz ? [[G.spieler.length > 1 && !G.frei ? 'Sternerz je Held' : 'Sternerz', `+${e.erz}`]] : [];
    $('.bilanz').replaceChildren(this.zahlen([...wert, ['Zeit', fmtTime(G.zeit)], ['Stufe', G.p.stufe], ['Besiegt', G.kills.toLocaleString('de-DE')], ['Längster Rausch', G.rausch.best], ...(G.spieler.length > 1 ? this.anteile(G) : [['Schaden', Math.round(G.schaden).toLocaleString('de-DE')]]), [G.spieler.length > 1 && !G.frei ? 'Sonnenstaub je Held' : `Sonnenstaub für ${G.ich.held.name.split(' ')[0]}`, `+${e.staub}`], ...(m.pakte?.length ? [['Davon durch Nachtpakte', `+${e.staub - G.staub}`]] : []), ...erz]), this.quellen(G)); this.oeffne('ende');
  }
}
