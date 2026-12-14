// F35: la finestra flottante del modulo «Ci sarete?». Si scarica solo quando serve (src/main.js la importa vicino al blocco in pagina, al tocco o dal link ?i=).
// La logica del modulo (validazione, invio, scheda «Avete già risposto») resta in main.js; qui vivono apertura, chiusura, focus, inerzia del resto e lo spostamento
// del blocco nella pagina per la variante «In pagina» del pannello ?prova. Gli eventi con cui si parlano:
//   rsvp:request-open  (da nav.js)   chiede di aprire la finestra
//   rsvp:will-open / rsvp:opening    prima di aprire: nav.js chiude i suoi fogli, main.js scarica la busta
//   rsvp:seal / rsvp:unseal          main.js: invio riuscito / «Modificare ancora la risposta»

const root = document.documentElement;
const $ = id => document.getElementById(id);
const stage = $('rsvp-stage'), dialog = $('rsvp-dialog'), form = $('rsvp-form'), submit = $('rsvp-submit'), status = $('rsvp-status');
const envelope = document.querySelector('.rsvp-envelope'), reopen = $('rsvp-reopen'), scene = document.querySelector('.rsvp-scene'), after = document.querySelector('.rsvp-after');
const slot = document.querySelector('.rsvp-slot'), discard = $('rsvp-discard');
const extras = $('rsvp-extras'), extrasToggle = $('rsvp-extras-toggle'), existing = $('rsvp-existing');
const short = document.querySelector('.rsvp-short'), section = $('rsvp-title').closest('section');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let isOpen = false, opener = null, dirty = false, closeTimer = 0, sealFocus = 0, lockedY = 0, beforeDiscard = null;
let inerted = [], placed = 'card';

const floating = () => root.dataset.modulo === 'float';
const busy = () => form.getAttribute('aria-busy') === 'true';
const sealed = () => stage.classList.contains('is-sealed');
// Un tempo scritto in un token CSS (secondi) in millisecondi; con riduci-movimento le transizioni non ci sono e si va subito.
const ms = name => (reduce.matches ? 0 : parseFloat(getComputedStyle(root).getPropertyValue(name)) * 1000 || 0);
const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';

dialog.tabIndex = -1;
stage.tabIndex = -1;

function lockScroll() {
  lockedY = scrollY;
  document.body.style.setProperty('--sheet-scroll-top', `${-lockedY}px`);
  [root, document.body].forEach(el => el.classList.add('sheet-scroll-locked'));
}
function unlockScroll() {
  [root, document.body].forEach(el => el.classList.remove('sheet-scroll-locked'));
  document.body.style.removeProperty('--sheet-scroll-top');
  scrollTo(0, lockedY);
}
// Tutto il resto della pagina (menu, pulsante flottante, pannello ?prova, fogli) è inerte finché la finestra è aperta.
function inertRest(on) {
  if (on) inerted = [...document.body.children].filter(node => node !== stage && !node.inert && !['SCRIPT', 'STYLE', 'LINK'].includes(node.tagName));
  inerted.forEach(node => { node.inert = on; });
  if (!on) inerted = [];
}

// Allergie e messaggio restano chiusi finché non servono; si aprono da soli se hanno già del testo. Il tocco sul comando è in main.js (F51).
function syncExtras() {
  const filled = Boolean(form.elements.allergies.value || form.elements.notes.value);
  if (filled) setExtras(true);
}
function setExtras(openIt) {
  extras.hidden = !openIt;
  extrasToggle.setAttribute('aria-expanded', String(openIt));
}
function initialFocus() {
  if (sealed()) return ($('rsvp-done-close'));
  if (!existing.hidden) return $('rsvp-existing-title');
  return dialog;
}

export function open(trigger) {
  if (isOpen || !floating()) return;
  clearTimeout(closeTimer);
  document.dispatchEvent(new Event('rsvp:will-open'));
  const active = document.activeElement;
  opener = trigger || (active && active !== document.body ? active : null) || $('rsvp-open');
  document.dispatchEvent(new Event('rsvp:opening'));
  isOpen = true;
  dirty = false;
  lockScroll();
  inertRest(true);
  syncExtras();
  stage.hidden = false;
  void stage.offsetWidth; // la transizione parte dallo stato chiuso
  stage.classList.add('is-open');
  initialFocus().focus({ preventScroll: true });
}

function finishClose() {
  stage.hidden = true;
  inertRest(false);
  unlockScroll();
  isOpen = false;
  // Il pulsante flottante può essere inerte (si ritira sul blocco): in quel caso il focus torna al pulsante nella pagina.
  const target = opener && opener.isConnected && !opener.closest('[inert]') && visible(opener) ? opener : $('rsvp-open');
  target?.focus({ preventScroll: true });
  opener = null;
}
export function close() {
  if (!isOpen) return;
  hideDiscard(false);
  clearTimeout(sealFocus);
  stage.classList.remove('is-open');
  closeTimer = setTimeout(finishClose, ms('--rsvp-open-duration'));
}
// Chiusura chiesta dall'ospite (Esc, tocco fuori, «Chiudi»): con dati inseriti e non inviati prima si chiede conferma. Durante l'invio non si chiude.
export function requestClose() {
  if (!isOpen || busy()) return;
  if (dirty && !sealed() && existing.hidden) showDiscard();
  else close();
}

