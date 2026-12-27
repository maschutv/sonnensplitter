// Bündnisse: Zwei Fähigkeiten desselben Helden, beide ab Stufe BUND_AB, verschmelzen über eine eigene Karte zu etwas Neuem.
// Beide wirken weiter wie bisher; was dazukommt, steht in spiel/faehigkeiten.js.

export const BUND_AB = 3;

export const BUENDE = {
  vulkan: { held: 'bram', paar: ['meteor', 'spalte'], name: 'Vulkanschlag', text: 'Jeder Meteor reißt den Boden in drei Richtungen auf.' },
  schmiede: { held: 'bram', paar: ['hammer', 'funken'], name: 'Funkenschmiede', text: 'Der Springhammer schlägt bei jedem Treffer zwei Funken.' },
  glutbahn: { held: 'bram', paar: ['lanze', 'spalte'], name: 'Glutbahn', text: 'Wo die Sonnenlanze trifft, brennt der Boden weiter.' },
  klingenregen: { held: 'liss', paar: ['klingen', 'federn'], name: 'Klingenregen', text: 'Dein Klingenkranz schleudert immer wieder Federn nach außen.' },
  mondfang: { held: 'liss', paar: ['sichel', 'klingen'], name: 'Mondfang', text: 'Fängst du eine Sichel, zerschneidet ein Kreis alles ringsum.' },
  schattensturm: { held: 'liss', paar: ['echo', 'sturm'], name: 'Schattensturm', text: 'Wo dein Schatten schneidet, bleibt ein kleiner Wirbel zurück.' },
  faulbluete: { held: 'oona', paar: ['pilz', 'sporen'], name: 'Faulblüte', text: 'Platzende Lockpilze hinterlassen eine Giftwolke.' },
  dornranken: { held: 'oona', paar: ['ranken', 'dornen'], name: 'Dornranken', text: 'Unter jedem gepackten Gegner brechen Dornen hervor.' },
  geisterlicht: { held: 'oona', paar: ['irrlicht', 'sporen'], name: 'Geisterlicht', text: 'Irrlichter entzünden das Gift: Vergiftete zerplatzen im Licht.' },
  ueberspannung: { held: 'tikk', paar: ['blitz', 'turm'], name: 'Überspannung', text: 'Mit jedem Kettenblitz blitzt es auch aus deinen Türmen.' },
  frostminen: { held: 'tikk', paar: ['minen', 'frost'], name: 'Frostminen', text: 'Splitterminen lassen alles in ihrer Nähe gefrieren.' },
  stromrad: { held: 'tikk', paar: ['zahnrad', 'blitz'], name: 'Stromrad', text: 'Zahnräder geben beim Aufprall Blitze an die Nachbarn weiter.' },
};
export const buendeVon = (held) => Object.keys(BUENDE).filter((id) => BUENDE[id].held === held);
