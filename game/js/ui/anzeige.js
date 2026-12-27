// Anzeige während des Spiels. Schreibt nur ins DOM, wenn sich ein Wert geändert hat.

import { TAU, fmtTime } from '../core/util.js';
import { BOSSE } from '../daten/gegner.js';
import { LOHN } from '../daten/titanen.js';
import { ablauf } from '../spiel/modi.js';
import { SPIELERFARBEN } from '../grafik/darstellung.js';
import { Gruppe } from './gruppe.js';
import { Wegweiser } from './wegweiser.js';
import { ziele } from '../spiel/ziele.js';
import { AUFTRAEGE } from '../daten/auftraege.js';
import { ALPHAS } from '../daten/alphas.js';
import { KRAEFTE } from '../daten/kraefte.js';
import { BEGLEITER, TIER_MAX, reife } from '../daten/begleiter.js';
import { xpFuer } from '../spiel/aufstieg.js';
import { rollLadezeit } from '../spiel/held.js';
import { flussMitte, RADIUS } from '../spiel/gelaende.js';
import { blick } from '../spiel/spieler.js';
import { beschrifte, STAMM } from './beschriftung.js';
import { setzeSymbol, neu } from './symbole.js';

const $ = (s) => document.querySelector(s);
const KLEIN = 170, GROSS = 480, MITTE = { x: 0, y: 0 }; // Kantenlänge der Karte in Pixeln

export class Anzeige {
  constructor() {
    this.alt = {}; this.e = {};
    for (const [k, s] of Object.entries({ hud: '#hud', xp: '#xpleiste i', stufe: '#stufe b', uhr: '#uhr', welt: '#weltname', boss: '#boss', bossName: '#boss b', bossTitel: '#boss span', bossVoll: '#boss .voll', bossNach: '#boss .nach', kills: '#kills', staub: '#staub', rausch: '#rausch', rauschZahl: '#rausch b', ansage: '#ansage', karte: '#weltkarte', leben: '.leben', lebenVoll: '.leben .voll', lebenNach: '.leben .nach', lebenText: '.leben span', rollen: '#rollen', stein: '#kristall', steinVoll: '#kristall .voll', steinNach: '#kristall .nach', q: '#t-q', qZahl: '#t-q em', r: '#t-r', plan: '#karte', kopf: '#kopf', faehig: '#faehigkeiten', passiv: '#passive', relikte: '#relikte', auftrag: '#auftrag', aName: '#auftrag b', aZeit: '#auftrag em', aText: '#auftrag span', aVoll: '#auftrag .voll', kraft: '#kraft', kName: '#kraft b', kText: '#kraft span', kVoll: '#kraft .voll', tier: '#tier', tVoll: '#tier .voll', erz: '#erz', erzZeile: '#erzzeile', jagd: '#jagd', jName: '#jagd b', jText: '#jagd span', jVoll: '#jagd .voll' })) this.e[k] = $(s);
    this.k = this.e.plan.getContext('2d'); this.kTakt = 0; this.gruppe = new Gruppe($('#gruppe')); this.weg = new Wegweiser($('#wegweiser'));
  }

  setze(k, wert, fn) { if (this.alt[k] !== wert) { this.alt[k] = wert; fn(wert); } }
  text(k, wert) { this.setze(k, wert, (v) => { this.e[k].textContent = v; }); }
  balken(k, anteil) { this.setze(k, Math.round(Math.max(0, Math.min(1, anteil)) * 500) / 500, (v) => { this.e[k].style.transform = `scaleX(${v})`; }); }

  starte(G) {
    this.alt = {}; this.karte(false); this.weg.leere(); this.e.hud.hidden = false; this.versteckt(false); this.e.kopf.src = `assets/bilder/kopf_${G.held.id}.png`; this.e.hud.style.setProperty('--held', G.held.farbe); this.e.ansage.replaceChildren(); this.e.hud.classList.toggle('koop', G.spieler.length > 1 && !G.frei); this.e.hud.classList.toggle('online', G.frei); this.e.stein.hidden = !G.stein; this.gruppe.starte(G);
    this.ausbau(G);
  }
  versteckt(v) { this.e.hud.classList.toggle('weg', v); } // unsichtbar statt entfernt: laufende Animationen beginnen nicht von vorn

