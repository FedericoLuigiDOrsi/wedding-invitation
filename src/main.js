import './map-scene.js'; import './nav.js';
import { mountScene } from './scene.js';
import { applyUi } from './layout.js';
import { HERO_SCENE } from './hero-scene.js';
import { mountHeroIntro } from './hero-intro.js';
import { startIntro } from './intro.js';
import { EVENT, RSVP_ENDPOINT } from './config.js';
import { rsvpMode, isAperto, initAperto, readAperto, errorsAperto, showErrorsAperto } from './aperto.js';
import { t, say, setLang, pickLang, suggestLang, langButtons } from './copy.js';

// F53: lingua della pagina prima di tutto il resto (intro compresa). Il selettore in prima schermata compare solo con JavaScript.
setLang(pickLang());
const heroLangs = document.querySelector('.hero .lang-switch');
heroLangs?.append(...langButtons());
if (heroLangs) heroLangs.hidden = false;


// Link personale del nucleo (?i=CODICE): due richieste in parallelo a /api/nucleo. Quella veloce (`rapido`: solo cognome e persone, circa 0,25 s)
// serve al nome sulla busta dell'intro; quella completa (con la risposta già data, più lenta) serve al modulo RSVP.
const isMock = RSVP_ENDPOINT === 'mock:local';
// /aperto: il link aperto non ha codice, quindi ?i= si ignora del tutto (niente /api/nucleo, niente precompilazione).
const aperto = isAperto(location.pathname);
const inviteCode = aperto ? '' : (new URLSearchParams(location.search).get('i') || '').toUpperCase();
const validInvite = !isMock && /^[A-Z0-9]{6}$/.test(inviteCode);
const nocode = rsvpMode({ isProd: import.meta.env.PROD, isMock, validInvite, aperto }) === 'nocode';
const askNucleo = extra => (validInvite
  ? fetch(`/api/nucleo?i=${inviteCode}${extra}`).then(r => (r.ok ? r.json() : null)).catch(() => null)
  : Promise.resolve(null));
const nucleoRequest = askNucleo('');
const quickNucleo = askNucleo('&rapido=1');
// F53: la famiglia può avere una lingua in Airtable (campo «Lingua» di Nuclei); vale se l'ospite non ne ha scelta una a mano.
[quickNucleo, nucleoRequest].forEach(request => request.then(n => { if (n?.lingua) suggestLang(n.lingua); }));
// F02: la lettera stampata porta al hero già impaginato.
const introRun = startIntro({ nucleo: quickNucleo });

const eventTime = Date.parse(EVENT.start);
let countdownTimer;
const countdown = document.querySelector('#countdown');
function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((eventTime - Date.now()) / 1000));
  document.querySelector('#countdown-fallback').hidden = true;
  countdown.hidden = remaining === 0;
  document.querySelector('#countdown-final').hidden = remaining !== 0;
  const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60];
  ['days', 'hours', 'minutes', 'seconds'].forEach((id, index) => {
    document.getElementById(id).textContent = String(values[index]).padStart(2, '0');
  });
  if (remaining === 0) clearInterval(countdownTimer);
}
function startCountdown() {
  clearInterval(countdownTimer);
  if (Date.now() < eventTime) countdownTimer = setInterval(updateCountdown, 1000);
  updateCountdown();
}
startCountdown();
window.addEventListener('pageshow', startCountdown);
document.addEventListener('visibilitychange', () => { if (!document.hidden) startCountdown(); });

