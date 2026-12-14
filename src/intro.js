import { refreshMotion } from './motion-budget.js';
import sealArt from '../assets/prepared/sigillo-ak-a.webp';
import { t } from './copy.js';

const root = document.documentElement;
const SEEN_KEY = 'invito-intro-visto';
const COOKIE = 'invito-intro';
const state = value => { root.dataset.introState = value; };
const token = name => getComputedStyle(root).getPropertyValue(name).trim();
const num = name => parseFloat(token(name));
const seconds = name => num(name) * 1000;
const loaded = (img, src) => {
  if (src) img.src = src;
  return img.decode().then(() => true, () => false);
};

// «Visto»: la prima volta che il dispositivo apre l'invito. localStorage, con il cookie come ripiego se la memoria non c'è (alcuni browser in-app).
function markSeen() {
  try { localStorage.setItem(SEEN_KEY, '1'); return; } catch { /* memoria non disponibile: ripiego sul cookie */ }
  try { document.cookie = `${COOKIE}=1; max-age=${365 * 24 * 3600}; path=/; SameSite=Lax`; } catch { /* nessun ripiego: l'intro tornerà */ }
}
export function forgetSeen() {
  try { localStorage.removeItem(SEEN_KEY); } catch { /* memoria non disponibile */ }
  try { document.cookie = `${COOKIE}=; max-age=0; path=/; SameSite=Lax`; } catch { /* nessun cookie */ }
}

const PIECES = [
  ['back', 'dorso', 560, 320], ['flap-open', 'patta-aperta-2x', 1120, 466],
  ['front', 'tasca', 560, 320], ['flap', 'patta-2x', 1120, 470],
];
const SEAL_PARTS = ['left', 'right', 'chip-a', 'chip-b', 'chip-c'];

function build() {
  const overlay = document.createElement('div');
  overlay.className = 'intro';
  overlay.tabIndex = -1;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'nomi');
  const pieces = PIECES.map(([name, file, w, h]) => `<img class="intro-${name}" data-src="/busta/${file}.webp" width="${w}" height="${h}" alt="" decoding="async">`).join('');
  const seal = SEAL_PARTS.map(part => `<img class="is-${part}" src="${sealArt}" width="480" height="482" alt="" decoding="async">`).join('');
  overlay.innerHTML = `<button class="button intro-skip" type="button" data-copy="intro.skip">${t('intro.skip')}</button>
<div class="intro-stage"><div class="intro-envelope">${pieces}<img class="intro-closed" src="/busta/chiusa.webp" width="560" height="320" alt="" fetchpriority="high" decoding="async">
<p class="intro-name" lang="it"></p><div class="intro-seal-spot"><button id="intro-open" class="intro-seal" type="button" aria-label="${t('intro.open')}" data-copy-aria-label="intro.open" aria-describedby="intro-hint">${seal}</button></div></div>
<p id="intro-hint" class="intro-hint" data-copy="intro.hint">${t('intro.hint')}</p></div>`;
  const q = selector => overlay.querySelector(selector);
  return {
    overlay, skip: q('.intro-skip'), envelope: q('.intro-envelope'), name: q('.intro-name'),
    seal: q('.intro-seal'), closed: q('.intro-closed'), hint: q('.intro-hint'),
    part: name => q(`.intro-seal .is-${name}`),
    piece: name => q(`.intro-${name}`),
  };
}

