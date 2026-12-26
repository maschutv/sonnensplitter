// Einzige Brücke zwischen Spielseite und Fenster: Vollbild an/aus samt Rückmeldung, Online an/aus, nach Updates suchen
// und der Neustart in ein fertig geladenes. Mehr darf die Seite nicht; übergeben werden nur Wahrheitswerte, zurück kommt der Update-Stand.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fenster', {
  vollbild: (an) => ipcRenderer.send('vollbild', an === true),
  online: (an) => ipcRenderer.invoke('online', an === true),
  /** fn({ aktuell, art, version, anteil }): sofort und bei jeder Änderung */
  beiUpdate: (fn) => { ipcRenderer.on('update', (_ereignis, stand) => fn(stand)); ipcRenderer.invoke('update-stand').then((stand) => { if (stand) fn(stand); }); },
  sucheUpdate: () => ipcRenderer.send('update-suchen'),
  neustart: () => ipcRenderer.send('update-neustart'),
  beiWechsel: (fn) => { ipcRenderer.on('vollbild', (_ereignis, an) => fn(an === true)); },
});
