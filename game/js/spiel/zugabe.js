// Zugabe: Nach dem Sieg öffnet sich neben dem Sonnentor ein Nachtriss. Wer hineingeht, kämpft weiter, so lange er will.
// Der Sieg ist schon sicher; das Sonnentor bleibt offen, und auch ein Sturz beendet den Lauf als Sieg.
//
// G.riss: { x, y, laden } · G.zugabe: { t, stufe, fuerstIn }

import { pick } from '../core/util.js';
import { TITANEN } from '../daten/titanen.js';
import { emit, stelle, streueErz, wucht } from './kampf.js';
import { lebende } from './spieler.js';
import { rufeBoss } from './bosse.js';

const STUFE_S = 20, FUERST_S = 65, LADEN = 1.1, NAH = 2;

export function oeffneRiss(G) { const p = stelle(G, G.portal, 6.5, 1.5); G.riss = { x: p.x, y: p.y, laden: 0 }; }

function beginne(G) {
  G.riss = null; G.bossTot = false; G.zugabe = { t: 0, stufe: 0, fuerstIn: FUERST_S };
  Object.assign(G.schwer, { reife: Infinity, hp: G.schwer.hp * 1.4, erbe: [] });
  emit(G, 'ansage', { text: 'Zugabe! Wie lange hältst du durch?', art: 'gefahr' }); wucht(G, 0.1, 0.8);
}

export function schrittZugabe(G, dt) {
  const R = G.riss, Z = G.zugabe;
  if (R) { const da = lebende(G).some(({ p }) => Math.hypot(p.x - R.x, p.y - R.y) < NAH); R.laden = Math.max(0, R.laden + (da ? dt : -dt) / LADEN); if (R.laden >= 1) beginne(G); return; }
  if (!Z) return;
  Z.t += dt;
  if (Z.t >= (Z.stufe + 1) * STUFE_S) {
    const n = ++Z.stufe, W = G.schwer; W.hp *= 1.11; W.dmg *= 1.045; W.zahl = Math.min(1.8, W.zahl * 1.04); G.staub += 3 + n;
    if (n % 3 === 0) { const p = lebende(G)[0]?.p; if (p) streueErz(G, p.x + 2, p.y, 2); emit(G, 'ansage', { text: `Zugabe: ${n / 3} ${n === 3 ? 'Minute' : 'Minuten'}`, art: 'welle' }); }
  }
  if (!G.boss && (Z.fuerstIn -= dt) <= 0) { Z.fuerstIn = FUERST_S; rufeBoss(G, pick(TITANEN), 0.4 * 1.25 ** (Z.stufe / 3)); }
}