// Tre ritagli dello stesso hero in scala 1:1. Le copie restano fuori dall’albero accessibile.
function makeLetter(view) {
  const hero = document.querySelector('body > .hero');
  const letter = document.createElement('div');
  letter.className = 'intro-letter-page';
  letter.setAttribute('aria-hidden', 'true');
  letter.inert = true; // F53: la copia dell'hero porta anche il selettore della lingua: niente pulsanti raggiungibili nella copia
  letter.style.width = `${view.width}px`;
  letter.style.height = `${view.height}px`;
  letter.style.setProperty('--paper-height', `${hero.offsetHeight}px`);
  ['top', 'middle', 'bottom'].forEach((name, index) => {
    const band = document.createElement('div');
    band.className = `paper-band paper-band-${name}`;
    const front = document.createElement('div');
    front.className = 'paper-face';
    const print = hero.cloneNode(true);
    print.removeAttribute('aria-labelledby');
    print.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    front.style.setProperty('--paper-ink-top', `${-view.height * index / 3}px`);
    front.append(print);
    band.append(front);
    if (name !== 'middle') {
      const reverse = document.createElement('div');
      reverse.className = 'paper-face paper-reverse';
      reverse.style.setProperty('--paper-grain-offset', `${-view.height * index / 3}px`);
      band.append(reverse);
      for (const face of [front, reverse]) {
        const shadow = document.createElement('span');
        shadow.className = 'paper-shadow';
        face.append(shadow);
      }
    }
    letter.append(band);
  });
  return letter;
}