  ausbau(G) {
    const zeile = (ziel, liste) => ziel.replaceChildren(...Object.entries(liste).map(([id, st]) => { const p = neu('div', G.evo[id] ? 'platz evo' : 'platz'); p.append(setzeSymbol(neu('div'), ...beschrifte(G.held, id).symbol), neu('b', '', G.evo[id] ? '★' : st)); return p; }));
    const eigene = Object.fromEntries(Object.entries(G.faehigkeiten).filter(([id]) => id === 'held' || !STAMM.includes(id))); // Q und R zeigen ihre Stufe an der Taste
    zeile(this.e.faehig, eigene); zeile(this.e.passiv, G.passive);
    const rund = (art) => (id) => { const p = neu('div', 'platz'); p.append(setzeSymbol(neu('div'), art, id)); return p; };
    this.e.relikte.replaceChildren(...Object.keys(G.ich.bund).map(rund('bund')), ...Object.keys(G.ich.relikte).map(rund('relikt')));
    for (const ast of ['q', 'r']) { const el = this.e[ast]; el.querySelector('b').textContent = G.faehigkeiten[ast]; const w = G.wege[ast]; setzeSymbol(el.querySelector('.symbol'), ...(w ? ['weg', `${G.held.id}.${ast}.${w}`] : [ast, G.held.id])); }
  }

  rufe(text, art) { const d = neu('div', art, text); this.e.ansage.append(d); while (this.e.ansage.children.length > 3) this.e.ansage.firstChild.remove(); d.addEventListener('animationend', () => d.remove()); }

  ereignisse(G) {
    for (const e of G.ev) {
      if (e.t === 'ansage') this.rufe(e.text, e.art);
      else if (e.t === 'rausch') this.rufe(`${e.n} in Folge`, 'rausch');
      else if (e.t === 'gefallen') this.geist(G, e.nr);
      else if (e.t === 'waechst') this.gewachsen(G, e);
      else if (e.t === 'wut') this.rufe(`${G.boss?.name ?? 'Der Fürst'} rast vor Wut`, 'gefahr');
      else if (e.t === 'boss') this.weltkarte(BOSSE[G.boss?.typ]?.titan ? 'Titan' : 'Nachtfürst', e.name, e.titel);
      else if (e.t === 'bossTot') this.weltkarte('Besiegt', e.name, e.tor ? (G.riss ? 'Heim durchs Sonnentor, oder weiterkämpfen im Nachtriss?' : 'Ein Sonnentor öffnet sich.') : 'Die Nacht hält den Atem an.');
      else if (e.t === 'welt') this.weltkarte(e.kopf, e.name, e.text);
    }
  }
  /** Im Mehrspieler geht es nach einem Sturz als Geist weiter. */
  geist(G, nr) { if (G.spieler.length < 2 || G.ergebnis) return; const s = G.spieler.find((q) => q.nr === nr); if (s === G.ich && G.frei) this.rufe('Du bist ein Geist: Schwebe zu deinen Freunden', 'gefahr'); else if (s) this.rufe(`${s.name} ist ein Geist und braucht Hilfe`, 'gefahr'); }
  gewachsen(G, { nr, art, stufe }) { if (stufe > 1 && (!G.frei || nr === G.ich.nr)) this.rufe(`${BEGLEITER[art].name} wächst: ${BEGLEITER[art].wuchs[stufe - 2]}`, 'altar'); }
  /** Ortskarte noch einmal zeigen, wenn die Kartenwahl sie verdeckt hat. */
  erinnere() { if (this.ort) this.weltkarte(...this.ort); }
  weltkarte(a, b, c) { this.ort = [a, b, c]; const k = this.e.karte, n = k.cloneNode(true); n.hidden = false; n.children[0].textContent = a; n.children[1].textContent = b; n.children[2].textContent = c; n.addEventListener('animationend', () => { n.hidden = true; }); k.replaceWith(n); this.e.karte = n; }

