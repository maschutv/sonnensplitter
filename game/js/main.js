// Startpunkt: lädt alles, hält Spielzustand, Grafik, Ton und Menüs zusammen.

import { Buehne } from './grafik/buehne.js';
import { Darstellung } from './grafik/darstellung.js';
import { Klang } from './klang/klang.js';
import { Eingabe } from './core/eingabe.js';
import { lade, sichere, ausruestung, kaufe, schmiede, trage, verbuche } from './core/speicher.js';
import { mitPaktlohn } from './daten/pakte.js';
import { Taten } from './core/taten.js';
import { createGame, update, naechsteWelt } from './spiel/spiel.js';
import { Austeilung, offeneKarten } from './spiel/austeilung.js';
import { erschuettere } from './spiel/kampf.js';
import { rolle, wirkeQ, wirkeR } from './spiel/held.js';
import { als } from './spiel/spieler.js';
import { Anzeige } from './ui/anzeige.js';
import { Schirme } from './ui/schirme.js';
import { zeigeUpdate } from './ui/update.js';
import { Erfolgsmeldung } from './ui/erfolge.js';
import { Online } from './online.js';

const $ = (s) => document.querySelector(s), stand = lade();
let G = null, geraete = [], modus = 'menue', endeIn = 0, puls = 0, buehne, bild; // modus: 'menue' | 'spiel' | 'halt'
const klang = new Klang(), anzeige = new Anzeige();
klang.stelle(stand.optionen);
const taten = new Taten(stand), erfolg = new Erfolgsmeldung(); let erfolgIn = 0;
/** Neue Erfolge vergeben, sichern und zeigen. */
function pruefeErfolge() { const neu = taten.vergib(); if (!neu.length) return; sichere(stand); erfolg.melde(neu); klang.menue('erfolg'); }

/** Kurz schwarz blenden, währenddessen umbauen. */
async function blende(fn) { $('#blende').classList.add('an'); await new Promise((r) => setTimeout(r, 300)); fn(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); $('#blende').classList.remove('an'); }

let probe = null; // Spielwelt hinter der Heldenwahl
const schirme = new Schirme(stand, {
  klang: (a) => klang.menue(a),
  raum() { return online.runde ? (online.gastgeber ? 'gastgeber' : 'gast') : null; },
  schirm(id) { if (id === 'raum') online.uebernimmModus(); if (G && modus !== 'menue') anzeige.versteckt(id !== null); if (id === 'helden' && !probe) { probe = createGame(stand.held, ausruestung(stand, stand.held), 11); probe.ev.length = 0; probe.p.face = 1.2; probe.p.schutz = 0; bild.betrete(probe); } if (id === 'titel') { probe = null; pruefeErfolge(); } },
  /** Held und Waffe, die vor der Kamera stehen. */
  vorschau(held) { if (!probe) return; probe.held = held; probe.p.angriff = { a: 1.2, t: 0, dauer: 0.5, n: 0 }; puls = 0; bild.figuren = []; },
  sichere() { sichere(stand); },
  kaufe(held, id) { const ok = kaufe(stand, held, id); klang.menue(ok ? 'kauf' : 'nein'); if (ok) sichere(stand); },
  schmiede(held, nr) { const ok = schmiede(stand, held, nr); klang.menue(ok ? 'kauf' : 'nein'); if (ok) sichere(stand); },
  trage(held, nr) { if (trage(stand, held, nr)) { klang.menue('klick'); sichere(stand); } },
  optionen() { bild?.stelle(stand.optionen); sichere(stand); klang.stelle(stand.optionen); buehne.setzeQualitaet(stand.optionen.guete); },
  vollbild(an) { globalThis.fenster?.vollbild(an); },
  starte() {
    if (modus === 'spiel') return;
    if (online.runde) { online.runde.modus = schirme.modi.modus(); online.runde.starte(); return; }
    const { helden } = schirme.team, wohin = schirme.modi.modus(); geraete = schirme.team.geraete; eingabe.getrennt = geraete.includes('pfeile');
    stand.held = helden[0]; stand.gespielt = true; sichere(stand); modus = 'halt';
    blende(() => { probe = null; G = createGame(helden, helden.map((id) => ausruestung(stand, id)), undefined, wohin); bild.betrete(G); buehne.dunkel = 0; anzeige.starte(G); schirme.oeffne(null); modus = 'spiel'; endeIn = 0; });
  },
  weiter() { if (online.runde) return online.pause(false); if (modus === 'halt' && G) { schirme.oeffne(null); modus = 'spiel'; } },
  aufgeben() { if (online.runde) return online.aufgeben(); if (G) { const sieg = G.siegZeit !== null; G.ergebnis = sieg ? 'sieg' : 'gefallen'; abschluss(sieg, true); } },
  heim() { if (online.runde) online.verlasse(); else heim('titel'); },
  zumRaum() { if (online.gastgeber) online.runde.zumRaum(); },
});

