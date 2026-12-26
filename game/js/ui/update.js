// Titelbild unten links: installierte Version, Update-Knopf und Ladestand. Gesucht und geladen wird im Hauptprozess (aktualisierung.js).

const $ = (s) => document.querySelector(s);
const SUCHE_SICHTBAR = 900; // ms: GitHub antwortet oft sofort, der Klick soll trotzdem erkennbar etwas tun
let sichtbarBis = 0, spaeter = 0;

/** Text und Knopf zu jedem Stand; ohne `knopf` ist gerade nichts zu tun. */
const STAENDE = {
  aus: () => ({ text: 'Updates gibt es nur in der fertigen Exe.' }),
  wartet: () => ({ knopf: 'Nach Updates suchen' }),
  sucht: () => ({ text: 'Suche nach Updates …' }),
  aktuell: () => ({ text: 'Das ist die neueste Version.', knopf: 'Nach Updates suchen' }),
  laedt: (s) => ({ text: `Version ${s.version} wird geladen: ${s.anteil} %` }),
  bereit: (s) => ({ text: 'Dauert etwa 20 Sekunden. Sonst wird das Update beim Beenden eingesetzt.', knopf: `Jetzt auf ${s.version} aktualisieren` }),
  neustart: () => ({ text: 'Das Spiel startet gleich neu …' }),
  fehler: () => ({ text: 'Das hat nicht geklappt. Bist du mit dem Internet verbunden?', knopf: 'Noch einmal versuchen' }),
};

/** stand: { aktuell, art, version, anteil }; tu: { suche(), neustart() } */
export function zeigeUpdate(stand, tu) {
  const rest = sichtbarBis - performance.now(); clearTimeout(spaeter);
  if (rest > 0 && stand.art !== 'sucht') { spaeter = setTimeout(() => zeigeUpdate(stand, tu), rest); return; }
  const { text = '', knopf } = STAENDE[stand.art](stand), b = $('#update button'), hatteFokus = document.activeElement === b;
  $('#update').hidden = false; $('#update').className = stand.art; $('#update b').textContent = `Version ${stand.aktuell}`; $('#update p').textContent = text;
  $('#update .balken').hidden = stand.art !== 'laedt'; $('#update .voll').style.transform = `scaleX(${(stand.anteil ?? 0) / 100})`;
  b.hidden = !knopf; b.textContent = knopf ?? ''; if (hatteFokus && !knopf) $('#titel .haupt').focus();
  b.onclick = () => {
    if (stand.art !== 'bereit') { zeigeUpdate({ ...stand, art: 'sucht' }, tu); sichtbarBis = performance.now() + SUCHE_SICHTBAR; tu.suche(); return; }
    zeigeUpdate({ ...stand, art: 'neustart' }, tu); tu.neustart();
  };
}
