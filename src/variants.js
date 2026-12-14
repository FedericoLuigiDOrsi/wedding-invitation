// Strumento di prova (solo con ?prova nell'indirizzo): foglio in basso per confrontare varianti dal vivo, aperto dal tasto Aa. Gli ospiti non lo vedono mai.
// Ogni variante è un attributo data-* su <html>; i valori vivono nei token (tokens.css). Predefinita per gli ospiti: il valore che sta in index.html su <html>.
// F32: varianti catalogate per tipo di modifica, «Confronta» (A/B al tocco), linea a puntini con le sezioni della pagina, ?a=...&b=... per due versioni condivisibili.
import './styles/variants.css';
import { forgetSeen } from './intro.js';

// Sezioni della pagina, nell'ordine in cui si scorrono. Si leggono dal DOM; una sezione può raccogliere più blocchi (selettori).
const SECTIONS = [
  { id: 'hero', label: 'Hero', selectors: ['header.hero'] },
  { id: 'data', label: 'Countdown e data', selectors: ['.countdown-section', '.date-section'] },
  { id: 'luoghi', label: 'Luoghi', selectors: ['.luoghi-s1b', '.map-scene', '.places-section'] },
  { id: 'programma', label: 'Programma', selectors: ['section[aria-labelledby="program-title"]'] },
  { id: 'modulo', label: 'Modulo', selectors: ['section[aria-labelledby="rsvp-title"]'] },
  { id: 'calendario', label: 'Calendario', selectors: ['.calendar-section'] },
  { id: 'chiusura', label: 'Chiusura', selectors: ['footer.closing'] },
];
const ALL = SECTIONS.map(section => section.id);

