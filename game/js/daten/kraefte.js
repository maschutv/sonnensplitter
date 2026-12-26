// Sternenkräfte: Wer eine Sternschnuppe aufsammelt, hat für kurze Zeit eine davon. Die Wirkung steht in spiel/sterne.js.
// Die Nummer in der Liste reist online mit; neue Kräfte deshalb nur anhängen.

export const KRAEFTE = [
  null,
  { id: 'riese', name: 'Sonnenriese', text: 'Riesig und unverwundbar: Walz alles nieder', farbe: '#ffd23a', dauer: 9 },
  { id: 'stille', name: 'Zeitstille', text: 'Alle Gegner erstarren', farbe: '#9fe8ff', dauer: 6 },
  { id: 'regen', name: 'Sternenregen', text: 'Sterne stürzen auf deine Gegner', farbe: '#c79bff', dauer: 9 },
  { id: 'gold', name: 'Goldrausch', text: 'Mehr Schaden, und Besiegte verlieren Sonnenstaub', farbe: '#ff9d3a', dauer: 12 },
];
/** Trägt der Spieler s gerade die Kraft `id`? */
export const hatKraft = (s, id) => !!s.kraft && KRAEFTE[s.kraft.art].id === id;
