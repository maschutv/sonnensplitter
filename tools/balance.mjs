// Spielt Läufe mit dem Spielautomaten und zeigt, wie weit er kommt.
// Aufruf: node tools/balance.mjs [held[,held...]] [läufe] [spielart] [level oder welt ab 0] [Käufe im Schrein je Gabe] [Waffe 0 bis 2]
import { lauf } from '../test/robo.mjs';
import { DAUERHAFT } from '../game/js/daten/ausbau.js';
import { tagesprobe } from '../game/js/daten/modi.js';
const [, , helden = 'bram', n = '3', art = 'reise', nr = '0', kauf = '0', waffe = '0'] = process.argv;
const gekauft = Object.fromEntries(Object.entries(DAUERHAFT).map(([id, d]) => [id, Math.min(d.max, Number(kauf))])); gekauft.waffe = Number(waffe);
const modus = art === 'tag' ? tagesprobe(nr) : { art, nr: Number(nr), welt: Number(nr) };
for (let i = 0; i < Number(n); i++) {
  const { G, welten } = lauf(helden.split(','), { seed: i + 1, modus, gekauft });
  const top = Object.entries(G.quellen).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round((v / G.schaden) * 100)}%`).join(', ');
  console.log(art, nr, Number(waffe) ? `${helden}/${waffe}` : helden, welten.map((w) => `${w.welt}:${w.ende} ${w.zeit}s St${w.stufe} HP${w.hp} K${w.kills}${w.welle ? ` Welle ${w.welle}` : ''}`).join(' | ') || `Zeit um bei ${G.zeit | 0}s, Welle ${G.welle}`, G.stein ? `Kristall ${Math.round(G.stein.hp)}` : '', '|', top);
}
