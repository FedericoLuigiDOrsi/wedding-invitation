// Entrata del hero (GSAP): il sigillo si posa, l'anello si apre attorno, poi i testi salgono a cascata.
// Solo transform e opacity. Con riduci-movimento non parte; senza script o oltre il timeout il hero è già visibile.
// F02: parte quando si chiama play(): subito se l'intro con la busta non c'è, alla fine della busta se c'è. GSAP si carica già a monte.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const TARGETS = '.hero-seal, .hero-seal-ring, .eyebrow, .first-name, h1 small, .ampersand, .hero-message, .hero-event-date';

export function mountHeroIntro(hero) {
  if (!hero || reduce.matches) return { play: () => {}, dispose: () => {} };
  const root = getComputedStyle(document.documentElement);
  const token = name => root.getPropertyValue(name).trim();
  const num = name => parseFloat(token(name));
  let timeline, timer, started = false, cancelled = false;
  const reveal = () => hero.classList.remove('is-intro');
  const library = import('gsap');

  function play() {
    if (started || cancelled) return;
    started = true;
    hero.classList.add('is-intro');
    timer = setTimeout(reveal, num('--hero-intro-timeout') * 1000);
    library.then(enter);
  }
  function enter({ default: gsap }) {
    if (cancelled) return;
    clearTimeout(timer);
    const q = selector => hero.querySelector(selector);
    const all = selector => [...hero.querySelectorAll(selector)];
    const ease = token('--gsap-reveal');
    const duration = num('--hero-intro-duration');
    const stagger = num('--hero-intro-stagger');
    const rise = parseFloat(root.fontSize) * num('--hero-intro-rise');
    const rest = [q('.eyebrow'), ...all('h1 > span:first-child > *'), q('.ampersand'), ...all('h1 > span:last-child > *'), q('.hero-message'), q('.hero-event-date')].filter(Boolean);
    gsap.set(rest, { opacity: 0, y: rise });
    gsap.set('.hero-seal', { opacity: 0, scale: num('--hero-seal-from') });
    gsap.set(q('.hero-seal-ring'), { opacity: 0, scale: num('--hero-ring-from'), rotation: num('--hero-ring-spin') });
    reveal();
    timeline = gsap.timeline({ defaults: { ease, duration } })
      .to('.hero-seal', { opacity: 1, scale: 1 })
      .to(q('.hero-seal-ring'), { opacity: num('--hero-ring-opacity'), scale: 1, rotation: 0, duration: duration * 1.4 }, '<0.15')
      .to(rest, { opacity: 1, y: 0, stagger }, '<0.3')
      .add(() => gsap.set([...rest, '.hero-seal', q('.hero-seal-ring')], { clearProps: 'opacity,transform' }));
  }

  return { play, dispose: () => { cancelled = true; clearTimeout(timer); timeline?.kill(); reveal(); hero.querySelectorAll(TARGETS).forEach(el => { el.style.removeProperty('opacity'); el.style.removeProperty('transform'); }); } };
}
