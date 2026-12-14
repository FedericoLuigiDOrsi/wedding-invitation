// INV-NAV-001 · pulsante flottante contestuale · INV-NAV-002 · menu con salti rapidi.
import { lockScroll, unlockScroll, pushWindow, popWindow } from './finestra.js';
import { say, sayAttr, langButtons } from './copy.js';
// F51 scheda 2: indice dell'invito, voce e dettaglio (chiavi di src/copy.js). «Conferma presenza» è l'azione piena, ultima anche nell'ordine della pagina.
const MENU = [
  ['menu.when', 'date-title'],
  ['menu.where', 'map-title'],
  ['menu.day', 'program-title'],
  ['menu.save', 'calendar-title'],
  ['menu.rsvp', 'rsvp-title'],
];

// Controlli del modulo che il cerchio del menu non deve mai coprire (F24).
const MENU_AVOID = '#rsvp-form :is(input:not([type="hidden"]), textarea, button), #rsvp-existing button, #rsvp-reopen';
// F39: il pulsante non copre calendario, countdown e tappe del programma.
const CTA_AVOID = '.hero-event-date, main > section :is(h2, p, table, .countdown), .date-heart, .timeline li, .luogo-pill';
const MUSIC_AVOID = `${MENU_AVOID}, .calendar-links :is(a, button), .luogo-pill, #float-cta:not([data-quiet="true"])`;
const CTA_FIRST_SCREEN = 8; // px di scorrimento
const CTA_MUSIC_GAP = 8; // px liberi tra pulsante centrale e musica, sotto i quali il pulsante va a sinistra (scheda 1, A3)
const FOCUSABLE = 'a[href], button:not([disabled])';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const behavior = () => (reduce.matches ? 'auto' : 'smooth');

