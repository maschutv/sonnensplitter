// Ablauf der Spielarten: wie schwer, wann der Fürst kommt, was danach geschieht, was die Uhr zeigt.
//
// Jede Spielart kann festlegen (fehlt etwas, gilt GRUND):
//   welt(G, i)      Nummer der Welt für Abschnitt i        abschnitte   wie viele Abschnitte ein Lauf hat
//   betrete(G)      Vorbereitung beim Betreten             schritt(G, dt)  zusätzlicher Ablauf je Schritt
//   bossZeit(G)     soll der Fürst jetzt kommen?           bossTot(G, b)  true = Sonnentor öffnen
//   mischung(G)     [Mischung, Anzahl] der Gegner          schar(G)     aus welchem Level sie stammen
//   zugabe       nach dem letzten Sieg darf man weiterkämpfen (zugabe.js)    adern    hier wächst Sternerz
//   schaetze     bewachte Truhen an abgelegenen Orten der Karte
//   uhr(G), kopf(G)  Texte für die Anzeige

import { rnd, pick, fmtTime } from '../core/util.js';
import { WELTEN, STAGE_TIME, TAKTE } from '../daten/welten.js';
import { GEGNER } from '../daten/gegner.js';
import { LEVEL, NAECHTE, REGELN, mischungFuer, wellenarten } from '../daten/modi.js';
import { hindernis } from './gelaende.js';
import { emit, haerte, warnung, flaeche, wucht } from './kampf.js';
import { kaempfende } from './spieler.js';
import { rufeBoss } from './bosse.js';
import { TITANENJAGD } from './titanenjagd.js';

const NORMAL = { hp: 1, dmg: 1, boss: 1, zahl: 1, elite: 48, tempo: 1, groesse: 1, xp: 1, reife: 260, erbe: [] };
export const WACHT_WELLEN = 10;
const KRISTALL_HP = 5200;
const WELLE_DAUER = { endlos: 34, wacht: 30 };

/** Wie weit der Abschnitt fortgeschritten ist: 0 bis 5. */
const stand = (G) => TAKTE.findLastIndex((t) => G.stageZeit >= t);

const GRUND = {
  abschnitte: 1, altaere: true, adern: true, schaetze: true, zugabe: false,
  welt: (G) => G.modus.welt || 0,
  bossZeit: (G) => G.stageZeit >= STAGE_TIME,
  bossTot: () => true,
  mischung(G) { const n = stand(G); return [mischungFuer(this.schar(G), n), G.welt.zahlen[n]]; },
  schar: (G) => G.weltIdx, // Nummer des Levels, dessen Gegner kommen
  uhr: (G) => (G.boss || G.bossTot ? '' : fmtTime(Math.ceil(STAGE_TIME - G.stageZeit))),
};

