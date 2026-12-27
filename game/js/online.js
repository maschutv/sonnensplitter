// Verbindet eine Online-Runde (Gastgeber oder Gast) mit Menüs, Anzeige und Grafik.
//
// Beide Rollen rufen dieselben Funktionen (`tu` in netz/gastgeber.js und netz/gast.js). Was das Spiel dafür braucht,
// reicht main.js als `spiel` herein: { stand, schirme, anzeige, klang, blende, betrete(G), abschnitt(G), modus(m), abschluss(sieg, abgebrochen), heim(ziel) }

import { Gastgeber } from './netz/gastgeber.js';
import { Gast } from './netz/gast.js';
import { Leitung } from './netz/leitung.js';
import { Raumansicht } from './ui/raum.js';
import { ausruestung, trage } from './core/speicher.js';

const GRUND = {
  verloren: 'Die Verbindung ist abgebrochen.', regel: 'Die Verbindung wurde beendet, weil unverständliche Daten ankamen.', zu: 'Der Gastgeber hat die Gruppe geschlossen.',
  fassung: 'Ihr habt verschiedene Versionen des Spiels. Beide brauchen dieselbe Datei.', voll: 'Die Gruppe ist schon voll.', laeuft: 'Die Gruppe spielt gerade. Versuche es danach noch einmal.',
};
const neueLeitung = (rolle, bei) => new Leitung(rolle, bei);

export class Online {
  constructor(spiel) {
    this.spiel = spiel; this.runde = null; const { stand, schirme } = spiel;
    this.ansicht = new Raumansicht(stand, {
      sichere: () => spiel.sichere(), gruende: () => this.gruende(), tritt: (code) => this.tritt(code), verlasse: () => this.verlasse(), ladeEin: () => this.ladeEin(), bestaetige: (a) => this.bestaetige(a),
      held: (id) => { stand.held = id; spiel.sichere(); this.runde.waehleHeld(id, ausruestung(stand, id)); spiel.klang.menue('klick'); }, waffe: (nr) => { if (!trage(stand, stand.held, nr)) return; spiel.sichere(); this.runde.waehleHeld(stand.held, ausruestung(stand, stand.held)); this.zeigeRaum(); spiel.klang.menue('klick'); }, modi: () => schirme.oeffne('modi'), starte: () => this.runde.starte(),
    });
    addEventListener('pagehide', () => this.runde?.schliesse());
  }

  get gastgeber() { return this.runde instanceof Gastgeber; }
  get laeuft() { return !!this.runde?.G; }
  get ich() { const { stand } = this.spiel; return { name: stand.name || 'Namenlos', held: stand.held, gekauft: ausruestung(stand, stand.held) }; }

  // ---------------------------------------------------------------- Zusammenfinden
  async gruende() {
    await globalThis.fenster?.online(true);
    this.runde = new Gastgeber(this.ich, this.spiel.schirme.modi.modus(), this.tu(), neueLeitung); this.ansicht.einladung(null); this.ansicht.meldung(''); this.zeigeRaum(); this.spiel.schirme.oeffne('raum');
  }
  async tritt(code) {
    this.ansicht.online({ meldung: 'Einen Moment …', sucht: true }); let runde = null;
    try {
      await globalThis.fenster?.online(true);
      runde = this.runde = new Gast(this.ich, this.tu(), neueLeitung); const antwort = await runde.beitreten(code);
      if (this.runde === runde) this.ansicht.online({ antwort, meldung: 'Warte auf den Gastgeber …' });
    } catch (e) { if (this.runde === runde) { this.beende(); this.ansicht.online({ meldung: e.message }); } }
  }
  async ladeEin() {
    const { runde } = this; this.ansicht.einladung(null); this.ansicht.meldung('Einladung wird erstellt …');
    try { const code = await runde.lade(); if (this.runde === runde) { this.ansicht.einladung(code); this.ansicht.meldung(''); } } catch (e) { this.ansicht.meldung(e.message); }
  }
  async bestaetige(antwort) {
    this.ansicht.verbindet(true); this.ansicht.meldung('Verbinde …'); clearTimeout(this.uhr);
    this.uhr = setTimeout(() => { if (this.runde?.einladung) { this.ansicht.verbindet(false); this.ansicht.meldung('Noch keine Verbindung. Klappt es nicht, erstelle eine neue Einladung. Manche Anschlüsse, etwa im Handynetz, lassen keine direkte Verbindung zu.'); } }, 15000);
    try { await this.runde.bestaetige(antwort); } catch (e) { clearTimeout(this.uhr); this.ansicht.verbindet(false); this.ansicht.meldung(e.message); }
  }

  zeigeRaum() {
    const r = this.runde, sitze = r.sitze.map(({ name, held }) => ({ name, held }));
    this.ansicht.zeige({ sitze, du: r.du ?? 0, modus: r.modus, gastgeber: this.gastgeber });
  }

