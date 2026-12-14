// Il viaggio dei fiori: flora per capitolo (vedi specs/NARRATIVA-SCROLL.md). x, y = centro in % della sezione; w = larghezza in %.
// F03 (composizioni F04): due masse in diagonale, alto a sinistra e basso a destra, centro libero; niente elementi piccoli sparsi.
import { withLayout } from './layout.js';
const L = '/library/';
const BASE = [
  // F48: il countdown resta senza fiori; il respiro sotto la peonia del hero sta in main.css (.countdown-section).
  { id: 'giorno', pad: 'both', selector: '.date-section', items: [
    // basso a destra: peonia pesca con bocciolo e foglie (F04-countdown-data)
    { src: L + 'fiori-grandi/bocciolo-con-stelo.webp', x: 84, y: 90, w: 13, rot: -24, z: 1, motion: 'sway', n: 4 },
    { src: '/hero/peonia-basso.webp', x: 98, y: 94, w: 36, rot: 0, z: 2 },
  ] },
  { id: 'giornata', selector: 'main > section[aria-labelledby="program-title"]', items: [
    // alto a sinistra un bocciolo con foglie (F48: tolto il ramoscello fiorito in basso a destra)
    { src: L + 'fiori-grandi/bocciolo-con-stelo.webp', x: 4, y: 4, w: 16, rot: 150, z: 1, motion: 'sway', n: 2 },
  ] },
  { id: 'risposta', pad: 'both', selector: 'main > section[aria-labelledby="rsvp-title"]', items: [
    { src: L + 'ornamenti/ornamento-01.webp', x: 50, y: 3, w: 52, rot: 0, z: 1 },
  ] },
  { id: 'chiusura', pad: 'top', selector: 'main > section[aria-labelledby="calendar-title"]', items: [
    // alto a sinistra peonie, basso a destra un ramo d'ulivo leggero (F04-calendario)
    { src: L + 'fiori-grandi/grappolo-due-peonie-e-bocciolo.webp', x: 4, y: 3, w: 22, rot: 120, z: 1, motion: 'sway', n: 1 },
    { src: L + 'fogliame-v2/ulivo-olive-01.webp', x: 98, y: 99, w: 18, rot: -40, z: 1 },
  ] },
  { id: 'saluto', pad: 'bottom', selector: 'footer', items: [
    { src: L + 'fogliame-v2/albero-ulivo.webp', x: 12, y: 88, w: 24, rot: 0, z: 1, motion: 'sway', n: 2 },
    { src: L + 'fogliame-v2/arbusto-fiorito.webp', x: 89, y: 88, w: 20, rot: 0, z: 1 },
  ] },
];
export const JOURNEY = BASE.map(chapter => ({ ...chapter, items: withLayout(chapter.id, chapter.items) }));
