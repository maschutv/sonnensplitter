// Nachtpakte: freiwillige Erschwernisse vor dem Lauf. Jeder bringt mehr Sonnenstaub.
//
// haerte: Faktoren, die zu denen der Spielart dazukommen (siehe haerte() in spiel/kampf.js). heilung, hagel und wut wirken dort,
// wo geheilt wird, Meteore fallen und der Fürst wütend wird. Die Tagesprobe hat eigene Regeln und kennt keine Pakte.

export const PAKTE = {
  haut: { name: 'Zähe Haut', text: 'Gegner halten 20 % mehr aus', lohn: 0.2, haerte: { hp: 1.2, boss: 1.2 } },
  zaehne: { name: 'Scharfe Zähne', text: 'Treffer schmerzen 20 % mehr', lohn: 0.2, haerte: { dmg: 1.2 } },
  schatten: { name: 'Flinke Schatten', text: 'Gegner sind 10 % schneller', lohn: 0.2, haerte: { tempo: 1.1 } },
  horde: { name: 'Ohne Zahl', text: '20 % mehr Gegner zugleich', lohn: 0.15, haerte: { zahl: 1.2 } },
  rudel: { name: 'Zeit der Alphas', text: 'Alphawesen erscheinen doppelt so oft', lohn: 0.15, haerte: { elite: 0.5 } },
  duerre: { name: 'Dürre', text: 'Heilung wirkt nur halb', lohn: 0.2, heilung: 0.5 },
  zorn: { name: 'Himmelszorn', text: 'Meteore treffen Freund und Feind', lohn: 0.2, hagel: true },
  krone: { name: 'Dunkle Krone', text: 'Der Nachtfürst rast von Anfang an', lohn: 0.25, wut: true },
};
export const PAKT_IDS = Object.keys(PAKTE);

/** Ab wie vielen geschafften Leveln es Pakte gibt. */
export const PAKTE_AB = 1;
export const kenntPakte = (art) => art !== 'tag';

/** Bekannte Pakte, jeder höchstens einmal, in fester Reihenfolge. */
export const reinePakte = (liste) => PAKT_IDS.filter((id) => Array.isArray(liste) && liste.includes(id));

/** Zusätzlicher Lohn dieser Pakte als Anteil: 0,3 = 30 % mehr. */
export const paktlohn = (pakte = []) => pakte.reduce((s, id) => s + PAKTE[id].lohn, 0);
/** Sonnenstaub eines Laufs samt Zuschlag. */
export const mitPaktlohn = (modus, staub) => Math.round(staub * (1 + paktlohn(modus.pakte)));

/** Was die gewählten Pakte zusammen bewirken. */
export function paktwirkung(pakte = []) {
  const W = { hp: 1, boss: 1, dmg: 1, tempo: 1, zahl: 1, elite: 1, heilung: 1, hagel: false, wut: false };
  for (const id of pakte) {
    const P = PAKTE[id];
    for (const k in P.haerte) W[k] *= P.haerte[k];
    W.heilung *= P.heilung ?? 1; W.hagel ||= !!P.hagel; W.wut ||= !!P.wut;
  }
  return W;
}