  zeige(G, dt, buehne) {
    const p = G.p, S = G.stats, e = this.e;
    this.ereignisse(G);
    this.balken('xp', G.xp / xpFuer(p.stufe)); this.text('stufe', p.stufe); this.text('kills', G.kills.toLocaleString('de-DE')); this.text('staub', G.staub); this.text('welt', G.welt.name);
    this.text('erz', G.erz); this.setze('erzDa', G.erz > 0, (v) => { e.erzZeile.hidden = !v; });
    this.text('uhr', G.zugabe ? `Zugabe ${fmtTime(G.zugabe.t)}` : ablauf(G).uhr(G)); this.jagd(G); this.gruppe.zeige();
    if (G.stein) { const k = G.stein.hp / G.stein.maxHp; this.balken('steinVoll', k); this.balken('steinNach', k); this.setze('steinNot', k < 0.35, (v) => e.stein.classList.toggle('knapp', v)); }
    const l = p.hp / S.hp; this.balken('lebenVoll', l); this.balken('lebenNach', l); this.text('lebenText', `${Math.ceil(p.hp)} / ${S.hp}`); this.setze('knapp', l < 0.3, (v) => e.leben.classList.toggle('knapp', v));
    this.setze('bossDa', G.boss, (b) => { e.boss.hidden = !b; if (b) { e.bossName.textContent = b.name; e.bossTitel.textContent = b.titel; } }); if (G.boss) { this.balken('bossVoll', G.boss.hp / G.boss.maxHp); this.balken('bossNach', G.boss.hp / G.boss.maxHp); }
    this.setze('rauschDa', G.rausch.n >= 15, (v) => { e.rausch.hidden = !v; }); if (G.rausch.n >= 15) this.text('rauschZahl', G.rausch.n);
    this.setze('rollenMax', S.dash, (n) => e.rollen.replaceChildren(...Array.from({ length: n }, () => neu('i'))));
    [...e.rollen.children].forEach((q, i) => this.setze('rolle' + i, i < p.rollen ? 1 : i === p.rollen ? Math.round((p.rollLaden / rollLadezeit) * 20) / 20 : 0, (v) => q.style.setProperty('--v', v)));
    const q = p.qCd > 0 ? 1 - p.qCd / (p.qMax || 1) : 1; this.setze('qv', Math.round(q * 60) / 60, (v) => { e.q.style.setProperty('--v', v); e.q.classList.toggle('bereit', v >= 1); }); this.text('qZahl', p.qCd > 0 ? Math.ceil(p.qCd) : '');
    const r = p.rAktiv > 0 ? p.rAktiv / p.rMax : p.ult / 100; this.setze('rv', Math.round(r * 60) / 60, (v) => { e.r.style.setProperty('--v', v); }); this.setze('rb', p.ult >= 100, (v) => e.r.classList.toggle('bereit', v));
    this.auftrag(G.auftrag); this.kraft(G); this.tier(G.ich.begleiter);
    const wohin = ziele(G); this.weg.zeige(G, wohin, buehne);
    if ((this.kTakt -= dt) <= 0) { this.kTakt = 0.05; this.plan(G, wohin); }
  }

  /** Sternenkraft mit Restzeit; am gemeinsamen Bildschirm die der ersten Figur, die eine hat. */
  kraft(G) {
    const k = (G.frei ? G.ich : G.spieler.find((s) => s.kraft))?.kraft; this.setze('kraftArt', k?.art ?? 0, (art) => { this.e.kraft.hidden = !art; if (!art) return; const K = KRAEFTE[art]; this.e.kName.textContent = K.name; this.e.kText.textContent = K.text; this.e.kraft.style.setProperty('--weg', K.farbe); });
    if (k) { const anteil = k.t / KRAEFTE[k.art].dauer; this.balken('kVoll', anteil); this.setze('kKnapp', anteil < 0.25, (v) => this.e.kraft.classList.toggle('knapp', v)); }
  }

