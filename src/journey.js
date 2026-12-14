// Viaggio dei fiori: decori per capitolo che arrivano dal bordo con lo scroll. I tralci laterali sono stati tolti (F40).
import './styles/journey.css';
import { mountScene } from './scene.js';
import { JOURNEY } from './journey-scene.js';
import { motionToken, loadMotionLib } from './motion-budget.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function mountJourney() {
  loadMotionLib();
  document.documentElement.classList.add('journey-on');
  const main = document.querySelector('main');
  main.classList.add('journey-host');
  const chapters = [];
  const cleanup = [];
  const controller = new AbortController();
  const signal = controller.signal;
  let assembleFrame = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const chapter of JOURNEY) {
    const host = document.querySelector(chapter.selector);
    if (!host) continue;
    host.classList.add('journey-host');
    if (chapter.pad) (chapter.pad === 'both' ? ['top', 'bottom'] : [chapter.pad]).forEach(k => host.classList.add('pad-' + k));
    const layer = document.createElement('div');
    layer.className = 'journey-decor'; layer.setAttribute('aria-hidden', 'true');
    host.prepend(layer);
    cleanup.push(mountScene(layer, chapter.items, { lazy: true }));
    chapters.push({ host, layer });
  }
  // Assemblaggio "stop-motion" (ispirato a collage-broll): ogni capitolo parte vuoto e i pezzi arrivano uno alla volta,
  // a scatti, dal bordo più vicino. Tutto guidato dallo scroll (reversibile); niente video.
  const pieces = [];
  chapters.forEach(({ host, layer }) => {
    const els = [...layer.querySelectorAll('.decor')].filter(el => !el.querySelector('.m-fall'));
    els.forEach((el, k) => {
      const x = parseFloat(el.style.left), y = parseFloat(el.style.top);
      el.style.setProperty('--fx', x < 50 ? '-1' : '1');
      el.style.setProperty('--fy', y > 55 ? '0.6' : '-0.35');
      el.style.setProperty('--fr', String(((k % 2) ? 1 : -1) * motionToken('--assembly-angle')));
      pieces.push({ host, el, start: (k / (els.length + 1)) * 0.12, last: -1 });
    });
  });
  // icone del programma (segnaposto: brindisi, pranzo, torta); si "disegnano" con una tendina da sinistra, guidata dallo scroll
  const icons = ['brindisi', 'tavola', 'torta'];
  // Se la pagina ha già le sue icone (line-art SVG della sezione programma) non si aggiungono quelle segnaposto.
  document.querySelectorAll('main > section[aria-labelledby="program-title"] .timeline li:not(:has(.timeline-icon))').forEach((li, k) => {
    const img = document.createElement('img');
    img.className = 'timeline-icon'; img.src = `/library/icone/${icons[k % icons.length]}.webp`; img.alt = ''; img.setAttribute('aria-hidden', 'true'); img.loading = 'lazy';
    li.append(img); pieces.push({ host: li, el: img, start: 0, last: -1 });
  });
  function assemble() {
    const vh = innerHeight;
    for (const pc of pieces) {
      const top = pc.el.getBoundingClientRect().top;
      const start = top + scrollY - vh * 0.95;
      const end = Math.min(start + motionToken('--assembly-scroll-distance'), document.documentElement.scrollHeight - vh - motionToken('--assembly-end-clearance'));
      const p = clamp((scrollY - start) / Math.max(1, end - start));
      const raw = reduced.matches ? 1 : clamp((p - pc.start) / (1 - pc.start));
      const asm = raw;
      if (asm !== pc.last) { pc.last = asm; pc.el.style.setProperty('--asm', String(asm)); pc.el.classList.toggle('is-in', asm > 0); }
    }
  }
  const scheduleAssemble = () => { if (!assembleFrame) assembleFrame = requestAnimationFrame(() => { assembleFrame = 0; assemble(); }); };
  addEventListener('scroll', scheduleAssemble, { passive: true, signal });
  addEventListener('resize', scheduleAssemble, { signal }); assemble();

  reduced.addEventListener('change', assemble, { signal });
  return () => {
    controller.abort();
    cancelAnimationFrame(assembleFrame);
    cleanup.forEach(dispose => dispose());
    chapters.forEach(({host, layer}) => { layer.remove(); host.classList.remove('journey-host', 'pad-top', 'pad-bottom'); });
    main.classList.remove('journey-host'); document.documentElement.classList.remove('journey-on');
  };
}
