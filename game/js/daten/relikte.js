// Relikte: Lohn für Aufträge, gelten für den ganzen Lauf. Jedes gibt es je Held nur einmal.
// werte(S) ändert feste Werte; alles andere geschieht in spiel/relikte.js und spiel/kampf.js.
// Die Reihenfolge entspricht den Feldern auf dem Symbolblatt relikte.jpg.

export const RELIKTE = {
  sonnenpanzer: { name: 'Sonnenpanzer', text: 'Du nimmst 20 % weniger Schaden.' },
  lichtschild: { name: 'Lichtschild', text: 'Fängt alle 12 Sekunden einen Treffer vollständig ab.' },
  dornenkleid: { name: 'Dornenkleid', text: 'Wer dich trifft, löst einen Dornenstoß gegen alle ringsum aus.' },
  zweitesonne: { name: 'Zweite Sonne', text: 'Einmal im Lauf: Statt zu fallen, stehst du mit halbem Leben wieder auf.' },
  sternfreund: { name: 'Sternfreund', text: 'Ein kleiner Stern begleitet dich und schießt auf Gegner.' },
  donnerherz: { name: 'Donnerherz', text: 'Alle 4 Sekunden trifft ein Blitz den stärksten Gegner in der Nähe.' },
  blutmond: { name: 'Blutmond', text: 'Jeder zwölfte besiegte Gegner heilt dich.' },
  funkensohle: { name: 'Funkensohle', text: 'Wo deine Rolle endet, explodiert der Boden.' },
  riesenherz: { name: 'Riesenherz', text: '+30 % Leben, dazu heilst du 1 Leben je Sekunde.', werte: (S) => { S.hp = Math.round(S.hp * 1.3); S.regen += 1; } },
  zeitglas: { name: 'Zeitglas', text: 'Alles lädt 18 % schneller.', werte: (S) => { S.cd *= 0.82; } },
  siegesrausch: { name: 'Siegesrausch', text: 'Je länger dein Rausch, desto mehr Schaden, bis zu +40 %.' },
  windstiefel: { name: 'Windstiefel', text: '+1 Ausweichrolle und 8 % schneller zu Fuß.', werte: (S) => { S.dash += 1; S.speed *= 1.08; } },
};
