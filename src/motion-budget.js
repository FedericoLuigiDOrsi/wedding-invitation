// INV-PERF-001: un tetto condiviso per ambiente, sbocci e transizioni dell'interfaccia.
// GSAP serve solo agli sbocci del tralcio: si carica a parte, dopo la prima schermata, così non ritarda i fiori del hero.
let gsap = null, gsapLoading = null;
export const loadMotionLib = () => (gsapLoading ??= import('gsap').then(m => { gsap = m.default; }));
export const getMotionLib = () => loadMotionLib().then(() => gsap);
const ambient = new Set();
const growing = new Map();
// I tween GSAP ripetuti si mettono in pausa fuori schermo.
// Contano solo quelli in vista, dentro la riserva di scroll.
const swaying = new Map();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const css = () => getComputedStyle(document.documentElement);
const number = name => parseFloat(css().getPropertyValue(name));
export const motionToken = number;
let frame = 0;
let controller;
function visible(el) {
  if (!el.isConnected || !el.getAttribute('src')) return false;
  const r = (el.classList.contains('m-fall') ? el.parentElement : el).getBoundingClientRect();
  return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && (!el.classList.contains('vine-sprout') || el.classList.contains('is-on'));
}
export function refreshMotion() {
  frame = 0;
  const quiet = reduce.matches || document.hidden || document.documentElement.dataset.introState === 'live' || Boolean(document.activeElement?.closest('#rsvp-form'));
  const other = document.getAnimations().filter(a => a.playState === 'running' && !ambient.has(a.effect?.target)).length;
  // Quattro livelli restano a disposizione degli aggiornamenti legati allo scroll.
  const swayInView = [...swaying.keys()].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; });
  let available = quiet ? 0 : Math.max(0, Math.min(number('--motion-ambient-limit'), number('--motion-limit') - other - growing.size - Math.max(swayInView.length, number('--motion-scroll-reserve'))));
  let petals = 0, blooms = 0;
  for (const el of ambient) {
    const fall = el.classList.contains('m-fall');
    const bloom = el.classList.contains('is-bloom');
    // la farfalla in volo ha due livelli (percorso e ali): conta per due
    const cost = el.classList.contains('is-flying') ? 2 : 1;
    const play = visible(el) && available >= cost && (!fall || petals < number('--motion-petal-limit')) && (!bloom || blooms < 2);
    if (bloom && play) blooms++;
    if (fall) { el.style.visibility = play ? 'visible' : 'hidden'; if (play) petals++; }
    if (play) available -= cost;
    el.style.animationPlayState = play ? 'running' : 'paused';
  }
  for (const [el, tween] of growing) {
    const r = el.getBoundingClientRect();
    if (quiet || r.bottom <= 0 || r.top >= innerHeight) { tween.progress(1); tween.kill(); growing.delete(el); }
  }
  for (const [el, tween] of swaying) tween.paused(quiet || !swayInView.includes(el));
}
const schedule = () => { if (!frame) frame = requestAnimationFrame(refreshMotion); };
function listen() {
  if (controller) return;
  controller = new AbortController();
  const signal = controller.signal;
  for (const type of ['scroll', 'resize']) addEventListener(type, schedule, { passive: true, signal });
  for (const type of ['visibilitychange', 'focusin', 'focusout', 'transitionrun', 'transitionend']) document.addEventListener(type, refreshMotion, { signal });
  reduce.addEventListener('change', refreshMotion, { signal });
}
export function registerAmbient(el) {
  listen(); ambient.add(el); el.style.animationPlayState = 'paused'; schedule();
  return () => {
    ambient.delete(el);
    if (!ambient.size && !growing.size && !swaying.size) { controller?.abort(); controller = null; cancelAnimationFrame(frame); frame = 0; }
  };
}
export function sprout(el, on) {
  growing.get(el)?.kill(); growing.delete(el);
  el.classList.toggle('is-on', on);
  const r = el.getBoundingClientRect();
  const other = document.getAnimations().filter(a => a.playState === 'running' && !ambient.has(a.effect?.target)).length;
  if (!gsap) loadMotionLib();
  if (!on || !gsap || reduce.matches || document.hidden || r.bottom <= 0 || r.top >= innerHeight || growing.size >= number('--motion-sprout-limit') || other + growing.size >= number('--motion-limit') - number('--motion-scroll-reserve')) {
    el.style.scale = on ? '1' : '0.85'; el.style.opacity = on ? '1' : '0'; refreshMotion(); return;
  }
  el.style.scale = '0.85'; el.style.opacity = '0';
  const tween = gsap.to(el, { scale: 1, opacity: 1, duration: number(el.classList.contains('is-bloom') ? '--bloom-grow-duration' : '--leaf-grow-duration'), ease: css().getPropertyValue('--gsap-reveal').trim(), onComplete: () => { growing.delete(el); refreshMotion(); } });
  growing.set(el, tween); refreshMotion();
}
// F25: un'entrata GSAP breve conta come uno sboccio (si chiude a fine corsa, o subito se esce dallo schermo); un dondolio infinito conta finché è registrato.
export function trackTween(el, tween) {
  listen(); growing.set(el, tween);
  const done = tween.eventCallback('onComplete');
  tween.eventCallback('onComplete', () => { growing.delete(el); refreshMotion(); done?.(); });
  refreshMotion();
}
export function registerSway(el, tween) {
  listen(); swaying.set(el, tween); schedule();
  return () => { swaying.get(el)?.kill(); swaying.delete(el); refreshMotion(); };
}
export function forgetSprout(el) {
  growing.get(el)?.kill(); growing.delete(el); refreshMotion();
}
// Diagnostica in sola lettura per le verifiche del budget durante tutto il percorso.
export const motionSnapshot = () => ({ growing: growing.size, swaying: swaying.size });
