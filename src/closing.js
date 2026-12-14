// F31: chiusura della pagina. Si carica solo quando il footer è vicino (main.js): i due rami d'ulivo (data-src nel markup) e i tre petali arrivano allora,
// così il peso all'apertura non cambia. I tre petali nascono dietro il sigillo, escono di lato, scendono lungo i margini accanto ai nomi con deriva e rotazione
// dolci e sfumano prima di toccare i rami. Un'unica timeline GSAP (solo transform e opacity) registrata nel budget come dondolio: in pausa fuori schermo,
// conta in vista dentro la riserva di scroll. Con riduci-movimento i petali restano fermi, sparsi accanto ai nomi.
// Tutte le misure e i tempi stanno in tokens.css (blocco «F31»).
import { getMotionLib, registerSway } from './motion-budget.js';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const css = () => getComputedStyle(root);
const num = name => parseFloat(css().getPropertyValue(name));
const token = name => css().getPropertyValue(name).trim();
const PETALS = [1, 2, 3].map(n => ({ n, src: `/cornice/petalo-${n}.webp`, width: 120, height: [110, 98, 118][n - 1] }));

export function mountClosing(footer) {
  if (footer.dataset.closing) return () => {};
  footer.dataset.closing = 'on';
  const ground = footer.querySelector('.closing-ground');
  const layer = footer.querySelector('.closing-petals');
  const seal = footer.querySelector('.closing-seal');
  const names = footer.querySelector('.signature-names');
  for (const img of ground.querySelectorAll('img[data-src]')) img.src = img.dataset.src;
  const petals = PETALS.map(({ n, src, width, height }) => {
    const img = document.createElement('img');
    img.className = 'closing-petal'; img.alt = ''; img.decoding = 'async'; img.width = width; img.height = height; img.src = src;
    layer.append(img);
    return { n, img };
  });
  let timeline = null, unregister = null, frame = 0, alive = true, gsap = null;

  // posizioni in pixel dentro il footer: centro del sigillo (da dove partono), corsie accanto ai nomi, fondo della caduta (cima dei rami)
  function geometry() {
    const box = footer.getBoundingClientRect(), s = seal.getBoundingClientRect();
    const text = document.createRange(); text.selectNodeContents(names);
    const t = text.getBoundingClientRect();
    const half = Math.max(t.width / 2, 0), edge = box.width / 2, free = edge - half;
    const width = Math.min(num('--closing-petal-size') * parseFloat(css().fontSize), free * num('--closing-petal-fit'));
    const top = Math.min(...[...ground.querySelectorAll('img')].map(img => img.getBoundingClientRect().top - box.top));
    return { cx: edge, cy: s.top - box.top + s.height / 2, lane: half + free / 2, width, end: top };
  }

  function clear() {
    unregister?.(); unregister = null;
    timeline?.kill(); timeline = null;
    gsap?.set(petals.map(p => p.img), { clearProps: 'transform,opacity' });
  }

  function place(g) {
    for (const { img } of petals) {
      img.style.left = g.cx + 'px'; img.style.top = g.cy + 'px'; img.style.width = g.width + 'px';
    }
  }

  function still(g) {
    for (const { n, img } of petals) {
      const side = num(`--closing-petal-${n}-side`), fall = g.end - g.cy - g.width;
      img.style.transform = `translate(-50%, -50%) translate(${side * g.lane}px, ${fall * num(`--closing-petal-${n}-still-y`)}px) rotate(${num(`--closing-petal-${n}-still-rot`)}deg)`;
      img.style.opacity = '1';
    }
  }

  function play(g) {
    const master = gsap.timeline({ repeat: -1, paused: true });
    const fall = g.end - g.cy - g.width;
    for (const { n, img } of petals) {
      const side = num(`--closing-petal-${n}-side`), d = num(`--closing-petal-${n}-duration`), spin = num(`--closing-petal-${n}-spin`);
      const at = num(`--closing-petal-${n}-delay`), legs = num('--closing-petal-sway-legs'), drift = num('--closing-petal-sway');
      const fadeOut = num('--closing-petal-fade');
      gsap.set(img, { xPercent: -50, yPercent: -50 });
      master.fromTo(img, { x: 0 }, { x: side * g.lane, duration: d * num('--closing-petal-out'), ease: token('--gsap-closing-out') }, at);
      master.fromTo(img, { y: 0 }, { y: fall, duration: d, ease: token('--gsap-closing-fall') }, at);
      master.fromTo(img, { rotation: -spin }, { rotation: spin, duration: d, ease: token('--gsap-closing-sway') }, at);
      master.fromTo(img, { xPercent: -50 - drift }, { xPercent: -50 + drift, duration: d / legs, ease: token('--gsap-closing-sway'), repeat: legs - 1, yoyo: true }, at);
      master.fromTo(img, { opacity: 0 }, { opacity: 1, duration: d * num('--closing-petal-appear-length'), ease: token('--gsap-closing-sway'), immediateRender: true }, at + d * num('--closing-petal-appear-start'));
      master.fromTo(img, { opacity: 1 }, { opacity: 0, duration: d * fadeOut, ease: token('--gsap-closing-sway'), immediateRender: false }, at + d * (1 - fadeOut));
    }
    master.set({}, {}, num('--closing-cycle'));
    timeline = master;
    unregister = registerSway(layer, master);
  }

  async function build() {
    frame = 0;
    if (!alive) return;
    clear();
    const g = geometry();
    place(g);
    for (const { img } of petals) { img.style.transform = ''; img.style.opacity = ''; }
    if (reduce.matches) return still(g);
    gsap ??= await getMotionLib();
    if (!alive || reduce.matches) return;
    clear();
    play(g);
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(build); };
  const observer = new ResizeObserver(schedule);
  observer.observe(footer); observer.observe(names);
  reduce.addEventListener('change', schedule);
  schedule();
  return () => {
    alive = false; cancelAnimationFrame(frame); observer.disconnect(); reduce.removeEventListener('change', schedule);
    clear(); delete footer.dataset.closing; petals.forEach(p => p.img.remove());
  };
}
