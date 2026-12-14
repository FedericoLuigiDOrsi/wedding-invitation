// Scena decorativa del hero: ogni elemento è un file singolo della libreria.
// x, y = centro in % del hero; w = larghezza in % del hero; rot = gradi; flip = specchio; z = livello;
// motion = 'breath' (peonia che respira) | 'sway' (ondeggia) | 'fall' (cade) | 'flutter' (batte appena) | 'flight' (vola e si posa) | nulla.
// F03 (composizione F04-hero): due masse in diagonale, alto a sinistra e basso a destra; il centro resta libero per sigillo, nomi e data.
import { withLayout } from './layout.js';
const L = '/library/';
const BASE = [
  // massa alto a sinistra: peonia grande, foglie, un bocciolo
  { src: L + 'fogliame-v2/foglie-larghe-01.webp', x: 14, y: 7, w: 40, rot: -28, z: 1, motion: 'sway', n: 0 },
  { src: L + 'fiori/fiore-04.webp', x: 8, y: 22, w: 24, rot: 14, z: 1 },
  { src: '/hero/peonia-alto.webp', x: 14, y: 6, w: 64, rot: 0, z: 2, motion: 'breath' },
  { src: L + 'fiori-grandi/bocciolo-con-stelo.webp', x: 6, y: 30, w: 15, rot: 160, z: 1 },
  // nastro dietro al sigillo
  { src: L + 'dettagli/dettaglio-09.webp', x: 50, y: 8.5, w: 40, rot: -6, z: 2 },
  { src: L + 'dettagli/dettaglio-10.webp', x: 60, y: 15, w: 13, rot: 8, z: 1 },
  // farfalla: posa a destra sopra la massa bassa, vola sotto i testi fino alla posa in basso a sinistra e torna (token --butterfly-*)
  { src: L + 'dettagli/dettaglio-07.webp', x: 92, y: 60, w: 15, rot: 0, z: 3, motion: 'flight' }, // inclinazione nei token --butterfly-tilt-*
  // massa basso a destra: peonia pesca, peonia malva sopra, foglie, ramo d'ulivo verso il centro
  { src: L + 'fogliame-v2/foglie-larghe-02.webp', x: 77, y: 95, w: 36, rot: 32, flip: true, z: 1, motion: 'sway', n: 1 },
  { src: L + 'fiori/fiore-04.webp', x: 97, y: 87, w: 20, rot: -22, flip: true, z: 1 },
  { src: L + 'fogliame-v2/ulivo-olive-01.webp', x: 66, y: 91, w: 22, rot: -48, z: 1 },
  { src: '/hero/peonia-mauve.webp', x: 97, y: 82, w: 32, rot: -8, z: 2 },
  { src: '/hero/peonia-basso.webp', x: 87, y: 96, w: 58, rot: 0, z: 3, motion: 'breath' },
  // F12: petali che cadono a turno (due o tre in volo): partono nascosti dietro il sigillo o la peonia in alto,
  // escono verso la corsia laterale (drift, in % della tela) e scendono lungo il bordo, lontano da nomi e data.
  // Niente rot/flip sui petali: ruoterebbero anche la traiettoria; il giro del petalo è già nella caduta.
  { src: L + 'dettagli/dettaglio-01.webp', x: 47, y: 11, w: 7, rot: 0, z: 1, motion: 'fall', n: 0, drift: -38 },
  { src: L + 'dettagli/dettaglio-03.webp', x: 54, y: 12, w: 9, rot: 0, z: 1, motion: 'fall', n: 1, drift: 38 },
  { src: L + 'dettagli/dettaglio-02.webp', x: 20, y: 7, w: 10, rot: 0, z: 1, motion: 'fall', n: 2, drift: -13 },
  { src: L + 'dettagli/dettaglio-01.webp', x: 51, y: 10, w: 6, rot: 0, z: 1, motion: 'fall', n: 3, drift: 42 },
];
export const HERO_SCENE = withLayout('hero', BASE);
