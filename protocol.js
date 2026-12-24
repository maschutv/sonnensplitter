// Abbildung von app://-Adressen auf Dateien im Spielordner.
// Eigenes Modul ohne Electron-Abhängigkeit, damit es sich testen lässt.

const path = require('node:path');

const SCHEME = 'app';
const HOST = 'sonnensplitter';

// Nur diese Dateitypen werden ausgeliefert; alles andere gilt als nicht vorhanden.
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.bin': 'application/octet-stream',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

/**
 * Liefert { file, type } für eine erlaubte Datei im Spielordner, sonst null.
 * Abgewiesen werden: fremde Hosts, Pfade außerhalb von gameDir, unbekannte Dateitypen.
 */
function resolveGameFile(gameDir, requestUrl) {
  let url;
  try {
    url = new URL(requestUrl);
  } catch {
    return null;
  }
  if (url.protocol !== SCHEME + ':' || url.host !== HOST) return null;
  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  if (rel.includes('\0')) return null;
  const root = path.resolve(gameDir);
  const file = path.resolve(root, '.' + path.posix.normalize('/' + rel));
  if (!file.startsWith(root + path.sep)) return null;
  const type = MIME[path.extname(file).toLowerCase()];
  return type ? { file, type } : null;
}

module.exports = { SCHEME, HOST, resolveGameFile };
