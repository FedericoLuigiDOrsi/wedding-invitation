// Link aperto (/aperto): chi non ha un codice personale risponde scrivendo ogni partecipante in una riga (nome, cognome, bambino, allergie).
// Questo file non tocca il DOM al caricamento: le funzioni pure si possono importare anche da `node --test`. Testi in src/copy.js (chiavi `aperto.*`).
import { say, applyCopy } from './copy.js';

export const MAX_PEOPLE = 8;
const GUESTS = { arturo: 'aperto.guests.arturo', kira: 'aperto.guests.kira', entrambi: 'aperto.guests.entrambi' };
const PHONE = /^[\d\s+]{6,20}$/; // stessa regola di functions/api/rsvp.js

// Vero per /aperto e /aperto/.
export const isAperto = pathname => /^\/aperto\/?$/.test(pathname || '');

// Che cosa mostra il modulo. In produzione con l'endpoint vero, senza codice e fuori da /aperto, rimanda al link ricevuto.
export const rsvpMode = ({ isProd, isMock, validInvite, aperto }) => (aperto ? 'aperto' : validInvite ? 'personale' : isProd && !isMock ? 'nocode' : 'generico');

// Legge ciò che l'ospite ha scritto, nella forma che il server si aspetta.
export function readAperto(form) {
  const rows = [...form.querySelectorAll('#rsvp-aperto .aperto-person')];
  return {
    guestsOf: form.querySelector('#rsvp-aperto [name="guestsOf"]:checked')?.value || '',
    phone: form.querySelector('#aperto-phone')?.value.trim() || '',
    people: rows.map(row => ({
      first: row.querySelector('.aperto-first').value.trim(),
      last: row.querySelector('.aperto-last').value.trim(),
      child: row.querySelector('.aperto-child').checked,
      allergies: row.querySelector('.aperto-allergies').value.trim(),
    })),
  };
}

// Errori per campo (chiavi di copy come valori). Con «no» non si chiede niente di tutto questo.
export function errorsAperto(data, attendance) {
  if (attendance !== 'yes') return {};
  const errors = {};
  const people = data.people || [];
  if (people.length < 1 || people.length > MAX_PEOPLE) errors.people = 'error.people';
  people.forEach((person, i) => { if (!person.first || !person.last) errors[`people.${i}`] = 'error.name'; }); // chiavi già nel modulo: «Inserite nome e cognome.»
  if (!Object.hasOwn(GUESTS, data.guestsOf)) errors.guestsOf = 'aperto.error.guests';
  if (!PHONE.test(data.phone || '')) errors.phone = 'aperto.error.phone';
  return errors;
}

// Mostra gli errori accanto ai campi e restituisce il primo campo sbagliato (per il fuoco).
export function showErrorsAperto(form, errors) {
  let first = null;
  const mark = (fields, error, key) => {
    fields.forEach(field => field.setAttribute('aria-invalid', String(Boolean(key))));
    say(error, key || '');
    error.hidden = !key;
    if (key) first ??= fields[0];
  };
  form.querySelectorAll('#rsvp-aperto .aperto-person').forEach((row, i) => {
    const [a, b] = [...row.querySelectorAll('.aperto-first, .aperto-last')];
    const bad = Boolean(errors[`people.${i}`]);
    const before = first;
    mark([a, b], row.querySelector('.field-error'), bad && errors[`people.${i}`]);
    first = before; // il fuoco lo decide la riga: il campo vuoto, non per forza il primo
    if (bad) { a.setAttribute('aria-invalid', String(!a.value.trim())); b.setAttribute('aria-invalid', String(!b.value.trim())); first ??= !a.value.trim() ? a : b; }
  });
  mark([...form.querySelectorAll('#rsvp-aperto [name="guestsOf"]')], form.querySelector('#aperto-guests-error'), errors.guestsOf);
  mark([form.querySelector('#aperto-phone')], form.querySelector('#aperto-phone-error'), errors.phone);
  return first;
}