/** Lauf verlassen und das Menü `ziel` öffnen. */
const heim = (ziel) => { modus = 'halt'; return blende(() => { G = null; modus = 'menue'; eingabe.getrennt = false; anzeige.versteckt(true); schirme.oeffne(ziel); }); };

const online = new Online({
  stand, schirme, anzeige, klang, heim, get imSpiel() { return !!G; }, sichere() { sichere(stand); }, modus(m) { modus = m; }, abschluss: (...a) => abschluss(...a),
  betrete: (neu) => { modus = 'halt'; geraete = ['alles']; eingabe.getrennt = false; stand.gespielt = true; sichere(stand); return blende(() => { probe = null; G = neu; bild.betrete(G); buehne.dunkel = 0; anzeige.starte(G); schirme.oeffne(null); }); },
  abschnitt: () => { modus = 'halt'; return blende(() => bild.betrete(G)); },
});

// Das Fenster meldet jeden Wechsel (auch durch F11); gemerkt wird, was wirklich gilt.
globalThis.fenster?.beiWechsel((an) => { stand.optionen.vollbild = an; sichere(stand); schirme.vollbild(an); });
if (stand.optionen.vollbild) globalThis.fenster?.vollbild(true);
globalThis.fenster?.beiUpdate((s) => zeigeUpdate(s, { suche: () => globalThis.fenster.sucheUpdate(), neustart: () => globalThis.fenster.neustart() }));

/** Welcher Spieler sitzt an diesem Gerät? Allein gehören alle Geräte dem einen. */
const spielerAn = (geraet) => (geraete.length < 2 ? G.ich : G.spieler[geraete.indexOf(geraet)]);

function aktion(a, geraet = '', knopf = -1) {
  const pad = geraet.startsWith('pad');
  if (a === 'karte') { if (modus === 'spiel') anzeige.karte(); return modus === 'spiel'; } // true: Taste verbraucht
  if (modus === 'spiel' && online.runde) { if (!G.ergebnis) online.aktion(a, eingabe.lies('alles', buehne, G, G.p)); return; }
  if (modus === 'spiel' && G && !G.ergebnis) {
    if (a === 'pause' || a === 'verlassen') { modus = 'halt'; return schirme.pause(G); }
    const s = spielerAn(geraet); if (!s || s.p.hp <= 0) return;
    const ein = eingabe.lies(geraete[s.nr], buehne, G, s.p);
    als(G, s, () => { if (a === 'rolle') rolle(G, ein); else if (a === 'q') wirkeQ(G, ein); else if (a === 'r') wirkeR(G); });
  } else if (schirme.jetzt === 'wahl') {
    const nr = spielerAn(geraet)?.nr; if (nr === undefined) return;
    if (a.startsWith('wahl')) schirme.wahl.waehle(nr, +a[4] - 1); else if (a === 'ok' || knopf === 0 || (a === 'rolle' && geraet === 'pfeile')) schirme.wahl.waehle(nr); else if (knopf === 2) schirme.wahl.mische(nr); else if (a === 'merke' || knopf === 4) schirme.wahl.merke(nr); else if (a === 'verbanne' || knopf === 5) schirme.wahl.verbanne(nr);
  } else if (a === 'pause' && schirme.jetzt === 'pause') { if (online.runde) online.pause(false); else { schirme.oeffne(null); modus = 'spiel'; } }
  else if (a === 'pause' || (pad && knopf === 1)) { if (G && ['hilfe', 'optionen', 'baum'].includes(schirme.jetzt)) schirme.oeffne('pause'); else schirme.zurueck(); }
  else if (pad && knopf === 0) schirme.druecke();
  else if (pad && knopf === 3 && schirme.jetzt === 'helden') schirme.team.dazu(geraet);
}