  /** Eigener Begleiter; der Balken zeigt, wie weit es bis zur nächsten Gestalt ist. */
  tier(b) {
    this.setze('tierDa', b ? `${BEGLEITER[b.art].id}.${b.stufe}` : '', (id) => { this.e.tier.hidden = !id; if (id) setzeSymbol(this.e.tier.firstElementChild, 'begleiter', id); }); if (!b) return;
    this.balken('tVoll', reife(b)); this.setze('tFertig', b.stufe >= TIER_MAX, (v) => this.e.tier.classList.toggle('fertig', v));
  }

  /** Titanenjagd: erst wählen, dann zeigt der Balken, wie wach der Titan schon ist. */
  jagd(G) {
    const J = G.jagd, wahl = J?.phase === 'wahl', da = wahl || J?.phase === 'pruefung' || J?.phase === 'erwacht'; this.setze('jagdDa', da, (v) => { this.e.jagd.hidden = !v; }); if (!da) return;
    const T = BOSSE[J.titan]; this.text('jName', wahl ? 'Wähle deine Beute' : `${T.name} erwacht`); this.text('jText', wahl ? 'Bleib an einem Titanenstein stehen.' : `Bestehe Prüfungen an den Steinen. Lohn: ${LOHN[J.lohn].name}`);
    this.balken('jVoll', wahl ? Math.max(0, ...J.steine.map((s) => s.laden)) : J.punkte / 100); this.setze('jFarbe', T?.farbe ?? '#ffd23a', (v) => this.e.jagd.style.setProperty('--weg', v));
  }

  /** Laufender Auftrag: Beim Sonnenkeim zeigt der Balken sein Leben, sonst den Fortschritt. */
  auftrag(A) {
    this.setze('auftragDa', !!A, (v) => { this.e.auftrag.hidden = !v; }); if (!A) return;
    const D = AUFTRAEGE[A.art]; this.text('aName', D.name); this.text('aText', A.an || !D.wartet ? D.text : D.wartet); this.text('aZeit', Math.max(0, Math.ceil(A.rest)));
    this.setze('aNot', A.rest < 8 && !A.keim, (v) => this.e.auftrag.classList.toggle('knapp', v)); this.setze('aKeim', !!A.keim, (v) => this.e.auftrag.classList.toggle('keim', v)); this.balken('aVoll', A.keim ? A.hp / A.maxHp : A.stand);
  }

  /** Umschalten zwischen kleiner und ganzer Karte. */
  karte(ganz = !this.ganz) { this.ganz = ganz; this.e.plan.width = this.e.plan.height = ganz ? GROSS : KLEIN; this.kTakt = 0; this.e.hud.classList.toggle('ganze-karte', ganz); }

