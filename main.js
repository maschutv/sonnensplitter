// Electron-Hauptprozess für Sonnensplitter.
//
// Sicherheit (nach der Electron-Sicherheits-Checkliste):
//  - Die Spielseite hat keinen Node-Zugriff: nodeIntegration aus, contextIsolation an, Sandbox an.
//  - Eine schmale Brücke (preload.cjs): zwei Schalter, Vollbild und Online, je ein Wahrheitswert, dazu Updates suchen und
//    der Neustart in ein fertiges Update. Sonst kann die Seite den Rechner nicht erreichen.
//  - Inhalte kommen über ein eigenes Protokoll app://, das nur Dateien aus dem Ordner "game" ausliefert.
//  - Navigation, neue Fenster, Downloads und alle Berechtigungsanfragen werden abgelehnt.
//  - Alle Anfragen der Seite außer app:// werden blockiert. Nur dieser Prozess fragt GitHub nach neuen Versionen
//    (aktualisierung.js), über eine eigene, getrennte Sitzung ohne Cookies.
//  - Direkte Verbindungen zu Mitspielern (WebRTC) sind gesperrt, bis jemand
//    im Menü eine Online-Gruppe gründet oder ihr beitritt, und danach wieder.
//  - Entwicklerwerkzeuge nur außerhalb der gepackten Exe.

const { spawn } = require('node:child_process');
const { app, BrowserWindow, Menu, ipcMain, protocol, session } = require('electron');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs/promises');

const { SCHEME, HOST, resolveGameFile } = require('./protocol.js');
const { Aktualisierer, helferZiel, orte, ersetze } = require('./aktualisierung.js');

const GAME_DIR = path.join(__dirname, 'game');
const START_URL = `${SCHEME}://${HOST}/index.html`;

// Im eigenen WLAN sollen sich zwei Rechner auch ohne Umweg finden: Der Einladungscode enthält dafür die lokale Adresse
// statt eines Ersatznamens, den Windows-Firewalls oft nicht auflösen lassen.
const ausgeschaltet = [app.commandLine.getSwitchValue('disable-features'), 'WebRtcHideLocalIpsWithMdns'].filter(Boolean).join(',');
app.commandLine.appendSwitch('disable-features', ausgeschaltet);

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

const notFound = () => new Response('Nicht gefunden', { status: 404 });