  /** Nach einer Auswahl im Spielarten-Menü zurück in den Raum. */
  uebernimmModus() { if (this.gastgeber) this.runde.waehleModus(this.spiel.schirme.modi.modus()); }

  /** Der Spieler verlässt die Gruppe selbst. */
  verlasse() { const lief = this.laeuft; this.beende(); this.ansicht.online(); if (lief) this.spiel.heim('titel'); else this.spiel.schirme.oeffne('titel'); }
  beende() { clearTimeout(this.uhr); this.runde?.schliesse(); this.runde = null; setTimeout(() => { if (!this.runde) globalThis.fenster?.online(false); }, 400); }

  // ---------------------------------------------------------------- Was die Runde meldet
  tu() {
    const { spiel } = this, { schirme, anzeige } = spiel; let hand = false, steht = false, pause = null, anfang = false, da = '';
    /** Was dieser Bildschirm jetzt zeigt: die eigenen Karten zuerst, dann eine Pause, sonst das Spiel. */
    const stelle = () => {
      const soll = hand || (steht && pause === null) ? 'wahl' : pause !== null ? 'pause' : 'spiel'; if (soll === da) return; da = soll;
      const { G } = this.runde; if (soll === 'spiel') { if (anfang) anzeige.erinnere(); anfang = false; schirme.oeffne(null); spiel.modus('spiel'); return; }
      spiel.modus('halt'); if (soll === 'pause') return schirme.pause(G, { wer: pause === G.ich.nr ? '' : G.spieler[pause].name, darf: this.gastgeber || pause === G.ich.nr, gastgeber: this.gastgeber });
      schirme.wahl.oeffne([G.ich]); if (!hand) schirme.wahl.fertig(G.ich); schirme.oeffne('wahl');
    };
    const neu = () => { hand = steht = anfang = false; pause = null; da = ''; };
    return {
      raum: (grund) => {
        if (this.gastgeber && !this.runde.einladung) { clearTimeout(this.uhr); this.ansicht.einladung(null); this.ansicht.meldung(grund ? GRUND[grund] : ''); }
        this.zeigeRaum(); if (spiel.imSpiel) spiel.heim('raum'); else if (schirme.jetzt === 'online') schirme.oeffne('raum');
      },
      beginne: (G) => spiel.betrete(G), abschnitt: () => spiel.abschnitt(this.runde.G), los: () => { neu(); stelle(); },
      wahl: (s, karten) => {
        hand = true; anfang ||= karten.art === 'start'; stelle(); const r = this.runde, gast = !this.gastgeber;
        const klang = () => spiel.klang.menue('wahl');
        schirme.wahl.zeige(s, karten, gast ? { nimm: (i) => { klang(); r.karte(karten, i); }, mische: () => r.mische(karten), merke: (i) => r.merke(karten, i), verbanne: (i) => r.verbanne(karten, i), auslosen: () => { klang(); r.auslosen(karten); } } : { nimm: (i) => { klang(); r.austeilung?.nimm(s, i, karten.id); }, mische: () => r.austeilung?.mische(s, karten.id), merke: (i) => r.austeilung?.merke(s, i, karten.id), verbanne: (i) => r.austeilung?.verbanne(s, i, karten.id), auslosen: () => { klang(); r.austeilung?.auslosen(s, karten.id); } });
      },
      wahlFertig: () => { hand = false; if (steht) schirme.wahl.fertig(this.runde.G.ich); stelle(); },
      wartet: (nrn, still) => { const { G } = this.runde; steht = still; stelle(); if (da === 'wahl') schirme.wahl.wartet(nrn.filter((n) => n !== G.ich.nr).map((n) => G.spieler[n].name)); },
      pause: (nr) => { pause = nr; stelle(); },
      ausbau: () => anzeige.ausbau(this.runde.G), verlassen: (name) => { if (this.laeuft) anzeige.rufe(`${name} ist gegangen`, 'gefahr'); else this.ansicht.meldung(`${name} ist gegangen.`); },
      ende: (sieg, abgebrochen) => { neu(); spiel.abschluss(sieg, abgebrochen); },
      getrennt: (grund) => { const lief = spiel.imSpiel; this.beende(); this.ansicht.online({ meldung: GRUND[grund] ?? GRUND.verloren }); if (lief) spiel.heim('online'); else schirme.oeffne('online'); },
    };
  }

  // ---------------------------------------------------------------- Tasten und Knöpfe während des Spiels
  aktion(a, ein) { if (a === 'pause') this.pause(true); else if (a !== 'verlassen') this.runde.aktion(a, ein); }
  pause(an) { if (this.gastgeber) this.runde.pause(an ? 0 : null); else this.runde.pause(an); }
  aufgeben() { if (this.gastgeber) this.runde.beende(false, true); else this.verlasse(); }
}