const utcDate = value => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const escapeIcs = value => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
// RFC 5545: righe CRLF e folding a 75 ottetti senza dividere caratteri UTF-8.
function foldLine(line) {
  const encoder = new TextEncoder();
  let result = '';
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) { result += '\r\n '; bytes = 1; }
    result += character;
    bytes += size;
  }
  return result;
}
function calendarFile() {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invito AK//Matrimonio//IT', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:20270522-arturo-kira@invito-ak', `DTSTAMP:${utcDate(Date.now())}`,
    `DTSTART:${utcDate(EVENT.start)}`, `DTEND:${utcDate(EVENT.end)}`,
    `SUMMARY:${escapeIcs(t('ics.title'))}`, `LOCATION:${escapeIcs(EVENT.location)}`,
    `DESCRIPTION:${escapeIcs(t('ics.description'))}`, 'END:VEVENT', 'END:VCALENDAR',
  ].map(foldLine).join('\r\n') + '\r\n';
}
const calendarButton = document.querySelector('#calendar-download');
calendarButton.disabled = false;
calendarButton.addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([calendarFile()], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'arturo-kira-15-maggio-2027.ics';
  document.body.append(link);
  link.click();
  link.remove();
  // Consente al browser di acquisire il Blob prima del rilascio.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
function setGoogleUrl() {
  const googleUrl = new URL('https://calendar.google.com/calendar/render');
  Object.entries({ action: 'TEMPLATE', text: t('ics.title'), dates: `${utcDate(EVENT.start)}/${utcDate(EVENT.end)}`, ctz: 'Europe/Rome', location: EVENT.location, details: t('ics.description') }).forEach(([key, value]) => googleUrl.searchParams.set(key, value));
  document.querySelector('#google-calendar').href = googleUrl.href;
}
setGoogleUrl();
document.addEventListener('lingua', setGoogleUrl);

// Mappe: il pulsante pieno è l'app del telefono (Apple Maps su iPhone e iPad, Google altrove); l'altra resta come link piccolo.
const isApple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
document.querySelectorAll('.map-links').forEach(group => group.querySelector(`a[data-map="${isApple ? 'google' : 'apple'}"]`)?.classList.add('is-secondary'));

const form = document.querySelector('#rsvp-form');
const submit = document.querySelector('#rsvp-submit');
const status = document.querySelector('#rsvp-status');
const controls = () => [...form.querySelectorAll('input, textarea, button.step, .aperto-remove, #aperto-add')]; // le righe di /aperto nascono dopo
let sending = false;
let completed = false;
let failed = false;
let requestController;
submit.disabled = false;
if (!isMock) document.querySelector('#rsvp-mode').hidden = true;
// Link personale del nucleo (?i=CODICE): precompila nome e numero di persone. Senza codice il modulo resta quello generico.
// F18: se il nucleo ha già risposto, al posto del modulo compare la scheda «Avete già risposto»; «Modifica» apre il modulo compilato.
const slot = document.querySelector('.rsvp-slot');
const existing = document.querySelector('#rsvp-existing');
const reopen = document.querySelector('#rsvp-reopen');
const note = document.querySelector('#rsvp-for');
const thanks = document.querySelector('.env-thanks-text');
const envelope = document.querySelector('.rsvp-envelope');
// F35: il modulo vive in una finestra flottante (src/rsvp-float.js, scaricata quando serve); con la variante «In pagina» del pannello ?prova torna nella sezione.
const stage = document.querySelector('#rsvp-stage');
const inline = () => document.documentElement.dataset.modulo === 'pagina'; // «Attuale»: il modulo lungo, senza card né finestra
const floating = () => !inline();
let floatModule;
const loadFloat = () => (floatModule ??= import('./rsvp-float.js'));
const openFloat = trigger => { if (document.documentElement.dataset.modulo === 'float') loadFloat().then(float => float.open(trigger)); };
const rsvpOpen = document.querySelector('#rsvp-open');
rsvpOpen.addEventListener('click', () => openFloat(rsvpOpen));
['pointerdown', 'focus'].forEach(type => rsvpOpen.addEventListener(type, loadFloat, { once: true }));
document.addEventListener('rsvp:request-open', () => openFloat());
// Pannello ?prova: la voce «Modulo» si può scegliere anche dall'indirizzo (?prova&modulo=float|card|pagina) prima che il pannello si carichi.
const forcedModulo = new URLSearchParams(location.search).has('prova') ? new URLSearchParams(location.search).get('modulo') : null;
if (['float', 'pagina'].includes(forcedModulo)) { document.documentElement.dataset.modulo = forcedModulo; loadFloat().then(float => float.setMode(forcedModulo)); }
document.addEventListener('rsvp:opening', () => loadEnvelope());
let hasReply = false; // esiste già una risposta del nucleo: l'invio la aggiorna invece di crearne una nuova
let canUpdate = false; // il sito ha riconosciuto il codice: solo allora il server può ritrovare la riga da aggiornare
// F53: ogni riga porta la sua chiave (src/copy.js): al cambio di lingua si riscrive da sola. Allergie e messaggio restano come li ha scritti l'ospite.
const lines = (target, items) => target.replaceChildren(...items.map(([key, vars]) => { const line = document.createElement('p'); say(line, key, vars); return line; }));
function showExisting(r) {
  const people = { count: ['people', r.persone] };
  lines(document.querySelector('#rsvp-summary'), [
    !r.partecipa ? ['existing.no'] : r.bambini ? ['existing.yes.children', { persone: people, bambini: { count: ['children', r.bambini] } }] : ['existing.yes', { persone: people }],
    ...(r.allergie ? [['existing.allergies', { testo: r.allergie }]] : []), ...(r.messaggio ? [['existing.message', { testo: r.messaggio }]] : []),
  ]);
  say(document.querySelector('#rsvp-existing-date'), r.data ? 'existing.date' : '', { data: { date: r.data } });
  slot.hidden = true;
  existing.hidden = false;
}
// F51: i campi che l'ospite ha già cambiato. L'invito può arrivare in ritardo: quello che è suo non si riscrive.
const edited = new Set();
form.addEventListener('input', event => edited.add(event.target.name));
const fill = (name, value) => { if (!edited.has(name)) form.elements[name].value = value; };
// Finché il sito non ha letto la risposta salvata (o saputo che non c'è) l'invio è «alla cieca»: il server non cancella allergie e messaggio con campi vuoti.
let replyUnseen = validInvite;
let replyUnreadable = false; // il server non è riuscito a leggerla: niente invio a un tocco
// F51 (F47): allergie e messaggio si aprono da qui, senza aspettare il file della finestra (rsvp-float.js).
const extras = document.querySelector('#rsvp-extras');
const extrasToggle = document.querySelector('#rsvp-extras-toggle');
// F51 F1: misura solo campi visibili, anche dopo compilazione automatica e riapertura.
const textareas = [...form.querySelectorAll('textarea')];
function growTextareas() {
  textareas.forEach(field => {
    if (!field.getClientRects().length) return;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight + field.offsetHeight - field.clientHeight}px`;
  });
}
form.addEventListener('input', growTextareas);
form.addEventListener('change', growTextareas);
let formWidth;
const textSizeWatch = new ResizeObserver(([entry]) => {
  if (entry.contentRect.width === formWidth) return;
  formWidth = entry.contentRect.width;
  growTextareas();
});
textSizeWatch.observe(form);
document.fonts.ready.then(growTextareas);
window.addEventListener('pagehide', () => textSizeWatch.disconnect());
window.addEventListener('pageshow', () => { textSizeWatch.observe(form); growTextareas(); });
function setExtras(open) {
  extras.hidden = !open;
  extrasToggle.setAttribute('aria-expanded', String(open));
  if (open) growTextareas();
}
extrasToggle.addEventListener('click', () => {
  const open = extras.hidden;
  setExtras(open);
  if (open) form.elements.allergies.focus();
});
// F51: «Invio» sulla riga del nome chiude la tastiera, non invia il modulo ancora da compilare.
form.elements.name.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  event.target.blur();
});
function fillFromReply(r, nucleo) {
  fill('name', r.nome || nucleo.cognome);
  fill('attendance', r.partecipa ? 'yes' : 'no');
  fill('people', r.partecipa && r.persone ? r.persone : nucleo.componenti);
  fill('children', Math.min(r.partecipa ? r.bambini : 0, Number(form.elements.people.value)));
  // Allergie e messaggio: un campo vuoto non è una scelta dell'ospite, il testo salvato torna.
  form.elements.allergies.value ||= r.allergie;
  form.elements.notes.value ||= r.messaggio;
  if (form.elements.allergies.value || form.elements.notes.value) setExtras(true);
}
if (!isMock && /^[A-Z0-9]{6}$/.test(inviteCode)) {
  nucleoRequest.then(nucleo => {
    if (!nucleo?.ok) return;
    canUpdate = true;
    replyUnreadable = Boolean(nucleo.rispostaIgnota);
    // F51: se l'ospite ha già cominciato (scelta compresa) resta il suo modulo con «Invia»: niente invio a un tocco e niente scheda al suo posto.
    const started = edited.size > 0;
    touched ||= started;
    fill('name', nucleo.cognome);
    fill('people', nucleo.componenti || 1);
    if (nucleo.risposta && !sending && !completed) {
      hasReply = true;
      replyUnseen = false;
      fillFromReply(nucleo.risposta, nucleo);
      say(submit, 'form.update');
      if (!started) showExisting(nucleo.risposta);
      say(note, 'invite.reply', { data: { date: nucleo.risposta.data } });
    } else {
      if (!nucleo.risposta && !replyUnreadable) replyUnseen = false;
      say(note, 'invite.for', { cognome: nucleo.cognome, persone: { count: ['people', nucleo.componenti] } });
    }
    updateSteps();
    note.hidden = !existing.hidden;
    syncQuick();
  }).catch(() => {});
}
// F35: il link personale apre la finestra da solo, dopo l'intro e appena arriva (o non arriva) la risposta di /api/nucleo; se il nucleo ha già risposto si apre sulla scheda «Avete già risposto».
if (validInvite) {
  const nucleoReady = Promise.race([nucleoRequest, new Promise(resolve => setTimeout(resolve, 2500))]);
  Promise.all([nucleoReady, introRun.done]).then(() => openFloat());
}
document.querySelector('#rsvp-edit').addEventListener('click', () => {
  existing.hidden = true;
  slot.hidden = false;
  growTextareas();
  note.hidden = false;
  form.elements.name.focus();
});
document.querySelector('#rsvp-keep').addEventListener('click', event => {
  // F51: se ne va solo la domanda; «Modifica la risposta» resta.
  event.currentTarget.hidden = true;
  document.querySelector('#rsvp-existing-ask').hidden = true;
  say(document.querySelector('#rsvp-kept'), 'existing.kept');
});
// Dopo un invio riuscito si può tornare al modulo, già compilato: il secondo invio aggiorna la stessa riga.
reopen.addEventListener('click', () => {
  slot.classList.remove('is-sealed'); // F17: la busta si ritira e il modulo torna nel flusso
  form.style.removeProperty('--fold-from');
  delete envelope.dataset.sealed;
  stage.classList.remove('is-sealed');
  document.dispatchEvent(new Event('rsvp:unseal'));
  completed = false;
  failed = false;
  reopen.hidden = true;
  state('initial');
  say(submit, 'form.update');
  lock(false);
  form.elements.name.focus();
});
// Album: il link compare solo quando gli sposi lo sbloccano da Airtable.
if (!isMock) {
  fetch('/api/album').then(r => r.json()).then(album => {
    if (!album.unlocked) return;
    document.querySelector('#album-link').href = album.url;
    document.querySelector('#album').hidden = false;
  }).catch(() => {});
}
function state(name, key = '') {
  form.dataset.state = name;
  say(status, key);
}
function lock(locked) {
  controls().forEach(control => { control.disabled = locked; });
  submit.disabled = locked;
  form.setAttribute('aria-busy', String(sending));
  if (!locked) { updateSteps(); if (aperto) form.dispatchEvent(new Event('aperto:sync')); } // riabilita «Togli» e «Aggiungi persona» solo dove serve
}
// F17: contatori tondi − / + sopra i campi numerici veri (restano scrivibili e validati come prima). I bambini non superano le persone.
const steps = [...form.querySelectorAll('.step')];
const stepLimits = input => [Number(input.min), input.name === 'children' ? Math.min(Number(input.max), Number(form.elements.people.value) || 0) : Number(input.max)];
function updateSteps() {
  steps.forEach(button => {
    const input = form.elements[button.dataset.for];
    const [min, max] = stepLimits(input);
    const value = Number(input.value);
    button.disabled = Number(button.dataset.step) < 0 ? value <= min : value >= max;
  });
}
steps.forEach(button => button.addEventListener('click', () => {
  const input = form.elements[button.dataset.for];
  const [min, max] = stepLimits(input);
  const current = Number.isInteger(Number(input.value)) && input.value !== '' ? Number(input.value) : min;
  input.value = String(Math.min(max, Math.max(min, current + Number(button.dataset.step))));
  edited.add(input.name); // i tasti − / + non generano l'evento input
  if (input.name === 'people' && Number(form.elements.children.value) > Number(input.value)) form.elements.children.value = input.value;
  updateSteps();
  if (button.disabled) input.focus();
}));
form.addEventListener('input', updateSteps);
// F17: i livelli della busta (circa 70 KB) si scaricano solo quando il modulo sta per entrare nello schermo (o al primo tocco), non nel peso della prima schermata.
const envelopeImages = [...document.querySelectorAll('.rsvp-envelope img[data-src]')];
let envelopeWatch;
function loadEnvelope() {
  envelopeWatch?.disconnect();
  envelopeImages.forEach(img => { if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); } });
}
if ('IntersectionObserver' in window) {
  envelopeWatch = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) loadEnvelope(); }, { rootMargin: '100% 0px' });
  envelopeWatch.observe(form);
  envelopeWatch.observe(document.querySelector('.rsvp-short'));
  new IntersectionObserver((entries, watch) => { if (entries.some(entry => entry.isIntersecting)) { watch.disconnect(); loadFloat(); } }, { rootMargin: '100% 0px' }).observe(document.querySelector('.rsvp-short'));
} else loadEnvelope();
form.addEventListener('focusin', loadEnvelope, { once: true });
updateSteps();
// F37: invio a un tocco. Con il link personale (?i=CODICE) e il nucleo riconosciuto nome e persone sono già noti: toccando «Sì, ci saremo» o «Non potremo esserci» compare subito
// la conferma in scheda («Fatto! Abbiamo segnato N persone», con «Modifica» per qualche istante) e parte l'invio, poi la scheda entra nella busta; nessun «Invia» da premere.
// Persone = componenti del nucleo, bambini 0, allergie e messaggio vuoti: i dettagli si aggiungono dopo con «Modificare ancora la risposta» (stessa riga, F18).
// Senza codice, con una risposta già data, dopo aver toccato un campo o «Aggiungi allergie o un messaggio», o scegliendo da tastiera, resta il modulo completo con «Invia».
// data-quick sulla card: on = pronta, busy = invio in corso, off = modulo completo.
const quickEdit = document.querySelector('#rsvp-quick-edit');
let quick = null;     // { cancelled, wake, timer } finché un invio rapido è in corso
let touched = false;  // l'ospite ha cominciato a dettagliare: da qui in poi si invia con «Invia»
let lastPointer = -Infinity;
const quickReady = () => !aperto && canUpdate && !replyUnreadable && !hasReply && !touched && !completed && !sending && form.elements.name.value.trim().length >= 2;
function syncQuick() {
  stage.dataset.quick = quick ? 'busy' : quickReady() ? 'on' : 'off';
  document.querySelector('#rsvp-quick-hint').hidden = stage.dataset.quick !== 'on';
}
const quickDwell = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rsvp-quick-dwell')) * 1000 || 0;
function quickMessage() {
  if (form.elements.attendance.value !== 'yes') return `${t('quick.done')} ${t('quick.no')}`;
  const people = Number(form.elements.people.value) || 1;
  return `${t('quick.done')} ${people === 1 ? t('quick.one') : t('quick.many', { n: people })}`;
}
form.addEventListener('pointerdown', () => { lastPointer = performance.now(); }, true);
form.addEventListener('input', event => { if (event.target.name !== 'attendance') { touched = true; syncQuick(); } });
form.addEventListener('click', event => {
  if (event.target.closest('.step, #rsvp-extras-toggle')) { touched = true; syncQuick(); return; }
  if (!event.target.matches('input[name="attendance"]') || !quickReady()) return;
  // il tocco o il clic parte da un puntatore; da tastiera (frecce tra le due scelte, assistive) la scelta si fa e si invia con «Invia»
  if (performance.now() - lastPointer > 1000) { touched = true; syncQuick(); return; }
  quick = { cancelled: false, wake: null, timer: 0 };
  syncQuick();
  quickEdit.hidden = false;
  form.requestSubmit();
});
quickEdit.addEventListener('click', () => {
  if (!quick) return;
  quick.cancelled = true;
  clearTimeout(quick.timer);
  quick.wake?.();
});
function endQuick() { clearTimeout(quick?.timer); quick = null; quickEdit.hidden = true; syncQuick(); }
syncQuick();
if (nocode) { slot.hidden = true; document.querySelector('#rsvp-nocode').hidden = false; } // senza codice il modulo generico non si mostra (INV-RSVP-009)
if (aperto) {
  initAperto(form);
  document.querySelector('#rsvp-for').hidden = true;
}
function validate() {
  const attendance = form.elements.attendance.value;
  const people = Number(form.elements.people.value);
  const children = Number(form.elements.children.value);
  const rows = aperto && attendance === 'yes'; // su /aperto con «sì» nome e conteggi vengono dalle righe dei partecipanti
  const errors = {
    name: !rows && form.elements.name.value.trim().length < 2 ? 'error.name' : '',
    attendance: attendance ? '' : 'error.attendance',
    people: !aperto && attendance !== 'no' && (!Number.isInteger(people) || people < 1 || people > 120) ? 'error.people' : '',
    children: !aperto && attendance !== 'no' && (form.elements.children.value === '' || !Number.isInteger(children) || children < 0 || children > people) ? 'error.children' : '',
  };
  let firstInvalid;
  Object.entries(errors).forEach(([name, message]) => {
    const fields = name === 'attendance' ? [...form.querySelectorAll('[name="attendance"]')] : [form.elements[name]];
    fields.forEach(field => {
      field.setAttribute('aria-invalid', String(Boolean(message)));
      if (message && !firstInvalid) firstInvalid = field;
    });
    const error = document.getElementById(`${name}-error`);
    say(error, message);
    error.hidden = !message;
  });
  const rowData = aperto ? readAperto(form) : null;
  if (aperto) firstInvalid ??= showErrorsAperto(form, errorsAperto(rowData, attendance));
  if (firstInvalid) { state('invalid', 'error.check'); firstInvalid.focus(); return null; }
  if (aperto) {
    const first = rowData.people[0];
    return {
      aperto: true, attendance,
      name: rows ? `${first.first} ${first.last}` : form.elements.name.value.trim(),
      notes: form.elements.notes.value.trim(), website: form.elements.website.value,
      ...(rows && rowData),
    };
  }
  return {
    name: form.elements.name.value.trim(), attendance,
    people: attendance === 'no' ? 0 : people,
    children: attendance === 'no' ? 0 : children,
    allergies: form.elements.allergies.value.trim(), notes: form.elements.notes.value.trim(),
    website: form.elements.website.value,
    token: inviteCode,
    ...(replyUnseen && { cieco: true }),
  };
}
async function sendRsvp(payload, signal) {
  if (isMock) {
    // Mock locale: nessuna rete, nessuna persistenza, nessun dato nei log.
    await new Promise(resolve => queueMicrotask(resolve));
    if (signal.aborted) throw new DOMException('Richiesta interrotta', 'AbortError');
    return;
  }
  const response = await fetch(RSVP_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal, credentials: 'omit' });
  if (!response.ok) throw new Error('Conferma non ricevuta');
  const result = await response.json();
  if (result.ok !== true) throw new Error('Conferma non ricevuta');
  return result;
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending || completed) return;
  const payload = validate();
  if (!payload) return;
  loadEnvelope();
  sending = true;
  if (quick) { state('quick'); status.textContent = quickMessage(); } // resta solo qualche istante: non segue il cambio di lingua
  else state(failed ? 'retry' : 'submitting', failed ? 'form.retrying' : 'form.sending');
  say(submit, 'form.sending');
  lock(true);
  requestController = new AbortController();
  // Limite funzionale di rete, non durata di animazione.
  const timeout = setTimeout(() => requestController.abort(), 15000);
  try {
    const result = await sendRsvp(payload, requestController.signal);
    const updated = hasReply || result?.aggiornata === true;
    if (quick) {
      // la conferma resta in scheda per un attimo, con «Modifica»; poi la scheda entra nella busta
      if (!quick.cancelled) await new Promise(resolve => { quick.wake = resolve; quick.timer = setTimeout(resolve, quickDwell()); });
      if (quick.cancelled) {
        // la risposta è già partita: «Modifica» riporta al modulo compilato, il prossimo invio aggiorna la stessa riga
        hasReply = true;
        touched = true;
        failed = false;
        state('initial');
        say(submit, 'form.update');
        endQuick();
        form.elements.name.focus({ preventScroll: true });
        return;
      }
      endQuick();
    }
    completed = true;
    failed = false;
    // F17: la sezione si stringe sulla busta (niente vuoto sopra e sotto). Il modulo riparte da dove era sullo schermo
    // e scende nella busta (CSS, solo transform e opacity); con riduci-movimento compare subito la busta chiusa.
    // F35: nella finestra flottante è la scheda intera a rimpicciolirsi nella busta (rsvp-float.js e modulo-float.css).
    if (floating()) {
      // card in pagina o finestra: l'intera card si rimpicciolisce nella busta (CSS); in pagina la sezione si stringe sulla busta e la si porta a centro schermo
      envelope.dataset.sealed = '';
      stage.classList.add('is-sealed');
      if (document.documentElement.dataset.modulo === 'card') { stage.focus({ preventScroll: true }); stage.querySelector('.rsvp-scene').scrollIntoView({ block: 'center' }); }
      document.dispatchEvent(new Event('rsvp:seal'));
    } else {
      const formTop = form.getBoundingClientRect().top;
      slot.classList.add('is-sealed');
      form.nextElementSibling.scrollIntoView({ block: 'center' });
      form.style.setProperty('--fold-from', `${formTop - form.getBoundingClientRect().top}px`);
      form.getBoundingClientRect();
      envelope.dataset.sealed = '';
    }
    state('success', isMock ? 'status.mock' : (updated ? 'status.updated' : 'status.new'));
    say(thanks, updated ? 'done.updated' : 'done.arrived');
    hasReply = true;
    reopen.hidden = !canUpdate;
    say(submit, isMock ? 'form.mock.done' : 'form.received');
  } catch {
    if (quick) { touched = true; endQuick(); }   // errore: la scheda torna con la scelta e «Riprovate l’invio»
    failed = true;
    state('error', 'error.send');
    say(submit, 'form.retry');
  } finally {
    clearTimeout(timeout);
    sending = false;
    lock(completed);
    syncQuick();
  }
});
window.addEventListener('pagehide', () => { clearInterval(countdownTimer); requestController?.abort(); });



// Strumento di prova per confrontare varianti (caratteri, ...): si carica solo con ?prova nell'indirizzo.
// Editor di posizionamento (F22): solo con il server di sviluppo e ?edit; nel build non esiste.
if (import.meta.env.DEV && new URLSearchParams(location.search).has('edit')) import('/tools/editor/editor.js').then(m => m.mountEditor());
if (new URLSearchParams(location.search).has('prova')) import('./variants.js').then(m => m.mountVariants());

// F23: il cerchio attorno al 15 e il cuore con la freccia si disegnano quando il calendario entra in vista (reversibile, statici con riduci-movimento).
const dateSection = document.querySelector('.date-section');
if (dateSection && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  dateSection.classList.add('is-armed');
  const ring = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) dateSection.classList.add('is-drawn');
    else if (entry.boundingClientRect.top > 0) dateSection.classList.remove('is-drawn');
  }), { threshold: 0.5 });
  ring.observe(dateSection.querySelector('.date-calendar'));
  addEventListener('pagehide', event => { if (!event.persisted) ring.disconnect(); });
}

// F07: ogni tappa della giornata si disegna quando la sua riga entra in vista e si cancella se si torna sopra (reversibile).
const timeline = document.querySelector('.timeline');
if (timeline && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  timeline.classList.add('is-armed');
  const draw = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('is-drawn');
    else if (entry.boundingClientRect.top > 0) entry.target.classList.remove('is-drawn');
  }), { threshold: 0.6 });
  timeline.querySelectorAll('li').forEach(li => draw.observe(li));
  addEventListener('pagehide', event => { if (!event.persisted) draw.disconnect(); });
}

applyUi();
const heroDecor = document.querySelector('.hero-decor');
const sceneCleanup = [];
if (heroDecor) sceneCleanup.push(mountScene(heroDecor, HERO_SCENE));
const heroEntrance = mountHeroIntro(document.querySelector('.hero'));
sceneCleanup.push(heroEntrance.dispose);
if (document.documentElement.dataset.introState == null && scrollY === 0 && performance.getEntriesByType('navigation')[0]?.type !== 'reload') heroEntrance.play();

// Il viaggio dei fiori (decori dei capitoli, filo, icone) si carica a pagina pronta, senza bloccare la prima schermata.
let disposed = false;
const startJourney = () => import('./journey.js').then(m => { if (!disposed) sceneCleanup.push(m.mountJourney()); });
if ('requestIdleCallback' in window) requestIdleCallback(startJourney, { timeout: 1500 }); else setTimeout(startJourney, 400);

// F31: rami d'ulivo e petali della chiusura (footer): il modulo e i suoi file arrivano solo quando il footer è vicino (come le scene lazy), mai all'apertura.
// La voce «Chiusura» del pannello ?prova rimanda qui con l'evento closing:arm quando si torna a «ulivo».
const closingFooter = document.querySelector('footer.closing');
let closingArmed = false;
function armClosing() {
  if (closingArmed || !closingFooter || !('IntersectionObserver' in window)) return;
  closingArmed = true;
  const near = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    near.disconnect();
    if (document.documentElement.dataset.chiusura === 'attuale') { closingArmed = false; return; }
    import('./closing.js').then(m => { if (!disposed) sceneCleanup.push(m.mountClosing(closingFooter)); });
  }, { rootMargin: getComputedStyle(document.documentElement).getPropertyValue('--flora-nearby').trim() });
  near.observe(closingFooter);
}
if (document.documentElement.dataset.chiusura !== 'attuale') armClosing();
document.addEventListener('closing:arm', armClosing);

function disposeScenes() { disposed = true; sceneCleanup.splice(0).forEach(dispose => dispose()); }
addEventListener('pagehide', event => { if (!event.persisted) disposeScenes(); });
if (import.meta.hot) import.meta.hot.dispose(disposeScenes);