// Tipi di modifica, nell'ordine in cui compaiono nel foglio. Icona: tracciato SVG 24x24.
const GROUPS = [
  { id: 'aspetto', label: 'Aspetto', icon: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z' },
  { id: 'struttura', label: 'Struttura', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { id: 'movimento', label: 'Movimento', icon: 'M3 12c3-6 5-6 9 0s6 6 9 0' },
  { id: 'elementi', label: 'Elementi', icon: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z' },
  { id: 'altro', label: 'Altro', icon: 'M5 12h.01M12 12h.01M19 12h.01' },
];

// Per aggiungere una variante: UNA voce qui (group, hint, sections) + le regole :root[data-<key>='<valore>'] in tokens.css + il valore predefinito su <html> in index.html.
//  group    → uno degli id di GROUPS (tipo di modifica);   hint → una frase su COSA cambia;   sections → id di SECTIONS che la variante tocca (ALL = tutta la pagina);
//  noCompare → niente tasto «Confronta» (il cambio ricarica la pagina o non si alterna al volo).
const VARIANTS = [
  { key: 'font', group: 'aspetto', sections: ALL, label: 'Caratteri', hint: 'I caratteri di titoli, nomi e testi, in tutta la pagina.',
    options: [['a', 'A · Cormorant + Sacramento'], ['d', 'D · Gilda + Parisienne']] },
  // F37: la scena dei luoghi. f33p = alternativa con pin: la scena a 7 pezzi animati, fuori da ogni card, con i tasti di F36 su chiesa e villa; f33 = la stessa con i testi e i pulsanti a due colonne (versione di prima);
  // s1b = predefinita, illustrazione dentro la scheda (F36); libera = la stessa senza scheda. Assorbe i vecchi «Pulsanti mappe» (F06, a/b).
  { key: 'luoghi', group: 'struttura', sections: ['luoghi'], label: 'Luoghi', hint: 'La scena dei luoghi: percorso a pezzi animati con un tasto su chiesa e villa che apre la finestra con le mappe, la stessa con testi e pulsanti a due colonne, oppure l’illustrazione unica S1b (nella scheda o senza).',
    options: [['f33p', 'F33 con pin (precedente)'], ['f33', 'F33 a due colonne (precedente)'], ['s1b', 'S1b nella scheda · scelta'], ['libera', 'S1b senza card']], apply: () => document.dispatchEvent(new Event('luoghi:change')) },
  // F13: la data in alto a destra del hero. nessuna = predefinita (scelta di Federico 28/10, la data c'è già sotto i nomi); verticale = cifre pesca in colonna (vecchia); costola = ruotata lungo il bordo; riga = sotto il sigillo.
  { key: 'datahero', group: 'elementi', sections: ['hero'], label: 'Data in alto', hint: 'La data in alto a destra della prima schermata: assente, in colonna, lungo il bordo o sotto il sigillo.',
    options: [['nessuna', 'Nessuna · scelta'], ['verticale', 'Verticale · vecchia'], ['costola', 'Costola sul bordo'], ['riga', 'Riga sotto il sigillo']] },
  // F02: intro con la busta. busta = predefinita (si vede la prima volta che il dispositivo apre l'invito); nessuna = la home è subito lì.
  // Scegliendo «busta» il segno «già visto» si cancella e la pagina si ricarica: l'intro riparte. In alternativa ?intro nell'indirizzo la forza, ?intro=0 la esclude.
  { key: 'intro', group: 'movimento', sections: ['hero'], noCompare: true, label: 'Intro', hint: 'La busta con il sigillo che si apre la prima volta. Tornare a «busta» ricarica la pagina e la fa ripartire.',
    options: [['busta', 'Busta con sigillo · predefinita'], ['nessuna', 'Nessuna · home subito']],
    onChange: value => { if (value === 'busta') { forgetSeen(); location.reload(); } } },
  // Sigillo (logo): cambia l'immagine del hero, non solo un attributo.
  { key: 'sigillo', group: 'aspetto', sections: ['hero', 'chiusura'], label: 'Sigillo', hint: 'Il disegno del sigillo A K nel hero, nel menu e nella chiusura.',
    options: [['a', 'A · acquerello netto'], ['b', 'B · acquerello morbido'], ['foto', 'Vecchio · foto']],
    apply: value => document.querySelectorAll('img.hero-seal, img.menu-face-seal, img.closing-seal').forEach(img => { img.src = { a: '/hero/sigillo-ak.webp', b: '/hero/sigillo-ak-b.webp', foto: '/hero/sigillo-ak-foto.webp' }[value]; }) },
  // F27: il pulsante del menu. cerchio = predefinito (INV-NAV-002); sigillo = il sigillo A K, che ogni tanto oscilla finché non lo si tocca.
  { key: 'menu', group: 'movimento', sections: ALL, label: 'Menu', hint: 'Il pulsante del menu in alto a destra: un cerchio fermo o il sigillo che ogni tanto oscilla.',
    options: [['cerchio', 'Cerchio · predefinito'], ['sigillo', 'Sigillo che oscilla']] },
  // F31: la chiusura della pagina. ulivo = predefinita (scelta di Federico 30/10): sigillo, saluto, data, due rami d'ulivo agli angoli bassi e tre petali dal sigillo; attuale = i due alberelli di prima.
  { key: 'chiusura', group: 'elementi', sections: ['chiusura'], label: 'Chiusura', hint: 'Il fondo della pagina: rami d’ulivo e petali dal sigillo, oppure i due alberelli di prima.',
    options: [['ulivo', 'Ulivo e petali · scelta'], ['attuale', 'Attuale · due alberelli']],
    apply: value => { if (value === 'ulivo') document.dispatchEvent(new Event('closing:arm')); } },
  // F35: il modulo di partecipazione. card = predefinita: card con bordo in pagina, sotto «Ci sarete?»; all'invio l'intera card entra nella busta. float = la stessa card in una finestra modale; pagina = il modulo lungo di prima.
  { key: 'modulo', group: 'struttura', sections: ['modulo'], label: 'Modulo', hint: 'Il modulo «Ci sarete?»: una card in pagina sotto il titolo, una finestra flottante, oppure il modulo lungo di prima. All’invio la card (o la finestra) entra nella busta.', options: [['card', 'Card in pagina · scelta'], ['float', 'Finestra flottante'], ['pagina', 'Attuale · modulo lungo']], apply: value => import('./rsvp-float.js').then(m => m.setMode(value)) },
];

const store = {
  get: key => { try { return localStorage.getItem('invito-prova-' + key); } catch { return null; } },
  set: (key, value) => { try { localStorage.setItem('invito-prova-' + key, value); } catch { /* memoria non disponibile */ } },
  remove: key => { try { localStorage.removeItem('invito-prova-' + key); } catch { /* memoria non disponibile */ } },
};

const FLASH_MS = 2000; // quanto resta l'etichetta «stai guardando…» e quella del puntino
const SETTLE_MS = 450; // dopo un cambio il layout può muoversi ancora (moduli che si caricano): si riallinea una seconda volta
const SETTLE_STEP_MS = 250; // ogni quanto si guarda se lo scorrimento è finito
const LINE = 0.35; // la sezione corrente è l'ultima che ha già superato questa quota dell'altezza dello schermo
// «Ulivo e petali · scelta» → il marcatore finale si legge solo a voce: lo vede chi guarda il segnalino «predefinita»
const MARK = / · (?:predefinit[ao]|scelta)$/;

function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) { if (name === 'class') node.className = value; else node.setAttribute(name, value); }
  node.append(...children);
  return node;
}
const icon = path => { const holder = h('span', { 'aria-hidden': 'true' }); holder.innerHTML = `<svg viewBox="0 0 24 24" focusable="false"><path d="${path}"/></svg>`; return holder.firstChild; };

// ?a=chiusura:attuale&b=chiusura:ulivo → due versioni da alternare; vale solo se ogni coppia chiave:valore esiste
function parseSide(text) {
  const side = {};
  for (const part of (text || '').split(',')) {
    const [key, value] = part.split(':');
    const variant = VARIANTS.find(item => item.key === key);
    if (variant?.options.some(([option]) => option === value)) side[key] = value;
  }
  return side;
}

export function mountVariants() {
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const defaults = Object.fromEntries(VARIANTS.map(variant => [variant.key, root.dataset[variant.key]]));
  const sides = { a: parseSide(params.get('a')), b: parseSide(params.get('b')) };
  const compareUrl = Object.keys(sides.a).length > 0 && Object.keys(sides.b).length > 0;
  let side = 'a';
  let current = SECTIONS[0].id;
  let userScrolledAt = 0;

  const dock = h('div', { class: 'variants-dock' });
  const toggle = h('button', { type: 'button', class: 'variants-toggle', 'aria-label': 'Varianti di prova', 'aria-expanded': 'false', 'aria-controls': 'variants-body' }, 'Aa');
  const scrim = h('div', { class: 'variants-scrim' }); scrim.hidden = true;
  const body = h('div', { class: 'variants-body', id: 'variants-body', role: 'dialog', 'aria-label': 'Varianti di prova', tabindex: '-1' }); body.hidden = true;
  const flashBox = h('div', { class: 'variants-flash', role: 'status', 'aria-live': 'polite' });
  const tracker = h('nav', { class: 'variants-tracker', 'aria-label': 'Sezioni della pagina' });

  // ---- sezioni della pagina e puntino corrente
  const blocks = section => section.selectors.flatMap(selector => [...document.querySelectorAll(selector)]).filter(node => { const r = node.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  function measure() {
    return SECTIONS.map(section => {
      const nodes = blocks(section);
      if (!nodes.length) return null;
      const rects = nodes.map(node => node.getBoundingClientRect());
      return { section, node: nodes[0], top: Math.min(...rects.map(r => r.top)) };
    });
  }
  function readCurrent() {
    const measured = measure();
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const found = atEnd ? measured.filter(Boolean).at(-1) : measured.filter(item => item && item.top <= innerHeight * LINE).at(-1);
    return (found ?? measured.find(Boolean))?.section.id ?? SECTIONS[0].id;
  }
  const touches = (variant, id) => variant.sections.includes(id);
  const hereCount = id => VARIANTS.filter(variant => touches(variant, id)).length;

  // Il cambio di una variante può spostare il layout: la sezione che stavi guardando resta dove era
  function keepScroll(change) {
    const item = measure().find(entry => entry?.section.id === current);
    const before = item?.node.getBoundingClientRect().top;
    const y = scrollY;
    const startedAt = userScrolledAt;
    change();
    const restore = () => {
      if (userScrolledAt !== startedAt) return;
      const after = item?.node.getBoundingClientRect();
      const delta = after && after.height > 0 ? after.top - before : scrollY - y;
      if (Math.abs(delta) > 1) scrollBy(0, delta);
    };
    requestAnimationFrame(restore);
    setTimeout(restore, SETTLE_MS);
  }

  // ---- etichetta flottante
  let flashTimer;
  function flash(text) {
    flashBox.textContent = text;
    flashBox.classList.add('is-on');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => flashBox.classList.remove('is-on'), FLASH_MS);
  }
  const optionText = (variant, value) => (variant.options.find(([option]) => option === value)?.[1] ?? value).replace(MARK, '');

  // ---- stato delle varianti
  const radios = {};
  const cards = [];
  const resets = [];
  function setValue(variant, value, { persist = true } = {}) {
    root.dataset[variant.key] = value;
    if (persist) store.set(variant.key, value);
    variant.apply?.(value);
    variant.onChange?.(value);
  }
  const differs = variant => root.dataset[variant.key] !== defaults[variant.key];
  function syncUi() {
    for (const variant of VARIANTS) radios[variant.key]?.forEach(input => { input.checked = input.value === root.dataset[variant.key]; });
    for (const reset of resets) reset.button.disabled = !reset.list.some(differs);
  }
  function select(variant, value) {
    keepScroll(() => setValue(variant, value));
    syncUi();
    flash(`${variant.label}: ${optionText(variant, value)}`);
  }
  const lastOther = {};
  function compare(variant) {
    const now = root.dataset[variant.key];
    let target;
    if (now !== defaults[variant.key]) { lastOther[variant.key] = now; target = defaults[variant.key]; }
    else target = lastOther[variant.key] ?? variant.options.find(([option]) => option !== defaults[variant.key])[0];
    select(variant, target);
  }
  function resetMany(list, name) {
    const changed = list.filter(differs);
    if (!changed.length) return;
    keepScroll(() => { for (const variant of changed) { store.remove(variant.key); setValue(variant, defaults[variant.key], { persist: false }); } });
    syncUi();
    flash(`${name}: predefinite`);
  }

  // ---- costruzione del foglio
  const handle = h('button', { type: 'button', class: 'variants-handle', 'aria-label': 'Chiudi il pannello' });
  const title = h('h2', { class: 'variants-title' }, 'Varianti di prova');
  const closeButton = h('button', { type: 'button', class: 'variants-action is-text' }, 'Chiudi');
  const where = h('p', { class: 'variants-where' });
  const resetAll = h('button', { type: 'button', class: 'variants-action' }, 'Ripristina tutto');
  resets.push({ button: resetAll, list: VARIANTS });
  resetAll.addEventListener('click', () => resetMany(VARIANTS, 'Tutto'));
  body.append(handle, h('div', { class: 'variants-head' }, title, closeButton, where, resetAll));

  let openIds = GROUPS.map(group => group.id);
  try { const saved = JSON.parse(store.get('ui-open')); if (Array.isArray(saved)) openIds = saved; } catch { /* resta tutto aperto */ }
  const groupParts = [];

  for (const variant of VARIANTS) {
    if (!GROUPS.some(group => group.id === variant.group)) variant.group = 'altro';
    variant.sections = variant.sections.filter(id => ALL.includes(id));
    // priorità: coppia A/B nell'indirizzo, poi parametro nell'indirizzo, poi l'ultima scelta salvata, poi il valore di partenza della pagina
    const initial = sides.a[variant.key] || params.get(variant.key) || store.get(variant.key) || root.dataset[variant.key];
    if (variant.options.some(([value]) => value === initial)) { root.dataset[variant.key] = initial; variant.apply?.(initial); }
  }

  for (const group of GROUPS) {
    const list = VARIANTS.filter(variant => variant.group === group.id);
    if (!list.length) continue;
    const bodyId = 'variants-group-' + group.id;
    const count = h('span', { class: 'variants-count' }, String(list.length));
    const badge = h('span', { class: 'variants-badge' }); badge.hidden = true;
    const head = h('button', { type: 'button', class: 'variants-group-head', 'aria-controls': bodyId }, icon(group.icon), h('span', { class: 'variants-group-name' }, group.label), count, badge);
    const panel = h('div', { class: 'variants-group-body', id: bodyId });
    const setOpen = open => { head.setAttribute('aria-expanded', String(open)); panel.hidden = !open; };
    setOpen(openIds.includes(group.id));
    head.addEventListener('click', () => {
      const open = head.getAttribute('aria-expanded') !== 'true';
      setOpen(open);
      openIds = GROUPS.map(item => item.id).filter(id => (id === group.id ? open : openIds.includes(id)));
      store.set('ui-open', JSON.stringify(openIds));
    });
    for (const variant of list) {
      const card = h('fieldset', { class: 'variant' });
      const hintId = 'variant-hint-' + variant.key;
      card.setAttribute('aria-describedby', hintId);
      const touched = variant.sections.length === ALL.length ? 'tutta la pagina' : variant.sections.map(id => SECTIONS.find(section => section.id === id).label).join(', ');
      card.append(
        h('legend', {}, variant.label),
        h('p', { class: 'variant-hint', id: hintId }, variant.hint),
        h('p', { class: 'variant-sections' }, h('span', { class: 'variant-here-tag' }, 'Qui'), `Tocca: ${touched}`),
      );
      radios[variant.key] = [];
      for (const [value, text] of variant.options) {
        const label = h('label');
        const input = h('input', { type: 'radio', name: 'variant-' + variant.key, value });
        input.checked = root.dataset[variant.key] === value;
        input.addEventListener('change', () => select(variant, value));
        radios[variant.key].push(input);
        const mark = text.match(MARK);
        label.append(input, h('span', {}, text.replace(MARK, '')));
        if (mark) label.append(h('span', { class: 'variants-hidden-text' }, mark[0]));
        if (value === defaults[variant.key]) label.append(h('span', { class: 'variant-default' }, 'predefinita'));
        card.append(label);
      }
      const tools = h('div', { class: 'variant-tools' });
      if (variant.options.length > 1 && !variant.noCompare) {
        const compareButton = h('button', { type: 'button', class: 'variants-action' }, 'Confronta');
        compareButton.addEventListener('click', () => compare(variant));
        tools.append(compareButton);
      }
      const reset = h('button', { type: 'button', class: 'variants-action' }, 'Ripristina');
      reset.addEventListener('click', () => resetMany([variant], variant.label));
      resets.push({ button: reset, list: [variant] });
      tools.append(reset);
      card.append(tools);
      cards.push({ variant, card });
      panel.append(card);
    }
    const resetGroup = h('button', { type: 'button', class: 'variants-action variants-group-reset' }, `Ripristina ${group.label.toLowerCase()}`);
    resetGroup.addEventListener('click', () => resetMany(list, group.label));
    resets.push({ button: resetGroup, list });
    panel.append(resetGroup);
    groupParts.push({ group, list, badge });
    body.append(h('section', { class: 'variants-group' }, h('h3', { class: 'variants-group-title' }, head), panel));
  }

  // ---- linea a puntini
  const dots = SECTIONS.map(section => {
    const label = h('span', { class: 'variants-dot-label' });
    const button = h('button', { type: 'button', class: 'variants-dot' }, h('span', { class: 'variants-dot-mark' }), label);
    button.addEventListener('click', () => goTo(section.id));
    const item = h('li', {}, button);
    return { section, item, button, label };
  });
  tracker.append(h('ol', {}, ...dots.map(dot => dot.item)));
  let labelTimer;
  function showLabel() {
    tracker.classList.add('is-label');
    clearTimeout(labelTimer);
    labelTimer = setTimeout(() => tracker.classList.remove('is-label'), FLASH_MS);
  }
  // La pagina carica immagini mentre scorre e i blocchi si spostano: finito lo scorrimento si controlla di essere arrivati e, se serve, si corregge
  let goToken = 0;
  function goTo(id, retries = 3) {
    const token = ++goToken;
    const startedAt = userScrolledAt;
    const item = measure().find(entry => entry?.section.id === id);
    if (!item) return;
    scrollTo(0, scrollY); // ferma un eventuale scorrimento morbido ancora in corso, altrimenti il browser ignora il nuovo
    scrollTo({ top: scrollY + item.top, behavior: reduce.matches ? 'auto' : 'smooth' });
    showLabel();
    let last = -1;
    const check = () => {
      if (token !== goToken || userScrolledAt !== startedAt) return; // un altro tocco o le dita dell'utente hanno ripreso la mano
      if (Math.abs(scrollY - last) > 1) { last = scrollY; setTimeout(check, SETTLE_STEP_MS); return; }
      const now = measure().find(entry => entry?.section.id === id);
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      if (retries > 0 && now && !atEnd && Math.abs(now.top) > 2) goTo(id, retries - 1);
    };
    setTimeout(check, SETTLE_STEP_MS);
  }
  function refreshSection(announce) {
    const section = SECTIONS.find(item => item.id === current);
    for (const dot of dots) {
      const here = hereCount(dot.section.id);
      dot.item.classList.toggle('is-current', dot.section.id === current);
      if (dot.section.id === current) dot.button.setAttribute('aria-current', 'true'); else dot.button.removeAttribute('aria-current');
      dot.button.setAttribute('aria-label', `Vai a ${dot.section.label}, ${here} varianti qui`);
      dot.label.textContent = `${dot.section.label} · ${here}`;
    }
    where.replaceChildren('Sei in ', h('strong', {}, section.label), ` · ${hereCount(current)} varianti toccano questa parte`);
    for (const { variant, card } of cards) card.classList.toggle('is-here', touches(variant, current));
    for (const part of groupParts) {
      const here = part.list.filter(variant => touches(variant, current)).length;
      part.badge.hidden = here === 0;
      part.badge.textContent = `${here} qui`;
    }
    if (announce) showLabel();
  }
  // A 320 px Aa non sta accanto a «Conferma presenza» (7 px di sovrapposizione): in quel caso sale sopra di lei, dove il foglio si adegua
  const cta = document.querySelector('.float-cta');
  function placeDock() {
    wrapper.classList.remove('is-lifted');
    const a = toggle.getBoundingClientRect();
    const c = cta?.getBoundingClientRect();
    if (c && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) wrapper.classList.add('is-lifted');
  }
  let frame = 0;
  function onScroll() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      placeDock();
      const id = readCurrent();
      if (id !== current) { current = id; refreshSection(true); }
    });
  }
  for (const type of ['wheel', 'touchstart', 'keydown']) addEventListener(type, () => { userScrolledAt = performance.now(); }, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  if ('ResizeObserver' in window) { const observer = new ResizeObserver(onScroll); observer.observe(document.body); if (cta) observer.observe(cta); }

  // ---- apertura, chiusura, focus
  function setOpen(open, { focusToggle = true } = {}) {
    body.hidden = !open;
    scrim.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) { current = readCurrent(); refreshSection(false); syncUi(); body.focus({ preventScroll: true }); }
    else if (focusToggle) toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => setOpen(body.hidden));
  scrim.addEventListener('click', () => setOpen(false));
  closeButton.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !body.hidden) setOpen(false); });
  // la maniglia chiude col tocco o trascinandola verso il basso
  let dragFrom = null;
  let dragged = false;
  handle.addEventListener('pointerdown', event => { dragFrom = event.clientY; dragged = false; handle.setPointerCapture(event.pointerId); });
  handle.addEventListener('pointermove', event => {
    if (dragFrom === null) return;
    const dy = Math.max(0, event.clientY - dragFrom);
    if (dy > 6) { dragged = true; body.style.transform = `translateY(${dy}px)`; }
  });
  const endDrag = event => {
    if (dragFrom === null) return;
    const dy = event.clientY - dragFrom;
    dragFrom = null;
    body.style.transform = '';
    if (dragged && dy > parseFloat(getComputedStyle(root).fontSize) * 4) setOpen(false);
  };
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);
  handle.addEventListener('click', () => { if (!dragged) setOpen(false); dragged = false; });

  // ---- A/B da indirizzo: un tasto accanto ad Aa alterna le due versioni
  dock.append(toggle);
  if (compareUrl) {
    const ab = h('button', { type: 'button', class: 'variants-ab' }, 'A');
    const keys = [...new Set([...Object.keys(sides.a), ...Object.keys(sides.b)])];
    const label = () => ab.setAttribute('aria-label', `Alterna le due versioni, ora guardi ${side.toUpperCase()}`);
    label();
    ab.addEventListener('click', () => {
      side = side === 'a' ? 'b' : 'a';
      keepScroll(() => { for (const key of keys) { const variant = VARIANTS.find(item => item.key === key); setValue(variant, sides[side][key] ?? defaults[key], { persist: false }); } });
      syncUi();
      ab.textContent = side.toUpperCase();
      label();
      flash(`${side.toUpperCase()} · ${keys.map(key => { const variant = VARIANTS.find(item => item.key === key); return `${variant.label}: ${optionText(variant, root.dataset[key])}`; }).join(', ')}`);
    });
    dock.append(ab);
  }

  const wrapper = h('div', { class: 'variants' }, scrim, body, tracker, flashBox, dock);
  document.body.append(wrapper);
  placeDock();
  current = readCurrent();
  refreshSection(false);
  syncUi();
}