const ABLAUF = {
  level: {
    zugabe: true, welt: (G) => LEVEL[G.modus.nr].welt, schar: (G) => G.modus.nr,
    betrete(G) { const l = LEVEL[G.modus.nr]; Object.assign(G.schwer, l.schwer); gibStartkarten(G, l.start); },
    kopf: (G) => `Level ${G.modus.nr + 1}, ${NAECHTE[LEVEL[G.modus.nr].nacht]}`,
  },
  reise: {
    abschnitte: 3, zugabe: true, welt: (G, i) => i, schar: (G) => G.weltIdx + 3 * Math.min(2, stand(G) >> 1), // nach und nach alle Arten der Welt
    betrete(G) { G.schwer.hp = G.welt.hpMul; G.schwer.dmg = G.welt.dmgMul; G.schwer.boss = [0.7, 0.5, 0.36][G.weltIdx]; },
    kopf: (G) => `Welt ${G.weltIdx + 1} von 3`,
  },
  endlos: {
    betrete(G) { G.welle = 0; G.wellenRest = 1.5; G.schwer.reife = Infinity; G.schwer.boss = 0; },
    schritt(G, dt) {
      if (G.boss || (G.wellenRest -= dt) > 0) return;
      const n = naechsteWelle(G, 1), w = n - 1;
      G.schwer.hp = 0.7 + w * 0.08 + w * w * 0.011; G.schwer.dmg = 0.95 + w * 0.045; G.schwer.tempo = 1 + Math.min(0.3, w * 0.01);
      if (n > 1) { G.staub += 2 + (n >> 1); G.sog = Math.max(G.sog || 0, 0.8); }
      if (n % 5 === 0) { const r = n / 5 - 1, i = (G.modus.welt + r) % 3; G.schwer.boss = [1, 0.5, 0.28][i] * 0.55 * 1.42 ** r; rufeBoss(G, WELTEN[i].boss); }
      if (G.altarWar.length >= G.T.altaere.length) G.altarWar = []; // Altäre erwachen immer wieder
    },
    bossZeit: () => false,
    bossTot(G) { G.bossTot = false; G.wellenRest = 5; return false; },
    mischung: (G) => [G.mix, G.mixZahl], uhr: (G) => (G.boss ? '' : `Welle ${Math.max(1, G.welle)}`), kopf: () => 'Endlose Nacht',
  },
  wacht: {
    altaere: false, adern: false, schaetze: false,
    betrete(G) {
      G.welle = 0; G.wellenRest = 2; G.schwer.reife = Infinity; G.schwer.boss = [0.42, 0.2, 0.12][G.modus.welt];
      G.stein = { x: 0, y: 0, r: 1.35, hp: KRISTALL_HP, maxHp: KRISTALL_HP, blitz: 0, stein: true };
      G.T.teile.push({ id: 'altar', x: 0, y: 0, s: 1.35, a: 0, platz: 4 }); hindernis(G.T, 0, 0, 0.95);
      for (const s of G.spieler) s.p.y += 3;
      gibStartkarten(G, 3); // hier gibt es keine Altäre und Aufträge
    },
    schritt(G, dt) {
      const S = G.stein; S.blitz = Math.max(0, S.blitz - dt * 4);
      if (G.boss || G.bossTot || (G.wellenRest -= dt) > 0) return;
      const n = naechsteWelle(G, 0.62), w = n - 1;
      G.schwer.hp = (0.62 + w * 0.07) * [0.78, 1, 0.9][G.modus.welt]; G.schwer.dmg = 0.9 + w * 0.035;
      if (n > 1) { S.hp = Math.min(S.maxHp, S.hp + S.maxHp * 0.12); G.staub += 3; G.sog = Math.max(G.sog || 0, 0.8); }
      if (n === WACHT_WELLEN) rufeBoss(G, G.welt.boss);
    },
    bossZeit: () => false,
    bossTot(G) { G.siegIn = 2.4; return false; },
    mischung: (G) => [G.mix, G.mixZahl], uhr: (G) => (G.boss ? '' : `Welle ${Math.max(1, G.welle)} von ${WACHT_WELLEN}`), kopf: () => 'Sonnenwacht',
  },
  jagd: {
    abschnitte: 3, altaere: false, adern: false, schaetze: false, welt: (G, i) => i,
    // erbe: Angriffe der schon Gefallenen, so ist jeder Fürst mehr als der aus den Leveln
    betrete(G) { const i = G.weltIdx; Object.assign(G.schwer, { boss: [1.6, 1.45, 1.25][i], hp: [1, 1.8, 3][i], dmg: [0.95, 1.05, 1.4][i], erbe: [[], ['wurzeln'], ['wurzeln', 'regen']][i] }); gibStartkarten(G, i ? 3 : 12); },
    bossZeit: (G) => G.stageZeit >= 4,
    mischung: (G) => [mischungFuer(G.weltIdx, 0), 36], uhr: (G) => fmtTime(G.zeit), kopf: (G) => `Fürst ${G.weltIdx + 1} von 3`,
  },
  tag: {
    zugabe: true, schar: (G) => G.weltIdx + 3 * (G.seed % 3),
    betrete(G) {
      const l = LEVEL[G.modus.welt]; Object.assign(G.schwer, l.schwer);
      for (const id of G.modus.regeln) for (const [k, f] of Object.entries(REGELN[id].schwer || {})) G.schwer[k] *= f;
      gibStartkarten(G, l.start + 2);
    },
    kopf: () => 'Tagesprobe',
  },
};

export const ablauf = (G) => ({ ...GRUND, ...(G.modus.art === 'titan' ? TITANENJAGD : ABLAUF[G.modus.art]) });
export const neueHaerte = (G) => {
  const n = G.spieler.length - 1; // mehr Spieler: zähere und zahlreichere Gegner
  G.schwer = { ...NORMAL }; G.gruppe = { hp: 1 + n * 0.55, zahl: 1 + n * 0.22 };
};

/** Sternhagel der Tagesprobe und Pakt „Himmelszorn“: Meteore treffen Freund und Feind. */
export function himmel(G, dt) {
  if (!(G.pakt.hagel || G.modus.regeln?.some((id) => REGELN[id].hagel)) || G.bossTot || (G.hagelTakt -= dt) > 0) return;
  G.hagelTakt = rnd(0.5, 1.1); const l = kaempfende(G); if (!l.length) return;
  const { p } = pick(l), x = p.x + rnd(-10, 10), y = p.y + rnd(-8, 8), r = 2.3;
  emit(G, 'meteor', { x, y, r, dauer: 1.1, feind: true });
  warnung(G, { form: 'kreis', x, y, r, dauer: 1.1, dmg: 13, danach: (g) => { emit(g, 'beben', { x, y, r, farbe: '#ff8126' }); flaeche(g, x, y, r, 70 * haerte(g, 'hp'), { src: 'hagel', farbe: '#ff8a4a', kick: 10, weg: true }); wucht(g, 0, 0.1); } });
}

/** Karten zu Beginn zählen wie erreichte Stufen. */
export function gibStartkarten(G, n) { for (const s of G.spieler) { s.startkarten += n; s.p.stufe += n; } }

/** Stellt die nächste Welle zusammen: meist gemischt, jede dritte nur aus einer Art. */
function naechsteWelle(G, menge) {
  const n = ++G.welle, offen = wellenarten(G.weltIdx).filter((a) => a[1] <= n); let zahl = Math.min(300, 38 + n * 15), name = '';
  if (n % 3 === 0 && n % 5) { const [typ, , , f] = pick(offen); G.mix = { [typ]: 1 }; zahl *= f; name = `: ${GEGNER[typ].name}`; } else G.mix = Object.fromEntries(offen.map(([typ, ab, anteil]) => [typ, anteil * (n - ab < 2 ? 1.6 : 1)]));
  G.mixZahl = Math.max(14, zahl * menge); G.wellenRest = WELLE_DAUER[G.modus.art];
  emit(G, 'ansage', { text: `Welle ${n}${name}`, art: 'welle' });
  return n;
}