// Le righe si scrivono come markup; i testi arrivano da applyCopy (chiavi `aperto.*`), che li riscrive anche al cambio di lingua.
let rowId = 0;
const c = key => `data-copy="${key}"`;
const person = n => `<p class="aperto-title" id="aperto-title-${n}" ${c('aperto.person')}></p>`;
const input = (n, part, key, max, extra = '') => `<div class="field"><label for="aperto-${part}-${n}" ${c(key)}></label><input id="aperto-${part}-${n}" class="aperto-${part}" maxlength="${max}" ${extra}></div>`;
const radio = (name, value, key, checked) => `<label class="choice"><input type="radio" name="${name}" value="${value}" class="aperto-${value}" ${checked}><span ${c(key)}></span></label>`;
function buildRow() {
  const n = ++rowId;
  const row = document.createElement('fieldset');
  row.className = 'aperto-person';
  row.dataset.id = String(n);
  row.setAttribute('aria-labelledby', `aperto-title-${n}`);
  row.innerHTML = `<div class="aperto-head">${person(n)}<button type="button" class="rsvp-quiet aperto-remove" aria-describedby="aperto-title-${n}" ${c('aperto.remove')}></button></div>`
    + input(n, 'first', 'aperto.first', 60, `autocomplete="off" enterkeyhint="next" aria-describedby="aperto-error-${n}"`) + input(n, 'last', 'aperto.last', 60, `autocomplete="off" enterkeyhint="next" aria-describedby="aperto-error-${n}"`)
    + `<p class="field-error" id="aperto-error-${n}" hidden></p>`
    + `<div class="attendance aperto-kind">${radio(`aperto-kind-${n}`, 'adult', 'aperto.adult', 'checked')}${radio(`aperto-kind-${n}`, 'child', 'aperto.child', '')}</div>`
    + input(n, 'allergies', 'aperto.allergies', 300, 'enterkeyhint="done"');
  applyCopy(row);
  return row;
}

// «Siete ospiti di»: si costruisce qui e non in index.html, così la pagina di tutti i giorni non ha altre scelte con la stessa grafica.
function buildGuests() {
  const set = document.createElement('fieldset');
  set.className = 'attendance aperto-guests';
  set.setAttribute('aria-describedby', 'aperto-guests-error');
  set.innerHTML = `<legend ${c('aperto.guests')}></legend>${Object.entries(GUESTS).map(([value, key]) => radio('guestsOf', value, key, '')).join('')}<p class="field-error" id="aperto-guests-error" hidden></p>`;
  applyCopy(set);
  return set;
}

// Prepara la pagina: una riga di partenza, «Aggiungi persona» e «Togli», e ciò che si vede secondo la scelta sì/no.
export function initAperto(form) {
  const block = form.querySelector('#rsvp-aperto');
  const list = form.querySelector('#aperto-people');
  const addButton = form.querySelector('#aperto-add');
  form.dataset.aperto = '';
  form.querySelector('#aperto-guests').replaceChildren(buildGuests());
  const syncRows = () => {
    const rows = [...list.children];
    rows.forEach((row, i) => {
      say(row.querySelector('.aperto-title'), 'aperto.person', { n: i + 1 });
      const remove = row.querySelector('.aperto-remove');
      remove.disabled = rows.length <= 1;
    });
    addButton.disabled = rows.length >= MAX_PEOPLE;
  };
  const addRow = () => { list.append(buildRow()); syncRows(); };
  addButton.addEventListener('click', () => { addRow(); list.lastElementChild.querySelector('.aperto-first').focus(); });
  list.addEventListener('click', event => {
    const button = event.target.closest('.aperto-remove');
    if (!button || list.children.length <= 1) return;
    const row = button.closest('.aperto-person');
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    syncRows();
    next.querySelector('.aperto-first').focus();
  });
  // Con «sì» si scrivono i partecipanti (il nome unico non serve: il nome della risposta è quello della prima riga); con «no» restano nome e messaggio.
  const nameField = form.elements.name.closest('.field');
  const sync = () => {
    const yes = form.elements.attendance.value === 'yes';
    block.hidden = !yes;
    nameField.hidden = yes;
    form.elements.name.required = !yes;
  };
  form.addEventListener('change', event => { if (event.target.name === 'attendance') sync(); });
  // Numero di persone e bambini si ricavano dalle righe; allergie e messaggio: le allergie stanno nelle righe, il messaggio è sempre aperto.
  form.querySelector('.counters').hidden = true;
  form.elements.allergies.closest('.field').hidden = true;
  form.querySelector('#rsvp-extras-toggle').hidden = true;
  form.querySelector('#rsvp-extras').hidden = false;
  addRow();
  sync();
  form.addEventListener('aperto:sync', syncRows);
}
