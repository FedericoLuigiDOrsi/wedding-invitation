import './styles/map-scene.css';
import './styles/luoghi-s1b.css';

// INV-MAP-001 · F05/F08/F19: un'unica illustrazione in 7 pezzi (chiesa, 5 isole di sentiero con il loro bosco, villa) che si compone scendendo.
// Lo stage è sticky in CSS; qui si calcola l'avanzamento 0..1 e da lì un "fronte" che scende lungo la tela. Ogni pezzo ha una finestra d'ingresso
// che parte un poco prima che il suo corpo (10%–90% della massa, data-from/data-to) arrivi nello schermo e si sovrappone a quella del pezzo
// precedente: --reveal 0..1 con easing smoothstep, letto dal CSS solo per opacity e transform. La chiesa entra con la scena, la villa porta con sé il suo blocco.
// Il fronte segue lo scroll con un piccolo inseguimento (niente scatti con lo scroll a tacche) e lo stage scorre (solo transform) per tenerlo in vista.
const FRONT = { from: 0.04, span: 0.8 };   // avanzamento in cui il fronte va dall'inizio del primo ingresso alla fine dell'ultimo
const FRONT_IN_VIEW = 0.62;                // dove sta il fronte nello schermo, in frazione dell'altezza dello stage
const WINDOW = { lead: 0.3, body: 0.8, min: 0.35 };   // anticipo, durata (frazione del corpo del pezzo) e durata minima, in altezze di stage
const CHURCH = { at: 0.9, span: 0.7 };     // la chiesa entra con la scena: da quando la scena è al 90% dello schermo, per il 70% della sua altezza
const FOLLOW = 0.16;                       // quanto del fronte si recupera a ogni fotogramma (a 60 fps: circa 0,1 s per mezza strada)
const SETTLED = 0.2;                       // px: sotto questa distanza il fronte è arrivato

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = t => t * t * (3 - 2 * t);

