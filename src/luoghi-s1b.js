// F36/F37 · scena S1b dentro la scheda (voci «S1b nella scheda» e «S1b senza card»), e la stessa finestra del luogo per i pin sulla scena a pezzi F33 (voce «F33 con pin», alternativa): 8 pezzi che entrano uno alla volta scendendo, un tasto con il nome vicino a ciascun luogo e la finestra del luogo.
// Pezzi: si scaricano solo quando la scena è vicina (budget di peso), poi ognuno entra (GSAP: solo opacity e transform) quando il suo bordo alto sale nello schermo,
// sempre dopo il precedente (coda con sfasamento). Il tasto di ogni edificio si dissolve dopo il suo pezzo, poi fa un piccolo respiro ogni 6–8 s (budget condiviso).
// Finestra: le schede dei luoghi, che senza JavaScript sono un elenco sotto la scena, diventano dialog modali in uno strato fisso (focus trap, Esc, tocco fuori, ritorno del focus).
// Nella scena a pezzi i tasti sono copie di quelli di S1b messe in un livello sopra la tela (.map-pins): la loro comparsa la guida map-scene.js (--reveal-chiesa/--reveal-villa). Con riduci-movimento la scena è già composta e fissa; la finestra si apre senza animazione (CSS).
import { forgetSprout, getMotionLib, motionToken, registerSway, trackTween } from './motion-budget.js';
import { lockScroll, unlockScroll, pushWindow, popWindow } from './finestra.js';

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const token = name => getComputedStyle(root).getPropertyValue(name).trim();
const FOCUSABLE = 'a[href], button:not([hidden]):not([disabled])';
const isApple = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let state = null;
addEventListener('pagehide', event => { if (!event.persisted) disarm(); });
export const arm = () => { if (!state && root.dataset.luoghi !== 'f33') state = build(); };
export const disarm = () => { state?.dispose(); state = null; };