function registerProtocol() {
  protocol.handle(SCHEME, async (request) => {
    const hit = resolveGameFile(GAME_DIR, request.url);
    if (!hit) return notFound();
    try {
      const body = await fs.readFile(hit.file);
      return new Response(body, { headers: { 'content-type': hit.type, 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' } });
    } catch {
      return notFound();
    }
  });
}

function lockDownSession() {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, _perm, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);
  ses.on('will-download', (event) => event.preventDefault());
  // Alles, was nicht aus dem eigenen Spielordner kommt, wird blockiert.
  ses.webRequest.onBeforeRequest((details, callback) => {
    const ok = details.url.startsWith(`${SCHEME}://${HOST}/`) || details.url.startsWith('devtools://');
    callback({ cancel: !ok });
  });
}

let win = null;

function setzeVollbild(an) {
  if (win && win.isFullScreen() !== an) win.setFullScreen(an);
}

/** Direkte Verbindungen nur, solange online gespielt wird; dann läuft das Spiel auch weiter, wenn das Fenster verdeckt ist. */
function setzeOnline(an) {
  win.webContents.setWebRTCIPHandlingPolicy(an ? 'default' : 'disable_non_proxied_udp');
  win.webContents.setBackgroundThrottling(!an);
}

// Nur die eigene Spielseite darf umschalten, und nur mit einem echten Wahrheitswert.
const erlaubt = (event, an) => win && event.sender === win.webContents && event.senderFrame?.url === START_URL && typeof an === 'boolean';
ipcMain.on('vollbild', (event, an) => { if (erlaubt(event, an)) setzeVollbild(an); });
ipcMain.handle('online', (event, an) => { if (erlaubt(event, an)) setzeOnline(an); });

/** Selbstaktualisierung, nur in der fertigen Exe. Deren Ort nennt der Starter in PORTABLE_EXECUTABLE_FILE. */
const EXE = app.isPackaged ? process.env.PORTABLE_EXECUTABLE_FILE : null;
const HELFER = '--ersetze-alte-version', NEUSTART = '--danach-starten';
const ZIEL = process.argv.includes(HELFER) ? helferZiel(EXE) : null; // gesetzt, wenn dieses Programm nur das Update einspielt
const weitergeben = process.argv.slice(1).filter((a) => a !== HELFER && a !== NEUSTART);
let aktualisierer = null, neustart = false;

const starteLos = (exe, argumente) => spawn(exe, argumente, { detached: true, stdio: 'ignore', cwd: path.dirname(exe) }).on('error', () => {}).unref();

const updateBereit = () => aktualisierer?.stand.art === 'bereit';
/** Was das Titelbild zeigt: installierte Version und Stand der Suche; 'aus' außerhalb der fertigen Exe. */
const updateStand = () => ({ aktuell: app.getVersion(), ...(aktualisierer?.stand ?? { art: 'aus' }) });

function starteAktualisierung() {
  if (!EXE) return;
  const netz = session.fromPartition('aktualisierung');
  aktualisierer = new Aktualisierer({
    exe: EXE, version: app.getVersion(), holen: (url, o) => netz.fetch(url, { ...o, credentials: 'omit' }),
    melde: () => { if (win && !win.isDestroyed()) win.webContents.send('update', updateStand()); },
  });
  aktualisierer.starte();
}
ipcMain.handle('update-stand', (event) => (erlaubt(event, true) ? updateStand() : null));
ipcMain.on('update-suchen', (event) => { if (erlaubt(event, true)) aktualisierer?.suche().catch(() => {}); }); // das Ergebnis meldet `melde`
ipcMain.on('update-neustart', (event) => { if (erlaubt(event, true) && updateBereit()) { neustart = true; app.quit(); } });
app.on('will-quit', () => { if (updateBereit()) starteLos(orte(EXE).paket, [HELFER, ...(neustart ? [NEUSTART] : []), ...weitergeben]); });

/** Der Helfer zeigt kein Fenster. Misslingt der Tausch, startet einfach wieder die alte Version. */
async function spieleUpdateEin() {
  await ersetze(EXE, ZIEL).catch(() => {});
  if (process.argv.includes(NEUSTART)) starteLos(ZIEL, weitergeben);
  app.exit();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 880,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0d0a1c',
    title: 'Sonnensplitter',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });

  const wc = win.webContents;
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('will-navigate', (event, url) => {
    if (url !== START_URL) event.preventDefault();
  });
  wc.on('will-attach-webview', (event) => event.preventDefault());

  // F11 oder Alt+Eingabe: Vollbild; Strg+R und F5 (Neuladen mitten im Run) abfangen
  wc.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      if (!input.isAutoRepeat) setzeVollbild(!win.isFullScreen());
      event.preventDefault();
    } else if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
      event.preventDefault();
    }
  });

  // Die Seite erfährt jeden Wechsel, egal wodurch er ausgelöst wurde.
  win.on('enter-full-screen', () => wc.send('vollbild', true));
  win.on('leave-full-screen', () => wc.send('vollbild', false));

  setzeOnline(false);
  win.once('ready-to-show', () => win.show());
  win.loadURL(START_URL);
}

app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

// Links nie in der App öffnen; das Spiel enthält keine, dies ist nur eine Absicherung.
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
});

// Nur eine Instanz des Spiels gleichzeitig: eine zweite holt das vorhandene Fenster nach vorn.
if (ZIEL) {
  app.setPath('userData', path.join(os.tmpdir(), 'sonnensplitter-update'));
  spieleUpdateEin();
} else if (app.requestSingleInstanceLock()) {
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    registerProtocol();
    lockDownSession();
    createWindow();
    starteAktualisierung();
  });
  app.on('window-all-closed', () => app.quit());
} else {
  app.quit();
}