// nucleo: promessa della risposta di /api/nucleo (già richiesta una sola volta da main.js, la stessa usata dal modulo RSVP).
export function startIntro({ nucleo = Promise.resolve(null) } = {}) {
  if (root.dataset.introState !== 'pending') return { done: Promise.resolve() };

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || scrollY > 0) { state('off'); return { done: Promise.resolve() }; }

  let finish;
  const done = new Promise(resolve => { finish = resolve; });
  let timeline, opened = false, left = false;
  const listeners = new AbortController();
  const { signal } = listeners;
  const dom = build();
  const title = document.getElementById('nomi');
  const printTitle = document.createElement('div');
  printTitle.className = 'intro-paper-title';
  printTitle.append(...title.cloneNode(true).childNodes);
  const titleLabel = [...title.querySelectorAll('.first-name, small, .ampersand')].map(part => part.textContent).join(' ');
  const locked = [...document.body.children].filter(el => !el.inert);
  const timers = [];
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };

  function leave({ focus = true } = {}) {
    if (left) return;
    left = true;
    listeners.abort();
    timers.forEach(clearTimeout);
    timeline?.kill();
    title.classList.remove('sr-only');
    title.removeAttribute('aria-label');
    printTitle.replaceWith(title);
    dom.overlay.remove();
    locked.forEach(el => { el.inert = false; });
    state('off');
    refreshMotion();
    if (focus) {
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    finish();
  }
  const skipNow = () => { markSeen(); leave(); };

  try {
    locked.forEach(el => { el.inert = true; });
    // Il titolo semantico passa al dialogo. Nella stampa rimangono solo le copie grafiche.
    title.replaceWith(printTitle);
    title.classList.add('sr-only');
    title.setAttribute('aria-label', titleLabel);
    dom.overlay.prepend(title);
    document.body.append(dom.overlay);
    state('live');
    performance.mark('invito-intro-shown');
    dom.overlay.classList.add('is-in');
    dom.overlay.focus({ preventScroll: true });
  } catch {
    leave({ focus: false });
    return { done };
  }
  dom.skip.addEventListener('click', skipNow, { signal });
  dom.overlay.addEventListener('keydown', event => {
    if (event.key === 'Escape') skipNow();
    if (event.key !== 'Tab') return;
    event.preventDefault();
    (opened || document.activeElement === dom.seal ? dom.skip : dom.seal).focus();
  }, { signal });
  preference.addEventListener('change', event => { if (event.matches) skipNow(); }, { signal });
  addEventListener('resize', () => { if (opened) leave(); }, { signal });
  addEventListener('pagehide', () => leave({ focus: false }), { signal });

  // Controllo sui due raster immediatamente visibili. Gli altri iniziano al primo contatto con il sigillo.
  let closedAvailable = false;
  const watchdog = later(() => {
    if (!closedAvailable || getComputedStyle(dom.overlay).position !== 'fixed') leave();
  }, seconds('--intro-watchdog') || 1300);
  const closedReady = Promise.all([loaded(dom.closed), loaded(dom.part('left'))]).then(results => results.every(Boolean));
  closedReady.then(ok => {
    if (left) return;
    if (!ok) { leave(); return; }
    closedAvailable = true;
    if (getComputedStyle(dom.overlay).position === 'fixed') clearTimeout(watchdog);
  });

  let piecesReady = Promise.resolve(false);
  let gsapReady = Promise.resolve(null);
  let prepared = false;
  function preparePieces() {
    if (left || prepared) return;
    prepared = true;
    gsapReady = import('gsap').then(m => m.default).catch(() => null);
    const images = PIECES.map(([name]) => dom.piece(name));
    const grain = loaded(new Image(), '/busta/carta-retro-grana.webp');
    piecesReady = Promise.all([closedReady, grain, ...images.map(img => loaded(img, img.dataset.src))])
      .then(all => all.every(Boolean));
  }
  dom.seal.addEventListener('pointerdown', preparePieces, { once: true, passive: true, signal });
  dom.seal.addEventListener('focus', preparePieces, { once: true, signal });

  // Nome del nucleo (?i=CODICE): compare appena arriva la risposta veloce, finché la busta aspetta il tocco; dopo il tocco non compare più.
  nucleo.then(n => (n?.ok && typeof n.cognome === 'string' ? n.cognome.trim() : '')).catch(() => '').then(cognome => {
    if (!cognome || left || opened) return;
    dom.name.textContent = cognome;
    dom.name.classList.add('is-shown');
  });

  async function open() {
    if (opened || left) return;
    opened = true;
    markSeen();
    dom.seal.setAttribute('aria-disabled', 'true');
    dom.seal.tabIndex = -1;
    dom.skip.focus({ preventScroll: true });
    dom.name.classList.remove('is-shown');
    preparePieces();
    const timeout = new Promise(resolve => later(() => resolve([null, false]), seconds('--intro-pieces-wait') || 1200));
    const [lib, valid] = await Promise.race([Promise.all([gsapReady, piecesReady]), timeout]);
    if (left) return;
    if (!lib || !valid) { leave(); return; }
    try { play(lib); } catch { leave(); }
  }

  function play(lib) {
    const t = name => num(`--intro-${name}`);
    const softEase = token('--gsap-intro-soft'), inEase = token('--gsap-intro-in'), outEase = token('--gsap-intro-out');
    const perspective = num('--env-perspective') * parseFloat(getComputedStyle(root).fontSize);
    const flap = dom.piece('flap'), flapOpen = dom.piece('flap-open');
    const shell = [dom.piece('back'), flapOpen, dom.piece('front')];
    const view = dom.overlay.getBoundingClientRect();
    const envelope = dom.envelope.getBoundingClientRect();
    const stageTransform = getComputedStyle(dom.envelope.parentElement).transform;
    const stageShift = stageTransform === 'none' ? 0 : new DOMMatrix(stageTransform).m42;
    const envelopeTop = envelope.top - stageShift;
    const letter = makeLetter(view);
    const bands = [...letter.children];
    const third = view.height / bands.length;
    const scale = Math.min(envelope.width * t('paper-width') / view.width, envelope.height * t('paper-pocket-fit') / third);
    const foldedHeight = third * scale;
    const x = (envelope.width - view.width * scale) / 2;
    const foldedY = (envelope.height - foldedHeight) / 2 - foldedHeight;
    const raisedTop = view.top + view.height * t('paper-top');
    const descent = Math.min(t('drop-max'), Math.max(t('drop-min'), view.height * t('drop-fraction')), view.bottom - envelope.bottom + stageShift);
    dom.envelope.append(letter);
    lib.set(letter, { x, y: foldedY, scale, opacity: 0 });
    lib.set(flap, { transformPerspective: perspective });
    lib.set(flapOpen, { transformPerspective: perspective, rotationX: num('--env-edge') });
    lib.set(bands[0], { rotationX: -t('fold-angle'), transformPerspective: perspective * 3 });
    lib.set(bands[2], { rotationX: t('fold-angle'), transformPerspective: perspective * 3 });

    const cracks = [
      ['left', -1, 1, -1], ['right', 1, 1, 1],
    ];
    const chips = [['chip-a', -0.6, -0.5, -1], ['chip-b', 0.9, 0.7, 1], ['chip-c', 0.3, -0.9, 1]];
    const shift = t('crack-shift'), drop = t('crack-drop'), turn = t('crack-turn');
    const crackAt = t('press-duration');
    timeline = lib.timeline({ onComplete: leave });
    // 1. il sigillo si preme e si spezza in due metà lungo la diagonale, più pochi frammenti
    cracks.forEach(([name, dir, down, spin]) => {
      timeline.to(dom.part(name), { xPercent: dir * shift, yPercent: down * drop, rotation: spin * turn, opacity: 0, duration: t('crack-duration'), ease: softEase }, crackAt);
    });
    chips.forEach(([name, dx, dy, spin]) => {
      timeline.to(dom.part(name), { xPercent: dx * t('chip-shift'), yPercent: dy * t('chip-shift') + drop * 2, rotation: spin * t('chip-turn'), opacity: 0, duration: t('crack-duration'), ease: outEase }, crackAt);
    });
    timeline.to(dom.hint, { opacity: 0, duration: t('swap-duration') * 2 }, 0);
    // 2. il lembo si apre: chiusa → pezzi, il lembo sale fino al bordo, poi patta-aperta (interno salvia) lo continua fino a ribaltarsi
    const flapAt = t('flap-at');
    const edgeAt = flapAt + t('flap-shut-duration');
    const riseAt = edgeAt + t('flap-open-duration');
    const foldAt = riseAt + t('letter-rise-duration');
    const growAt = foldAt + t('fold-stagger') + t('fold-duration');
    timeline.to(dom.closed, { opacity: 0, duration: t('swap-duration'), ease: softEase }, flapAt - t('swap-duration') / 2);
    timeline.to(flap, { rotationX: num('--env-edge'), duration: t('flap-shut-duration'), ease: inEase }, flapAt);
    timeline.set(flap, { opacity: 0 }, edgeAt);
    timeline.set(flapOpen, { opacity: 1 }, edgeAt);
    timeline.to(flapOpen, { rotationX: num('--env-open'), duration: t('flap-open-duration'), ease: outEase }, edgeAt);

    // Stesso istante e stessa curva. La salita locale compensa anche la discesa del contenitore.
    timeline.set(letter, { opacity: 1 }, riseAt);
    timeline.to(dom.envelope, { y: descent, duration: t('letter-rise-duration'), ease: softEase }, riseAt);
    timeline.to(letter, { y: raisedTop - envelopeTop - descent, duration: t('letter-rise-duration'), ease: softEase }, riseAt);
    timeline.set(letter, { zIndex: t('letter-front') }, foldAt);

    [bands[0], bands[2]].forEach((band, index) => {
      const at = foldAt + index * t('fold-stagger');
      const duration = t('fold-duration');
      const shadows = band.querySelectorAll('.paper-shadow');
      timeline.to(band, { rotationX: 0, duration, ease: softEase }, at);
      // Cambia faccia quando il bordo passa davanti alla camera, anche nei motori che appiattiscono i livelli 3D.
      const edge = at + duration / 2;
      timeline.set(band.firstElementChild, { opacity: 1 }, edge);
      timeline.set(band.lastElementChild, { opacity: 0 }, edge);
      timeline.to(shadows, { opacity: 1, duration: duration / 2, ease: softEase }, at);
      timeline.to(shadows, { opacity: 0, duration: duration / 2, ease: softEase }, at + duration / 2);
    });
    timeline.to(shell, { opacity: 0, duration: t('shell-fade'), ease: outEase }, growAt);
    timeline.to(letter, { x: view.left - envelope.left, y: view.top - envelopeTop - descent, scale: 1, duration: t('grow-duration'), ease: outEase }, growAt);

  }

  dom.seal.addEventListener('click', open);
  if (import.meta.hot) import.meta.hot.dispose(() => leave({ focus: false }));
  return { done };
}