/** Pfeiltasten, WASD, Steuerkreuz und Stick bewegen in Menüs die Markierung. */
function richtung(dx, dy, geraet) {
  if (modus === 'spiel' || (G && modus !== 'halt')) return;
  if (schirme.jetzt === 'wahl') { const s = spielerAn(geraet); if (s) schirme.wahl.richtung(s.nr, dx); } else if (schirme.jetzt) schirme.fokus(dx, dy);
}
const eingabe = new Eingabe(aktion, richtung);
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => klang.wecke());

// ------------------------------------------------------------------ Kartenwahl
/** Alle Spieler wählen gleichzeitig; weiter geht es, wenn jede Hand leer ist. */
function waehle() {
  const start = G.spieler.some((s) => s.startkarten > 0);
  modus = 'halt'; schirme.wahl.oeffne(G.spieler); schirme.oeffne('wahl');
  const karten = new Austeilung(G, {
    zeige(s, hand) { const klang1 = () => klang.menue('wahl'); schirme.wahl.zeige(s, hand, { nimm: (i) => { klang1(); karten.nimm(s, i, hand.id); }, mische: () => karten.mische(s, hand.id), merke: (i) => karten.merke(s, i, hand.id), verbanne: (i) => { klang.menue('nein'); karten.verbanne(s, i, hand.id); }, auslosen: () => { klang1(); karten.auslosen(s, hand.id); } }); },
    genommen() { anzeige.ausbau(G); }, fertig(s) { schirme.wahl.fertig(s); },
    alle() { for (const s of G.spieler) s.p.schutz = Math.max(s.p.schutz, 0.6); if (start) anzeige.erinnere(); schirme.oeffne(null); modus = 'spiel'; },
  });
}

const STAUB_MAX = 20000, ERZ_MAX = 2000; // online meldet der Gastgeber den Fund; mehr ist in keinem Lauf möglich
function abschluss(sieg, abgebrochen = false) {
  modus = 'halt'; const meine = new Set((G.frei ? [G.ich] : G.spieler).map((s) => s.held.id)), staub = Math.min(mitPaktlohn(G.modus, G.staub), STAUB_MAX); // online zählt nur der eigene Held
  const erz = Math.min(G.erz, ERZ_MAX); for (const id of meine) { stand.schrein[id].staub += staub; stand.schrein[id].erz += erz; }
  const e = verbuche(stand, G.modus, { sieg, zeit: G.siegZeit ?? G.zeit, zugabe: G.zugabe?.t, welle: G.welle, kristall: G.stein ? G.stein.hp / G.stein.maxHp : 0, kills: G.kills, welt: G.weltIdx }); Object.assign(e, { staub, erz });
  if (sieg) taten.sieg(meine, G.modus); pruefeErfolge();
  sichere(stand); anzeige.versteckt(true); schirme.ende(G, sieg, abgebrochen, e, online.runde && { gastgeber: online.gastgeber });
}

// ------------------------------------------------------------------ Bildschleife
function spielbild(dt) {
  if (online.runde) { G.ev = online.runde.ereignisse; erschuettere(G, G.ev, G.p); } else update(G, dt, G.spieler.map((s) => eingabe.lies(geraete[s.nr], buehne, G, s.p)));
  taten.zaehle(G); if ((erfolgIn -= dt) <= 0) { erfolgIn = 1; pruefeErfolge(); }
  if (!stand.optionen.zahlen) bild.zahlen.liste.length = 0;
  klang.ereignisse(G.frei ? G.ev.filter((e) => e.t !== 'autsch' || e.nr === G.ich.nr) : G.ev); anzeige.zeige(G, dt, buehne);
  bild.zeige(G, G.stop > 0 ? dt * 0.12 : G.zeitlupe > 0 ? dt * 0.4 : dt); G.ev.length = 0;
  klang.musik(G.boss ? 'boss' : G.welt.id, G.boss ? 0.8 + (G.boss.wut ? 0.2 : 0) : Math.min(1, G.gegner.length / 170));
  if (online.runde) return; // Karten, Abschnitte und Ende regelt dort die Runde
  if (G.ergebnis) {
    endeIn += dt; if (endeIn < { gefallen: 1.9, welt: 0.5, sieg: 2.2 }[G.ergebnis]) return;
    endeIn = 0; if (G.ergebnis === 'welt') { modus = 'halt'; blende(() => { naechsteWelt(G); bild.betrete(G); modus = 'spiel'; }); } else abschluss(G.ergebnis === 'sieg');
  } else if (G.spieler.some(offeneKarten) && G.spieler.every(({ p }) => p.roll <= 0 && !p.sprung)) waehle();
}