function showDiscard() {
  beforeDiscard = document.activeElement;
  dialog.inert = true;
  discard.hidden = false;
  $('rsvp-discard-keep').focus({ preventScroll: true });
}
function hideDiscard(restore = true) {
  if (discard.hidden) return;
  discard.hidden = true;
  dialog.inert = false;
  if (restore && beforeDiscard?.isConnected) beforeDiscard.focus({ preventScroll: true });
  beforeDiscard = null;
}
$('rsvp-discard-keep').addEventListener('click', () => hideDiscard());
$('rsvp-discard-leave').addEventListener('click', () => { dirty = false; close(); });
$('rsvp-close').addEventListener('click', requestClose);
$('rsvp-done-close').addEventListener('click', requestClose);
$('rsvp-scrim').addEventListener('click', () => (discard.hidden ? requestClose() : hideDiscard()));

form.addEventListener('input', () => { dirty = true; });
form.addEventListener('click', event => { if (event.target.closest('.step')) dirty = true; });

// Esc e ciclo del focus dentro la finestra (o dentro la conferma, se aperta).
document.addEventListener('keydown', event => {
  if (!isOpen) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    if (!discard.hidden) hideDiscard(); else requestClose();
    return;
  }
  if (event.key !== 'Tab') return;
  const scope = discard.hidden ? stage : discard;
  const stops = [...scope.querySelectorAll(FOCUSABLE)].filter(visible);
  if (!stops.length) { event.preventDefault(); return; }
  // Il ciclo è esplicito (come nei fogli di nav.js): il Tab nativo di Safari salta pulsanti e cerchi, e dal fondo uscirebbe dalla finestra.
  event.preventDefault();
  const index = stops.indexOf(document.activeElement);
  const next = event.shiftKey ? (index <= 0 ? stops.length - 1 : index - 1) : (index === -1 || index === stops.length - 1 ? 0 : index + 1);
  stops[next].focus({ preventScroll: true });
}, true);

syncExtras(); // la risposta esistente può essere arrivata prima del modulo
document.addEventListener('rsvp:request-open', () => open());
// Invio riuscito: la scheda entra nella busta. Il focus passa alla finestra stessa e, quando compaiono i pulsanti dopo il grazie, a «Chiudi».
document.addEventListener('rsvp:seal', () => {
  if (!floating()) return;
  dirty = false;
  hideDiscard(false);
  stage.classList.add('is-sealed');
  if (isOpen) {
    stage.focus({ preventScroll: true });
    sealFocus = setTimeout(() => { if (sealed() && isOpen) $('rsvp-done-close').focus({ preventScroll: true }); }, ms('--env-thanks-delay'));
  }
});
document.addEventListener('rsvp:unseal', () => {
  clearTimeout(sealFocus);
  stage.classList.remove('is-sealed');
  if (isOpen) form.elements.name.focus({ preventScroll: true });
});

// Voce «Modulo» del pannello ?prova: «card» (predefinita, il markup di index.html), «float» (finestra modale in fondo al body) o «pagina» (il modulo lungo di prima).
export function setMode(mode) {
  if (!['card', 'float', 'pagina'].includes(mode) || placed === mode) return;
  if (isOpen) { clearTimeout(closeTimer); stage.classList.remove('is-open'); finishClose(); }
  placed = mode;
  const inline = mode === 'pagina', modal = mode === 'float';
  root.dataset.modulo = mode;
  stage.classList.toggle('is-float', !inline);
  stage.classList.toggle('is-card', mode === 'card');
  stage.classList.toggle('is-open', mode === 'card');
  stage.classList.remove('is-sealed');
  slot.classList.remove('is-sealed');
  if (modal) { document.body.append(stage); stage.hidden = true; } else { short.after(stage); stage.hidden = false; }
  if (modal) { dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true'); dialog.setAttribute('aria-labelledby', 'rsvp-dialog-title'); }
  else { dialog.setAttribute('role', inline ? 'presentation' : 'group'); dialog.removeAttribute('aria-modal'); dialog.setAttribute('aria-labelledby', 'rsvp-title'); }
  if (inline) dialog.removeAttribute('role');
  section.setAttribute('aria-labelledby', inline ? 'rsvp-dialog-title' : 'rsvp-title');
  if (inline) {
    slot.append(envelope);
    dialog.append(reopen);
    form.insertBefore(submit, status);
    setExtras(true);
  } else {
    scene.insertBefore(envelope, after);
    after.prepend(reopen);
    setExtras(false);
    syncExtras();
  }
  // La busta già chiusa resta tale: riappare al posto della scheda.
  if (form.dataset.state === 'success') (inline ? slot : stage).classList.add('is-sealed');
}