function element(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function start() {
  const controller = new AbortController();
  const signal = controller.signal;
  const menuButton = document.getElementById('menu-toggle');
  const cta = document.getElementById('float-cta');
  if (!menuButton || !cta) return;

  const scrim = element('div', { className: 'scrim' });
  const closeButton = key => { const button = element('button', { type: 'button', className: 'sheet-close' }); say(button, key); return button; };

  const menuSheet = element('div', { id: 'menu-sheet', className: 'sheet' });
  menuSheet.setAttribute('role', 'dialog');
  menuSheet.setAttribute('aria-modal', 'true');
  sayAttr(menuSheet, 'aria-label', 'menu.label');
  const menuList = element('ul', { className: 'sheet-list' });
  MENU.forEach(([key, id], index) => {
    const label = element('b'), detail = element('small');
    say(label, key);
    say(detail, `${key}.detail`);
    const link = element('a', { className: 'menu-link', href: `#${id}` }, label, ' ', detail);
    link.dataset.target = id;
    menuList.append(element('li', { className: index === MENU.length - 1 ? 'is-main' : '' }, link));
  });
  // F53: riga della lingua in fondo all'indice (la stessa scelta della prima schermata).
  const langs = element('div', { className: 'lang-switch menu-langs' }, ...langButtons());
  langs.setAttribute('role', 'group');
  sayAttr(langs, 'aria-label', 'lang.label');
  menuSheet.append(menuList, langs, closeButton('close'));
  document.body.append(scrim, menuSheet);

  let openSheet = null;
  let opener = null;
  let lastY = scrollY;
  let idleTimer;
  let scrollFrame = 0, focusFrame = 0;
  const idleMs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-idle')) * 1000;
  const showMenu = () => { menuButton.dataset.retired = 'false'; };
  menuButton.addEventListener('focus', showMenu, { signal });
  function open(sheet, trigger) {
    if (openSheet) close({ restoreFocus: false });
    pushWindow(() => close());
    lockScroll();
    showMenu();
    clearTimeout(idleTimer);
    openSheet = sheet;
    opener = trigger;
    sheet.classList.add('is-open');
    scrim.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    if (trigger === menuButton) sayAttr(menuButton, 'aria-label', 'menu.close'); // scheda 2, C1: il tasto diventa ×
    // Il foglio diventa visibile al frame successivo: solo allora può ricevere il focus.
    focusFrame = requestAnimationFrame(() => { if (openSheet === sheet) sheet.querySelector(FOCUSABLE)?.focus({ preventScroll: true }); });
  }
  function close({ restoreFocus = true } = {}) {
    if (!openSheet) return Promise.resolve();
    openSheet.classList.remove('is-open');
    scrim.classList.remove('is-open');
    lastY = unlockScroll();
    showMenu();
    opener.setAttribute('aria-expanded', 'false');
    sayAttr(menuButton, 'aria-label', 'menu.open');
    if (restoreFocus) opener.focus({ preventScroll: true });
    openSheet = null;
    opener = null;
    return popWindow();
  }

  // Focus trap semplice: Tab cicla tra il foglio aperto e il pulsante menu (che lo chiude).
  document.addEventListener('keydown', event => {
    if (!openSheet) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab') return;
    const stops = [...openSheet.querySelectorAll(FOCUSABLE)];
    if (openSheet === menuSheet) stops.push(menuButton);
    // Il ciclo è esplicito: l'ordine nel DOM non coincide con quello visivo (il pulsante menu sta fuori dal foglio).
    event.preventDefault();
    const index = stops.indexOf(document.activeElement);
    const step = event.shiftKey ? -1 : 1;
    stops[(index + step + stops.length) % stops.length].focus({ preventScroll: true });
  }, { signal });
  scrim.addEventListener('click', () => close(), { signal });
  menuSheet.querySelector('.sheet-close').addEventListener('click', () => close(), { signal });

  function jumpTo(target) {
    const section = target.closest('section') || target;
    // scrollTo e non scrollIntoView: in WebKit dentro la cornice desktop, dopo il ritorno nella cronologia, scrollIntoView non scorre.
    scrollTo({ top: section.getBoundingClientRect().top + scrollY, behavior: behavior() });
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
  menuList.addEventListener('click', event => {
    const link = event.target.closest('a[data-target]');
    if (!link) return;
    event.preventDefault();
    // «Luoghi e mappa»: la scena precedente (F33) ha il titolo con suffisso
    let target = document.getElementById(link.dataset.target);
    if (target && !target.closest('section').offsetParent) target = document.getElementById(`${link.dataset.target}-f33`) || target;
    // Il salto parte quando il browser ha tolto la voce della finestra (vedi finestra.js).
    close({ restoreFocus: false }).then(() => { if (target) jumpTo(target); });
  }, { signal });
  menuButton.addEventListener('click', () => (openSheet === menuSheet ? close() : open(menuSheet, menuButton)), { signal });

  // F27: con il menu a sigillo (pannello ?prova), il sigillo oscilla ogni tanto finché l'ospite non lo tocca la prima volta.
  // Solo a pagina visibile e senza fogli aperti; mai con riduci-movimento. Il sigillo non si ritira mai (F33), quindi niente altri vincoli.
  const rootStyle = getComputedStyle(document.documentElement);
  const seconds = name => parseFloat(rootStyle.getPropertyValue(name)) * 1000;
  let hintTimer = 0, learned = false;
  const hint = () => {
    hintTimer = setTimeout(hint, seconds('--menu-seal-hint-every'));
    if (learned || document.documentElement.dataset.menu !== 'sigillo' || reduce.matches || document.hidden || openSheet) return;
    menuButton.classList.remove('is-hint'); void menuButton.offsetWidth; menuButton.classList.add('is-hint');
  };
  hintTimer = setTimeout(hint, seconds('--menu-seal-hint-first'));
  menuButton.addEventListener('animationend', () => menuButton.classList.remove('is-hint'), { signal });
  menuButton.addEventListener('click', () => { learned = true; menuButton.classList.remove('is-hint'); }, { signal });
  signal.addEventListener('abort', () => clearTimeout(hintTimer));

  // F35: il modulo è una finestra flottante, e quando si apre chiude il menu aperto (sta sopra tutto).
  document.addEventListener('rsvp:will-open', () => close({ restoreFocus: false }), { signal });
  function goToRsvp() {
    const mode = document.documentElement.dataset.modulo;
    if (mode === 'float') { document.dispatchEvent(new Event('rsvp:request-open')); return; }
    // card in pagina: il pulsante scorre alla card e porta il focus sul suo gruppo (nome del gruppo: il titolo «Ci sarete?»)
    if (mode === 'card') {
      const card = document.getElementById('rsvp-dialog');
      scrollTo({ top: card.getBoundingClientRect().top + scrollY - innerHeight * 0.18, behavior: behavior() });
      card.focus({ preventScroll: true });
      return;
    }
    const form = document.getElementById('rsvp-form');
    if (!form) return;
    scrollTo({ top: form.getBoundingClientRect().top + scrollY - innerHeight * 0.18, behavior: behavior() });
    form.querySelector('input, textarea')?.focus({ preventScroll: true });
  }
  cta.addEventListener('click', () => {
    if (cta.dataset.action === 'calendar') document.getElementById('calendar-download')?.click();
    else goToRsvp();
  }, { signal });

  // Stato dipendente dalla posizione: tono del menu e etichetta del pulsante, aggiornati a ogni frame di scroll.
  const calendarSection = document.getElementById('calendar-title')?.closest('section');
  const sections = [...document.querySelectorAll('main > section')];
  let ticking = false;
  function update() {
    ticking = false;
    const menuBox = menuButton.getBoundingClientRect();
    const probeY = menuBox.top + menuBox.height / 2;
    const overDark = [...document.querySelectorAll('[data-tone="dark"]')].some(box => {
      const rect = box.getBoundingClientRect();
      return rect.top <= probeY && rect.bottom > probeY;
    });
    const surface = overDark ? 'dark' : 'light';
    if (menuButton.dataset.surface !== surface) menuButton.dataset.surface = surface;
    // F24: il menu non sta mai sopra un campo o un pulsante del modulo (né della scheda «Avete già risposto»): si ritira finché uno di loro tocca il cerchio, poi torna.
    // Si misura il cerchio a riposo (senza lo scivolamento del ritiro), altrimenti ritirandosi scoprirebbe il campo e il menu lampeggerebbe.
    const lift = new DOMMatrix(getComputedStyle(menuButton).transform).f;
    const covering = [...document.querySelectorAll(MENU_AVOID)].some(el => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.left < menuBox.right && rect.right > menuBox.left && rect.top < menuBox.bottom - lift && rect.bottom > menuBox.top - lift;
    });
    const avoid = String(covering);
    if (menuButton.dataset.avoid !== avoid) menuButton.dataset.avoid = avoid;

    const ctaBox = cta.getBoundingClientRect();
    const baseline = innerHeight - (ctaBox.height || 0) / 2 - 16;
    const under = sections.find(section => { const rect = section.getBoundingClientRect(); return rect.top <= baseline && rect.bottom > baseline; });
    // Il calendario e il footer che lo segue contano come chiusura: «Aggiungi al calendario».
    // La scheda S1b è più corta dello schermo grande: resta attiva finché attraversa il centro.
    const mapVisible = sections.some(section => {
      if (!section.matches('.luoghi-s1b')) return false;
      const rect = section.getBoundingClientRect();
      return rect.top <= innerHeight / 2 && rect.bottom > innerHeight / 2;
    });
    // F51 scheda 1: sulla mappa bastano i segnaposto, nessun pulsante flottante («Apri in Mappe» tolto).
    const overMap = mapVisible || under?.matches('.map-scene, .luoghi-s1b');
    const action = calendarSection && calendarSection.getBoundingClientRect().top <= baseline ? 'calendar' : 'rsvp';
    // C1 (scheda 1): l'etichetta cambia prima delle misure, così pulsante e musica si misurano con la larghezza giusta.
    if (cta.dataset.action !== action) {
      cta.dataset.action = action;
      say(cta, action === 'calendar' ? 'calendar.add' : 'menu.rsvp');
    }
    const music = document.getElementById('music-toggle');
    // A3 (scheda 1): se al centro toccherebbe la musica, il pulsante va a sinistra con la stessa etichetta.
    const side = music && !music.hidden && (innerWidth + cta.offsetWidth) / 2 + CTA_MUSIC_GAP > music.getBoundingClientRect().left ? 'left' : 'center';
    if (cta.dataset.side !== side) cta.dataset.side = side;
    // Prima schermata (scheda 1, A): pulsante e musica stanno più in alto, sopra «Scorri giù».
    const first = String(scrollY <= CTA_FIRST_SCREEN);
    [cta, music].forEach(el => { if (el && el.dataset.first !== first) el.dataset.first = first; });
    // Dove la pagina ha già i suoi pulsanti (luoghi, pulsanti mappe nella scena e modulo) il pulsante flottante si ritira: non copre i campi e non duplica l'invio.
    const quiet = overMap || [...document.querySelectorAll('.places, .map-label .map-links, .places-maps'), document.getElementById('rsvp-title').closest('section'), document.querySelector('.calendar-links')].some(el => {
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.top < innerHeight && rect.bottom > 0;
    });
    // Nella prima schermata il pulsante resta sempre (INV-NAV-001): la regola vale da quando si comincia a scorrere.
    const ctaNow = cta.getBoundingClientRect();
    const overContent = scrollY > CTA_FIRST_SCREEN && [...document.querySelectorAll(CTA_AVOID)].some(el => {
      const rect = el.getBoundingClientRect();
      return rect.width > 2 && rect.top < ctaNow.bottom && rect.bottom > ctaNow.top && rect.left < ctaNow.right && rect.right > ctaNow.left;
    });
    const hide = quiet || overContent;
    cta.dataset.quiet = String(hide);
    cta.inert = hide;
    // F50: il tasto della musica si ritira quando toccherebbe un comando (campi, calendario, pin, pulsante flottante visibile).
    if (music) {
      const box = music.getBoundingClientRect();
      music.dataset.avoid = String([...document.querySelectorAll(MUSIC_AVOID)].some(el => {
        const rect = el.getBoundingClientRect();
        return rect.width > 2 && rect.top < box.bottom && rect.bottom > box.top && rect.left < box.right && rect.right > box.left;
      }));
    }
  }
  const schedule = () => { if (!ticking) { ticking = true; scrollFrame = requestAnimationFrame(update); } };
  addEventListener('scroll', () => {
    if (!openSheet) {
      const y = scrollY;
      if (y <= 60 || y < lastY) showMenu();
      else if (y > lastY && !menuButton.matches(':focus-visible')) menuButton.dataset.retired = 'true';
      lastY = y;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(showMenu, idleMs);
      schedule();
    }
  }, { passive: true, signal });
  addEventListener('resize', schedule, { signal });
  document.addEventListener('lingua', schedule, { signal }); // F53: etichette di altra larghezza

  menuButton.hidden = false;
  cta.hidden = false;
  update();
  return () => { clearTimeout(idleTimer); cancelAnimationFrame(scrollFrame); cancelAnimationFrame(focusFrame); controller.abort(); if (openSheet) close({ restoreFocus: false }); [scrim, menuSheet].forEach(el => el.remove()); };
}

const disposeNav = start();
addEventListener('pagehide', event => { if (!event.persisted) disposeNav?.(); });
if (import.meta.hot) import.meta.hot.dispose(() => disposeNav?.());
