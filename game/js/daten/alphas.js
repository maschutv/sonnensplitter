// Eigenschaften der Alphawesen. Die Wirkung steht in spiel/alphas.js.
// Die Nummer in der Liste reist online mit; neue deshalb nur anhängen (höchstens sieben).

export const ALPHAS = [
  null,
  { id: 'glut', name: 'Glühendes Alphawesen', rat: 'Meide seine Feuerspur', farbe: '#ff7a2a' },
  { id: 'schirm', name: 'Gepanzertes Alphawesen', rat: 'Warte, bis sein Schirm fällt', farbe: '#5ab8ff' },
  { id: 'rufer', name: 'Rufendes Alphawesen', rat: 'Es holt Verstärkung', farbe: '#d06aff' },
  { id: 'spalter', name: 'Berstendes Alphawesen', rat: 'Es zerspringt beim Sterben', farbe: '#9dff5a' },
  { id: 'raserei', name: 'Rasendes Alphawesen', rat: 'Je schwächer, desto schneller', farbe: '#ff3a5a' },
];
export const istAlpha = (e, id) => !!e.alpha && ALPHAS[e.alpha].id === id;