/** Heldenwahl: Figur steht nah vor der Kamera und führt alle paar Sekunden ihre Schläge vor. */
function probebild(dt) {
  const p = probe.p, a = p.angriff; puls += dt; if (a) { a.t += dt; if (a.t >= a.dauer) p.angriff = a.n < 2 ? { a: 1.2, t: 0, dauer: 0.5, n: a.n + 1 } : null; } else if (puls > 5) { puls = 0; p.angriff = { a: 1.2, t: 0, dauer: 0.5, n: 0 }; }
  bild.zeige(probe, dt); probe.ev.length = 0;
}

/** Der Gastgeber rechnet für alle, auch wenn dieses Fenster gerade eine Pause zeigt oder verdeckt ist. */
function rechneOnline(dt, verdeckt = false) {
  const { runde } = online; if (!runde.G || !G) return;
  runde.schritt(dt, modus === 'spiel' ? eingabe.lies('alles', buehne, G, G.p) : STILL); if (schirme.jetzt === 'wahl') schirme.wahl.schritt();
  if (modus !== 'spiel' || verdeckt) { G.ev = runde.ereignisse; taten.zaehle(G); G.ev.length = 0; } // die Runde läuft weiter, auch wenn hier das Bild steht
}
const STILL = { x: 0, y: 0 };
// Wird das Fenster nicht gezeichnet (verdeckt, verkleinert), läuft die Runde für die anderen über diese Uhr weiter.
let letzte = performance.now(), letztesBild = letzte;
setInterval(() => {
  const jetzt = performance.now(); if (!online.runde || jetzt - letztesBild < 150) return;
  let rest = Math.min(1, (jetzt - letzte) / 1000); letzte = jetzt;
  for (; rest > 0.001; rest -= 0.05) { rechneOnline(Math.min(0.05, rest), true); }
}, 50);

function schleife(jetzt) {
  requestAnimationFrame(schleife);
  const dt = Math.max(0, Math.min(0.1, (jetzt - letzte) / 1000)); letzte = letztesBild = jetzt; messung.bild(dt); eingabe.schritt(); if (online.runde) rechneOnline(dt);
  if (modus === 'spiel') spielbild(dt); else if (probe && schirme.jetzt === 'helden') probebild(dt);
  if (!G) klang.musik('menue');
  klang.schritt();
  buehne.nah = probe && schirme.jetzt === 'helden' ? 1 : 0;
  if (G || (probe && schirme.jetzt === 'helden')) buehne.zeichne(modus === 'spiel' || probe ? dt : 0, stand.optionen.wackeln && G ? G.shake : 0);
}

const messung = { zeiten: [], bild(dt) { this.zeiten.push(dt * 1000); if (this.zeiten.length > 600) this.zeiten.shift(); } };

(async function start() {
  try {
    buehne = new Buehne($('#spiel')); buehne.setzeQualitaet(stand.optionen.guete); bild = new Darstellung(buehne);
    await bild.lade((a) => { $('#laden .voll').style.transform = `scaleX(${a})`; }); bild.stelle(stand.optionen);
    bild.betrete(createGame(stand.held, {}, 11)); await buehne.waerme();
    addEventListener('resize', () => buehne.groesse(innerWidth, innerHeight)); schirme.oeffne('titel'); requestAnimationFrame(schleife);
  } catch (e) { console.error(e); $('#fehler').textContent = `Das Spiel konnte nicht starten: ${e.message}`; }
}());

// Zugang für automatische Prüfungen in der Entwicklung; ändert nichts am Spielstand auf der Platte.
globalThis.pruefstand = { get G() { return G; }, get modus() { return modus; }, messung, online, get buehne() { return buehne; }, get bild() { return bild; }, eingabe, schirme };
