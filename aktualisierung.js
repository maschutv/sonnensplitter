// Selbstaktualisierung: fragt die Veröffentlichungen auf GitHub ab, lädt die neue Exe, prüft sie und setzt sie an die Stelle
// der alten. Ohne Electron-Abhängigkeit, damit alles testbar ist.
//
// Das Spiel ist eine einzelne Exe, und Windows sperrt sie, solange das Spiel läuft. Deshalb: neue Exe als „…-Update.exe“ daneben
// laden und prüfen. Beim Beenden startet das Spiel sie als Helfer; der wartet, bis die alte frei ist, legt eine Kopie von sich an
// deren Platz und startet auf Wunsch das Spiel neu. Die Update-Datei löscht der nächste Start.
// Spielstände liegen woanders (AppData) und bleiben unberührt.

const crypto = require('node:crypto');
const fs = require('node:fs/promises');

const PROJEKT = 'maschutv/sonnensplitter';
const ABFRAGE = `https://api.github.com/repos/${PROJEKT}/releases/latest`;
const DATEI = 'Sonnensplitter.exe';
const MAX_BYTES = 400e6;
const ERSTE_SUCHE_MS = 4000, ABSTAND_MS = 6 * 3600000;

const zahlen = (v) => /^(\d{1,5})\.(\d{1,5})\.(\d{1,5})$/.exec(v)?.slice(1).map(Number) ?? null;

/** Ist Version a neuer als b? Unlesbare Angaben gelten nie als neuer. */
function istNeuer(a, b) {
  const x = zahlen(a), y = zahlen(b); if (!x || !y) return false;
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
}

/** Antwort von GitHub → { version, adresse, groesse, sha256 } oder null, wenn es nichts Neueres gibt. */
function waehleUpdate(antwort, aktuell) {
  const version = String(antwort?.tag_name ?? '').replace(/^v/, '');
  if (antwort?.draft || antwort?.prerelease || !istNeuer(version, aktuell) || !Array.isArray(antwort.assets)) return null;
  const paket = antwort.assets.find((a) => a?.name === DATEI), sha256 = /^sha256:([0-9a-f]{64})$/.exec(paket?.digest ?? '')?.[1];
  const adresse = `https://github.com/${PROJEKT}/releases/download/v${version}/${DATEI}`;
  if (!sha256 || paket.browser_download_url !== adresse || !(paket.size > 0 && paket.size <= MAX_BYTES)) return null;
  return { version, adresse, groesse: paket.size, sha256 };
}

/** Schreibt den Datenstrom in eine Datei und prüft Größe und Prüfsumme. */
async function speichereGeprueft(strom, ziel, { groesse, sha256 }) {
  const summe = crypto.createHash('sha256'), datei = await fs.open(ziel, 'w'); let menge = 0;
  try {
    for await (const stueck of strom) { menge += stueck.length; if (menge > groesse) break; summe.update(stueck); await datei.writeFile(stueck); }
  } finally { await datei.close(); }
  if (menge !== groesse || summe.digest('hex') !== sha256) throw new Error('Update: Prüfsumme stimmt nicht');
}

const ENDE = '-Update.exe';
/** Wo die geladene Exe liegt, wohin die Kopie vor dem Tausch kommt und wie die alte währenddessen heißt. */
const orte = (exe) => ({ paket: exe.replace(/\.exe$/i, '') + ENDE, neu: `${exe}.neu`, alt: `${exe}.alt` });
/** Welche Exe ein Helfer ersetzen soll; null, wenn `exe` keine Update-Datei ist. */
const helferZiel = (exe) => (exe?.endsWith(ENDE) ? `${exe.slice(0, -ENDE.length)}.exe` : null);
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/** Noch laufendes Spiel, Virenscanner: Gesperrte Dateien sind normal, deshalb mehrere Versuche. */
async function beharrlich(aktion, { versuche = 120, pauseMs = 250 } = {}) {
  for (let n = 1; ; n++) try { return await aktion(); } catch (f) { if (n >= versuche) throw f; await warte(pauseMs); }
}

/** Arbeit des Helfers: ersetzt `ziel` durch eine Kopie von `paket`. Klappt etwas nicht, bleibt die alte Exe an ihrem Platz. */
async function ersetze(paket, ziel, geduld) {
  const { neu, alt } = orte(ziel);
  try {
    await fs.copyFile(paket, neu); await fs.rm(alt, { force: true }); await beharrlich(() => fs.rename(ziel, alt), geduld);
    try { await beharrlich(() => fs.rename(neu, ziel), geduld); } catch (f) { await beharrlich(() => fs.rename(alt, ziel), geduld); throw f; }
    await fs.rm(alt, { force: true });
  } finally { await fs.rm(neu, { force: true }).catch(() => {}); }
}

class Aktualisierer {
  /** exe: Pfad der Spieldatei; holen: fetch; bereit(version, paket): die neue Version ist geladen und geprüft. */
  constructor({ exe, version, holen, bereit }) { Object.assign(this, { exe, version, holen, bereit, laeuft: null }); }

  starte() {
    // Reste eines früheren Updates; ist der Helfer noch nicht ganz beendet, klappt es nach einigen Versuchen.
    for (const rest of Object.values(orte(this.exe))) fs.rm(rest, { force: true, maxRetries: 10, retryDelay: 500 }).catch(() => {});
    // Ohne Internet oder ohne Schreibrecht bleibt alles beim Alten; der nächste Versuch kommt von selbst.
    const still = () => this.suche().catch(() => {});
    setTimeout(still, ERSTE_SUCHE_MS).unref(); setInterval(still, ABSTAND_MS).unref();
  }

  /** Sucht und lädt; gleichzeitige Aufrufe teilen sich einen Durchlauf. */
  suche() { this.laeuft ??= this.sucheEinmal().finally(() => { this.laeuft = null; }); return this.laeuft; }

  async sucheEinmal() {
    const kopf = { Accept: 'application/vnd.github+json', 'User-Agent': 'Sonnensplitter' };
    const antwort = await this.holen(ABFRAGE, { headers: kopf, signal: AbortSignal.timeout(30000) }); if (!antwort.ok) return false; // 404: noch keine Veröffentlichung
    const update = waehleUpdate(await antwort.json(), this.version); if (!update) return false;
    const { paket: datei } = orte(this.exe);
    try {
      const paket = await this.holen(update.adresse, { signal: AbortSignal.timeout(3600000) }); if (!paket.ok) throw new Error(`GitHub: ${paket.status}`);
      await speichereGeprueft(paket.body, datei, update);
    } catch (f) { await fs.rm(datei, { force: true }).catch(() => {}); throw f; }
    this.version = update.version; this.bereit(update.version, datei); return true;
  }
}

module.exports = { PROJEKT, ABFRAGE, DATEI, istNeuer, waehleUpdate, orte, helferZiel, ersetze, Aktualisierer };
