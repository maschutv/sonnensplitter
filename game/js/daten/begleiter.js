// Begleiter: Sie schlüpfen aus dem Sternenei und wachsen mit jedem besiegten Gegner. Was sie tun, steht in spiel/begleiter.js.
// Die Nummer in der Liste reist online mit; neue deshalb nur anhängen (höchstens sieben).

export const BEGLEITER = [
  null,
  { id: 'glutfuchs', name: 'Glutfuchs', text: 'Springt Gegner an und setzt sie in Brand.', farbe: '#ff8a3a', wuchs: ['Er beißt schneller und härter', 'Jeder vierte Biss explodiert'] },
  { id: 'sternkauz', name: 'Sternkauz', text: 'Fliegt über dir und schießt mit Sternen.', farbe: '#9fc0ff', wuchs: ['Er schießt zwei Sterne zugleich', 'Er holt Splitter herbei und wirft Sternkränze'] },
  { id: 'moosling', name: 'Moosling', text: 'Trottet neben dir her und heilt dich.', farbe: '#9be05a', wuchs: ['Sein Stampfen stößt Gegner zurück', 'Er heilt die ganze Gruppe und lässt Dornen sprießen'] },
];
export const nummerVon = (id) => BEGLEITER.findIndex((b) => b?.id === id);

/** So viele besiegte Gegner braucht er bis zur zweiten und dritten Gestalt. */
export const WUCHS = [0, 220, 620];
export const TIER_MAX = WUCHS.length;
/** Fortschritt bis zur nächsten Gestalt, 0 bis 1. Beim Mitspieler steht er fertig in b.reif. */
export const reife = (b) => b.reif ?? (b.stufe >= TIER_MAX ? 1 : (b.satt - WUCHS[b.stufe - 1]) / (WUCHS[b.stufe] - WUCHS[b.stufe - 1]));
