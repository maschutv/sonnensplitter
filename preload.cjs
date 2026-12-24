// Einzige Brücke zwischen Spielseite und Fenster: Vollbild an/aus samt Rückmeldung, Online an/aus und der Neustart in ein
// fertig geladenes Update. Mehr darf die Seite nicht; übergeben werden nur Wahrheitswerte, zurück kommt die Versionsnummer.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fenster', {
  vollbild: (an) => ipcRenderer.send('vollbild', an === true),
  online: (an) => ipcRenderer.invoke('online', an === true),
  /** fn(version), sobald eine neue Version bereitliegt */
  beiUpdate: (fn) => { const melde = (v) => { if (typeof v === 'string') fn(v); }; ipcRenderer.on('update', (_ereignis, v) => melde(v)); ipcRenderer.invoke('update-stand').then(melde); },
  neustart: () => ipcRenderer.send('update-neustart'),
  beiWechsel: (fn) => { ipcRenderer.on('vollbild', (_ereignis, an) => fn(an === true)); },
});