  /** Karte; Ziele pulsieren und bleiben am Rand sichtbar, auch wenn sie weiter weg liegen. */
  plan(G, wohin) {
    // Klein: die nächste Umgebung um die Figur. Groß: die ganze Welt, die Figur wandert darin.
    const ganz = this.ganz, k = this.k, N = ganz ? GROSS : KLEIN, s = N / 2 / (ganz ? RADIUS + 3 : 44), p = ganz ? MITTE : blick(G), X = (x) => N / 2 + (x - p.x) * s, Y = (y) => N / 2 + (y - p.y) * s;
    k.clearRect(0, 0, N, N); k.save(); k.beginPath(); k.arc(N / 2, N / 2, N / 2 - 1, 0, TAU); k.clip(); k.fillStyle = ganz ? 'rgba(10,6,24,.9)' : 'rgba(10,6,24,.72)'; k.fillRect(0, 0, N, N);
    k.fillStyle = 'rgba(120,130,200,.16)'; k.beginPath(); k.arc(X(0), Y(0), RADIUS * s, 0, TAU); k.fill();
    k.strokeStyle = G.welt.fluss.farbe[1]; k.globalAlpha = 0.55; k.lineWidth = 7 * s; k.beginPath(); for (let x = -RADIUS; x <= RADIUS; x += 4) k.lineTo(X(x), Y(flussMitte(G.T, x))); k.stroke(); k.globalAlpha = 1;
    k.strokeStyle = 'rgba(216,176,122,.4)'; k.lineWidth = 3 * s; k.lineCap = k.lineJoin = 'round'; for (const w of G.T.wege) { k.beginPath(); for (const [x, y] of w) k.lineTo(X(x), Y(y)); k.stroke(); }
    k.fillStyle = '#d8b07a'; for (const b of G.T.bruecken) k.fillRect(X(b.x) - 2.5 * s, Y(b.y) - 6 * s, 5 * s, 12 * s);
    k.fillStyle = 'rgba(200,190,235,.5)'; for (const t of G.T.plan) k.fillRect(X(t.x) - 2.5, Y(t.y) - 2.5, 5, 5);
    k.strokeStyle = 'rgba(255,210,58,.75)'; k.lineWidth = 2; for (const a of G.T.altaere) { k.beginPath(); k.arc(X(a.x), Y(a.y), 5, 0, TAU); k.stroke(); } // Altäre, auch schlafende
    for (const e of G.gegner) { const g = e.boss ? 9 : e.elite ? 7 : 2.4; if (e.typ === 'erzader') { k.fillStyle = '#7fe4ff'; k.beginPath(); k.moveTo(X(e.x), Y(e.y) - 6); k.lineTo(X(e.x) + 4, Y(e.y)); k.lineTo(X(e.x), Y(e.y) + 6); k.lineTo(X(e.x) - 4, Y(e.y)); k.fill(); continue; } k.fillStyle = ALPHAS[e.alpha]?.farbe ?? '#ff6a78'; k.fillRect(X(e.x) - g / 2, Y(e.y) - g / 2, g, g); }
    k.fillStyle = '#ff6a78'; for (const [x, y] of G.punkte || []) k.fillRect(X(x) - 1.2, Y(y) - 1.2, 2.4, 2.4); // online: ferne Gegner kennt der Gast nur als Punkte
    k.fillStyle = '#ffc23a'; k.strokeStyle = '#3a1a00'; k.lineWidth = 1.5;
    for (const b of G.beute) if (b.art === 'truhe') { const dx = X(b.x) - N / 2, dy = Y(b.y) - N / 2, rand = Math.min(1, (N / 2 - 7) / (Math.hypot(dx, dy) || 1)), x = N / 2 + dx * rand, y = N / 2 + dy * rand; k.fillRect(x - 3.5, y - 3.5, 7, 7); k.strokeRect(x - 3.5, y - 3.5, 7, 7); } // ferne Truhen am Rand
    for (const z of wohin) {
      const dx = (z.x - p.x) * s, dy = (z.y - p.y) * s, rand = Math.min(1, (N / 2 - 11) / (Math.hypot(dx, dy) || 1)), x = N / 2 + dx * rand, y = N / 2 + dy * rand, puls = (performance.now() / (z.eilig ? 500 : 1100)) % 1;
      k.strokeStyle = z.farbe; k.lineWidth = 2.5; k.globalAlpha = 1 - puls; k.beginPath(); k.arc(x, y, 6 + puls * 13, 0, TAU); k.stroke(); k.globalAlpha = 1;
      k.fillStyle = '#140a24'; k.beginPath(); k.arc(x, y, 8, 0, TAU); k.fill(); k.fillStyle = z.farbe; k.beginPath(); k.arc(x, y, 6, 0, TAU); k.fill();
    }
    for (const { p: q, nr, weg } of G.spieler) { if (weg) continue; const dx = (q.x - p.x) * s, dy = (q.y - p.y) * s, rand = Math.min(1, (N / 2 - 9) / (Math.hypot(dx, dy) || 1)); k.save(); k.fillStyle = G.spieler.length > 1 ? SPIELERFARBEN[nr] : '#fff'; k.globalAlpha = q.unten ? 0.5 : 1; k.translate(N / 2 + dx * rand, N / 2 + dy * rand); k.rotate(q.face); k.beginPath(); k.moveTo(7, 0); k.lineTo(-4, 4.5); k.lineTo(-4, -4.5); k.fill(); k.restore(); }
    k.restore();
  }
}