function build() {
  const section = document.querySelector('.luoghi-s1b');
  if (!section) return null;
  const pinned = root.dataset.luoghi === 'f33p';   // pin sulla scena a pezzi: niente pezzi S1b da animare
  const controller = new AbortController();
  const { signal } = controller;
  const pieces = pinned ? [] : [...section.querySelectorAll('.luoghi-pieces img.luoghi-piece')];
  let pins = null;
  if (pinned) {
    pins = document.createElement('div');
    pins.className = 'map-pins';
    section.querySelectorAll('.luogo-pill').forEach(pill => pins.append(pill.cloneNode(true)));
    document.querySelector('.map-canvas').append(pins);
  }
  const pills = [...(pins || section).querySelectorAll('.luogo-pill')];
  const home = document.querySelector('.luoghi-schede');
  const infos = [...home.querySelectorAll('.luogo-info')];
  const tweens = [];
  const motionCleanup = [];
  let cursor = 0, motionRun = 0, opener = null, current = null;

  // ——— finestra
  const layer = document.createElement('div');
  layer.className = 'luogo-layer';
  const preferred = isApple() ? 'apple' : 'google';
  infos.forEach(info => {
    info.setAttribute('role', 'dialog');
    info.setAttribute('aria-modal', 'true');
    info.hidden = true;
    info.tabIndex = -1;
    info.querySelector('.luogo-chiudi').hidden = false;
    // il preferito del dispositivo per primo (e pieno: main.js segna l'altro come secondario)
    const links = info.querySelector('.map-links');
    links.prepend(links.querySelector(`a[data-map="${preferred}"]`));
    layer.append(info);
  });
  document.body.append(layer);
  section.classList.add('is-js');
  home.classList.add('is-js');

  function open(info, pill) {
    opener = pill; current = info;
    pushWindow(close);   // F51 scheda 2: B1 indietro chiude, A1 pagina ferma dietro la finestra
    lockScroll();
    infos.forEach(item => { item.hidden = item !== info; });
    document.querySelector('main').inert = true;
    layer.classList.add('is-open');
    info.scrollTop = 0;
    info.focus({ preventScroll: true });   // il focus parte dalla finestra (leggerà il titolo); il primo Tab va al pulsante preferito
  }
  function close() {
    if (!current) return;
    layer.classList.remove('is-open');
    document.querySelector('main').inert = false;
    unlockScroll();
    opener?.focus({ preventScroll: true });
    current = null; opener = null;
    popWindow();
  }
  pills.forEach(pill => pill.addEventListener('click', event => {
    event.preventDefault();
    open(infos.find(info => info.dataset.luogo === pill.dataset.luogo), pill);
  }, { signal }));
  layer.addEventListener('click', event => { if (event.target === layer || event.target.closest('.luogo-chiudi')) close(); }, { signal });
  document.addEventListener('keydown', event => {
    if (!current) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab') return;
    const stops = [...current.querySelectorAll(FOCUSABLE)];
    const index = stops.indexOf(document.activeElement);
    event.preventDefault();
    stops[index < 0 ? (event.shiftKey ? stops.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + stops.length) % stops.length].focus({ preventScroll: true });
  }, { signal });

  // ——— immagini: si scaricano solo quando la scena è vicina (dopo il primo scroll: appena caricata, la pagina non ha ancora lo spazio dei capitoli)
  const loadImages = () => section.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
  const nearby = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    loadImages();
    nearby.disconnect();
  }, { rootMargin: token('--map-nearby') });
  if (!pinned) {
    if (scrollY > 0) nearby.observe(section);
    else addEventListener('scroll', () => nearby.observe(section), { once: true, passive: true, signal });
  }

  // ——— ingresso dei pezzi e dei tasti
  function showAll() {
    motionRun++;
    motionCleanup.splice(0).forEach(cleanup => cleanup());
    pieces.forEach(forgetSprout);
    section.classList.remove('is-armed');
    tweens.splice(0).forEach(tween => tween.kill());
    [...pieces, ...pills].forEach(el => { el.style.removeProperty('opacity'); el.style.removeProperty('transform'); });
    pills.forEach(pill => pill.querySelector('.luogo-pin').style.removeProperty('transform'));
  }
  async function animate() {
    if (reduce.matches) return;
    section.classList.add('is-armed');
    const run = ++motionRun;
    let gsap;
    try { gsap = await getMotionLib(); } catch { if (run === motionRun) showAll(); return; }
    if (signal.aborted || run !== motionRun || reduce.matches) return;
    const pulseOf = pill => {
      const pin = pill.querySelector('.luogo-pin');
      const half = motionToken('--luoghi-pulse-duration') / 2;
      const pulse = gsap.timeline({ repeat: -1, repeatDelay: motionToken(`--luoghi-pulse-gap-${pill.dataset.luogo}`) })
        .to(pin, { scale: motionToken('--luoghi-pulse-scale'), duration: half, ease: token('--gsap-luoghi-pulse') })
        .to(pin, { scale: 1, duration: half, ease: token('--gsap-luoghi-pulse') });
      motionCleanup.push(registerSway(pin, pulse));
    };
    if (pinned) {   // F37: sulla scena a pezzi i tasti ci sono sempre (opacità guidata dallo scroll): solo il respiro, e solo quando il tasto entra nello schermo (budget di animazioni)
      const seen = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { seen.unobserve(entry.target); pulseOf(entry.target); } }));
      motionCleanup.push(() => seen.disconnect());
      pills.forEach(pill => seen.observe(pill));
      return;
    }
    const ease = token('--gsap-luoghi-in');
    const reveal = (piece, delay) => {
      const tween = gsap.fromTo(piece, { opacity: 0, y: motionToken('--luoghi-shift') }, { opacity: 1, y: 0, duration: motionToken('--luoghi-piece-duration'), delay, ease });
      tweens.push(tween); trackTween(piece, tween);
      return tween;
    };
    const pillFor = piece => pills.find(pill => (pill.dataset.luogo === 'chiesa' && piece === pieces[0]) || (pill.dataset.luogo === 'villa' && piece === pieces[pieces.length - 1]));
    const showPill = (pill, delay) => {
      const fade = gsap.to(pill, { opacity: 1, duration: motionToken('--luoghi-pill-duration'), delay: delay + motionToken('--luoghi-pill-delay'), ease, onComplete: () => pulseOf(pill) });
      tweens.push(fade);
    };
    // coda: più pezzi che entrano insieme partono in ordine di discesa, uno ogni «stagger»
    const queue = new Set();
    const flush = () => {
      const now = gsap.ticker.time;
      cursor = Math.max(cursor, now);
      [...queue].sort((a, b) => pieces.indexOf(a) - pieces.indexOf(b)).forEach(piece => {
        const delay = cursor - now;
        reveal(piece, delay);
        const pill = pillFor(piece);
        if (pill) showPill(pill, delay);
        cursor += motionToken('--luoghi-piece-stagger');
      });
      queue.clear();
    };
    const io = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(entry => { io.unobserve(entry.target); queue.add(entry.target); });
      if (queue.size) flush();
    }, { rootMargin: token('--luoghi-reveal-margin') });
    motionCleanup.push(() => io.disconnect());
    pieces.forEach(piece => io.observe(piece));
  }
  animate();
  reduce.addEventListener('change', () => { if (reduce.matches) showAll(); else animate(); }, { signal });

  return {
    dispose() {
      controller.abort();
      nearby.disconnect();
      showAll();
      close();
      infos.forEach(info => { info.removeAttribute('role'); info.removeAttribute('aria-modal'); info.removeAttribute('tabindex'); info.hidden = false; info.querySelector('.luogo-chiudi').hidden = true; home.append(info); });
      layer.remove();
      pins?.remove();
      section.classList.remove('is-js');
      home.classList.remove('is-js');
    },
  };
}