function start() {
  const scene = document.querySelector('.map-scene');
  if (!scene) return;
  const controller = new AbortController();
  const signal = controller.signal;
  let renderFrame = 0, readyFrame = 0, ticking = false, running = false, lastTime = 0;
  const stage = scene.querySelector('.map-stage');
  const canvas = scene.querySelector('.map-canvas');
  const art = scene.querySelector('.map-art');
  const pieces = [...scene.querySelectorAll('.map-piece')];
  const church = pieces[0], villa = pieces[pieces.length - 1];
  const villaLabel = scene.querySelector('.map-label-villa');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let box = null, target = 0, front = 0, enter = 1;

  const armed = () => scene.classList.contains('is-armed');
  // Misure in px della tela (immuni allo scorrimento dello stage, che è un transform).
  function layout() {
    const stageHeight = stage.clientHeight;
    const lead = stageHeight * WINDOW.lead;
    const spans = pieces.map(piece => {
      const from = art.offsetTop + art.offsetHeight * piece.dataset.from / 100;
      const to = art.offsetTop + art.offsetHeight * piece.dataset.to / 100;
      const start = from - lead;
      return { start, end: start + Math.max((to - from) * WINDOW.body, stageHeight * WINDOW.min) };
    });
    box = { stage: stageHeight, canvas: canvas.offsetHeight, spans, first: spans[1].start, last: spans[spans.length - 1].end };
    // F33: a fine scena il fronte non porta la tela fino in fondo (il blocco del ricevimento, sotto la villa, restava fuori schermo): il resto si recupera piano piano lungo tutta la discesa.
    box.lift = Math.max(0, box.canvas - box.stage - Math.max(0, box.last - box.stage * FRONT_IN_VIEW));
  }

  function measure() {
    const rect = scene.getBoundingClientRect();
    const run = scene.offsetHeight - stage.offsetHeight;
    const progress = run > 0 ? clamp(-rect.top / run) : 1;
    target = box.first + (box.last - box.first) * clamp((progress - FRONT.from) / FRONT.span);
    enter = clamp((innerHeight * CHURCH.at - rect.top) / (innerHeight * CHURCH.span));
  }

  function paint() {
    const lift = box.lift * clamp((front - box.first) / (box.last - box.first));
    const pan = clamp(front - box.stage * FRONT_IN_VIEW + lift, 0, Math.max(0, box.canvas - box.stage));
    canvas.style.transform = `translate3d(0, ${-pan.toFixed(1)}px, 0)`;
    church.style.setProperty('--reveal', smooth(enter).toFixed(3));
    canvas.style.setProperty('--reveal-chiesa', smooth(enter).toFixed(3));
    pieces.forEach((piece, i) => {
      if (i === 0) return;
      const { start, end } = box.spans[i];
      piece.style.setProperty('--reveal', smooth(clamp((front - start) / (end - start))).toFixed(3));
    });
    villaLabel.style.setProperty('--reveal', villa.style.getPropertyValue('--reveal'));
    canvas.style.setProperty('--reveal-villa', villa.style.getPropertyValue('--reveal'));   // F37: il tasto sulla villa entra dopo l'edificio
  }

  // Un fotogramma: il fronte rincorre il bersaglio; si ferma da solo quando è arrivato.
  function step(time) {
    renderFrame = 0;
    if (!armed() || !box) { running = false; return; }
    const dt = lastTime ? Math.min(time - lastTime, 64) : 16.7;
    lastTime = time;
    front += (target - front) * (1 - Math.pow(1 - FOLLOW, dt / 16.7));
    if (Math.abs(target - front) < SETTLED) front = target;
    paint();
    if (front !== target) { renderFrame = requestAnimationFrame(step); } else { running = false; lastTime = 0; }
  }
  function schedule() {
    if (!armed() || !box) return;
    measure();
    if (!running) { running = true; renderFrame = requestAnimationFrame(step); }
  }
  // Salto (primo disegno, ridimensionamento): nessun inseguimento.
  function snap() {
    if (!armed() || !box) return;
    measure();
    front = target;
    paint();
  }

  // Versione statica: illustrazione già composta, nessuno scorrimento.
  function settle() {
    cancelAnimationFrame(renderFrame);
    running = false;
    canvas.style.removeProperty('transform');
    ['--reveal-chiesa', '--reveal-villa'].forEach(name => canvas.style.removeProperty(name));
    [villaLabel, ...pieces].forEach(el => el.style.removeProperty('--reveal'));
  }

  function arm() {
    if (reduce.matches) { scene.classList.remove('is-armed', 'is-ready'); settle(); return; }
    // Prima la classe, poi la misura: lo stage sticky e gli stati nascosti nascono insieme.
    scene.classList.add('is-armed');
    layout();
    snap();
    readyFrame = requestAnimationFrame(() => { readyFrame = requestAnimationFrame(() => { if (armed()) scene.classList.add('is-ready'); }); });
  }

  arm();
  // Le immagini si scaricano solo quando la scena è vicina (budget di peso della pagina iniziale), tutte insieme: la villa è pronta prima che lo stage scorra fin lì.
  const loadImages = () => scene.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
  const nearby = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    loadImages();
    nearby.disconnect();
  }, { rootMargin: getComputedStyle(document.documentElement).getPropertyValue('--map-nearby').trim() });
  // si osserva dal primo scroll: appena caricata, la pagina non ha ancora lo spazio dei capitoli e la scena sembra più vicina di quanto sia
  addEventListener('scroll', () => nearby.observe(scene), { once: true, passive: true, signal });
  addEventListener('scroll', schedule, { passive: true, signal });
  addEventListener('resize', () => { if (armed()) { layout(); snap(); } }, { signal });
  // le misure dipendono dalle immagini: si rifanno quando arrivano (sono lazy)
  pieces.forEach(img => img.addEventListener('load', () => { if (armed()) { layout(); snap(); } }, { signal }));
  // chi naviga da tastiera vede sempre il pulsante che ha il focus
  scene.addEventListener('focusin', event => {
    if (!armed() || !(villaLabel.contains(event.target) || event.target.closest?.('.luogo-pill[data-luogo="villa"]'))) return;
    const end = scene.getBoundingClientRect().top + scrollY + scene.offsetHeight - stage.offsetHeight;
    if (scrollY < end) scrollTo(0, end);
  }, { signal });
  reduce.addEventListener('change', arm, { signal });
  return () => { controller.abort(); nearby.disconnect(); cancelAnimationFrame(renderFrame); cancelAnimationFrame(readyFrame); };
}

// F37: la scena a 7 pezzi è la predefinita («F33 con pin»: i tasti di F36 su chiesa e villa, src/luoghi-s1b.js; «F33 a due colonne»: i testi e i pulsanti di prima);
// S1b (src/luoghi-s1b.js, caricato a parte) resta nel pannello ?prova → Luoghi, nella scheda o senza.
const isPieces = () => ['f33', 'f33p'].includes(document.documentElement.dataset.luoghi);
let disposeMap = null;
function sync() {
  const pieces = isPieces();
  if (pieces && !disposeMap) disposeMap = start();
  else if (!pieces && disposeMap) {
    disposeMap();
    disposeMap = null;
    const scene = document.querySelector('.map-scene');
    scene.classList.remove('is-armed', 'is-ready');
    const canvas = scene.querySelector('.map-canvas');
    canvas.style.removeProperty('transform');
    ['--reveal-chiesa', '--reveal-villa'].forEach(name => canvas.style.removeProperty(name));
    scene.querySelectorAll('.map-piece, .map-label-villa').forEach(el => el.style.removeProperty('--reveal'));
  }
  // i pin (f33p) e la scena S1b vivono nello stesso modulo: a ogni cambio si disarma e si riarma
  import('./luoghi-s1b.js').then(m => { m.disarm(); m.arm(); });
}
sync();
document.addEventListener('luoghi:change', sync);
addEventListener('pagehide', event => { if (!event.persisted) disposeMap?.(); });
if (import.meta.hot) import.meta.hot.dispose(() => disposeMap?.());
