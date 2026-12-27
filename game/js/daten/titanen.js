// Titanenjagd: wer zu jagen ist, was die Jagd einbringt und welche Prüfungen den Titanen wecken.
// Werte und Angriffe der Titanen stehen bei den Fürsten in daten/gegner.js, der Ablauf in spiel/titanenjagd.js.

/** Alle, die zur Wahl stehen können. Wer erlegt ist, kommt im selben Lauf nicht wieder. */
export const TITANEN = ['karrak', 'ysmir', 'korvath', 'grimmwurz', 'schlackmaul', 'vesper'];

/** Lohn einer Jagd. wert: Menge. Die Reihenfolge reist online als Nummer mit: nur anhängen. */
export const LOHN = [
  { id: 'erz', name: '12 Sternerz', wert: 12, farbe: '#7fe4ff' },
  { id: 'relikt', name: 'Ein Relikt', wert: 1, farbe: '#ffd23a' },
  { id: 'segen', name: '3 Segenskarten', wert: 3, farbe: '#c08aff' },
  { id: 'staub', name: '90 Sonnenstaub', wert: 90, farbe: '#ffb04a' },
];

/** punkte: so viel bringt eine bestandene Prüfung; bei SOLL erscheint der Titan. Reihenfolge wie oben: nur anhängen. */
export const PRUEFUNGEN = [
  { id: 'ansturm', name: 'Ansturm', punkte: 16, farbe: '#ffb04a' },
  { id: 'alphas', name: 'Alphapaar', punkte: 24, farbe: '#d06aff' },
  { id: 'fuerst', name: 'Nachtfürst', punkte: 38, farbe: '#ff5a4a' },
];
export const SOLL = 100;
/** Verlauf einer Jagd. */
export const PHASEN = ['wahl', 'pruefung', 'erwacht', 'kampf', 'erlegt'];
