// F35, F53: tutti i testi visibili dell'invito in un solo punto, in tre lingue (IT qui, EN ed ES in src/lingue/en.json ed es.json).
// Per cambiare una parola si cambia qui. Nel markup ogni testo ha `data-copy="chiave"` con l'italiano come ripiego (pagina senza JavaScript, anteprime);
// gli attributi hanno `data-copy-aria-label`, `data-copy-alt`, `data-copy-title`, `data-copy-abbr`. tests/unit/copy.test.mjs controlla che markup e COPY non divergano
// e che le tre lingue abbiano le stesse chiavi. I testi segnati «NUOVO» non c'erano prima della F35 e aspettano l'ok di Federico.
export const COPY = Object.freeze({
  // Pagina, prima schermata e menu (F53)
  'meta.title': 'Arturo e Kira · 22 maggio 2027',
  'skip': 'Vai ai dettagli',
  'lang.label': 'Lingua',
  'menu.open': 'Apri il menu',
  'menu.close': 'Chiudi il menu',
  'menu.label': 'Menu rapido',
  'menu.when': 'Quando',
  'menu.when.detail': '22 maggio 2027',
  'menu.where': 'Dove',
  'menu.where.detail': 'Chiesa e ricevimento',
  'menu.day': 'La giornata',
  'menu.day.detail': 'dalle 11:00',
  'menu.save': 'Salva la data',
  'menu.save.detail': 'nel calendario',
  'menu.rsvp': 'Conferma presenza',
  'menu.rsvp.detail': 'entro il 15 marzo',
  'close': 'Chiudi',
  'intro.skip': 'Salta ai dettagli',
  'intro.open': 'Apri la busta',
  'intro.hint': 'Tocca il sigillo',
  'hero.seal': 'Sigillo A K',
  'hero.eyebrow': 'Ci sposiamo',
  'hero.message': 'Sarà bello avervi con noi.',
  'hero.date': '22 maggio 2027',
  'hero.scroll': 'Scorri giù',
  // Conto alla rovescia e data
  'countdown.title': 'Il per sempre inizia tra…',
  'countdown.fallback': 'Ci vediamo il 22 maggio 2027 alle ore 11:00.',
  'countdown.label': 'Tempo al matrimonio',
  'countdown.days': 'Giorni',
  'countdown.hours': 'Ore',
  'countdown.minutes': 'Minuti',
  'countdown.seconds': 'Secondi',
  'countdown.final': 'Il nostro per sempre è iniziato!',
  'date.month': 'Maggio 2027',
  'date.mon': 'LUN', 'date.mon.full': 'lunedì',
  'date.tue': 'MAR', 'date.tue.full': 'martedì',
  'date.wed': 'MER', 'date.wed.full': 'mercoledì',
  'date.thu': 'GIO', 'date.thu.full': 'giovedì',
  'date.fri': 'VEN', 'date.fri.full': 'venerdì',
  'date.sat': 'SAB', 'date.sat.full': 'sabato',
  'date.sun': 'DOM', 'date.sun.full': 'domenica',
  'date.weekday': 'Sabato',
  'date.day': '22 maggio 2027',
  'date.time': 'Alle ore 11:00',
  // Luoghi (i nomi propri restano in italiano in tutte le lingue)
  'places.map': 'Luoghi: dalla chiesa al ricevimento',
  'places.pill.church': 'Santa Lucia al Colle. La cerimonia: indirizzo e mappe',
  'places.pill.villa': 'Le Ginestre. Il ricevimento: indirizzo e mappe',
  'places.ceremony': 'La cerimonia',
  'places.reception': 'Il ricevimento',
  'places.open': 'Apri in Mappe',
  'places.title': 'Dove ci incontriamo',
  'places.how': 'Come arrivare',
  'places.row.church': 'Chiesa · 11:00',
  'places.row.villa': 'Le Ginestre · 13:30',
  // Programma
  'program.title': 'La nostra giornata',
  'program.lunch': 'Il pranzo',
  'program.cake': 'Il taglio della torta',
  // Modulo: blocco breve in pagina
  'page.title': 'Ci sarete?',
  'page.open': 'Conferma presenza', // NUOVO come etichetta del pulsante in pagina (è il testo del pulsante flottante)
  'deadline': 'entro il 15 marzo 2027',
  'rsvp.abbr': 'Répondez s’il vous plaît: vi chiediamo una risposta',
  'rsvp.noscript': 'Per usare il modulo attivate JavaScript nel browser.',
  'rsvp.demo': 'Modulo dimostrativo: le risposte non vengono inviate agli sposi.',
  // Finestra
  'dialog.title': 'Ci sarete?',
  'dialog.intro': 'Fateci sapere se ci sarete e in quanti, e segnalateci allergie o altre esigenze.',
  'dialog.close': 'Chiudi', // NUOVO
  'form.name': 'Nome e cognome',
  'form.attend': 'Parteciperete?',
  'form.yes': 'Sì, ci saremo',
  'form.no': 'Non potremo esserci',
  'form.people.pre': 'Numero totale di',
  'form.people': 'Persone',
  'form.people.post': '(inclusi i bambini)',
  'form.children': 'Di cui bambini',
  'form.people.less': 'Una persona in meno',
  'form.people.more': 'Una persona in più',
  'form.children.less': 'Un bambino in meno',
  'form.children.more': 'Un bambino in più',
  'form.extras': 'Aggiungi allergie o un messaggio', // NUOVO
  'form.allergies': 'Allergie o intolleranze',
  'form.notes': 'Un messaggio per gli sposi',
  'form.optional': '(facoltativo)',
  'form.submit': 'Invia',
  'form.update': 'Aggiorna',
  'form.sending': 'Invio in corso…',
  'form.retrying': 'Nuovo tentativo in corso…',
  'form.retry': 'Riprovate l’invio',
  'form.received': 'Risposta ricevuta',
  'form.mock.done': 'Prova completata',
  // Link aperto /aperto: una riga per ogni partecipante
  'aperto.person': 'Persona {n}', // NUOVO
  'aperto.first': 'Nome', // NUOVO
  'aperto.last': 'Cognome', // NUOVO
  'aperto.adult': 'Adulto', // NUOVO
  'aperto.child': 'Bambino', // NUOVO
  'aperto.allergies': 'Allergie o intolleranze (facoltativo)', // NUOVO
  'aperto.add': 'Aggiungi persona', // NUOVO
  'aperto.remove': 'Togli', // NUOVO
  'aperto.guests': 'Siete ospiti di', // NUOVO
  'aperto.guests.arturo': 'Arturo', // NUOVO
  'aperto.guests.kira': 'Kira', // NUOVO
  'aperto.guests.entrambi': 'Entrambi', // NUOVO
  'aperto.phone': 'Telefono', // NUOVO
  'aperto.error.guests': 'Indicate di chi siete ospiti.', // NUOVO
  'aperto.error.phone': 'Inserite un telefono: cifre, spazi e +, da 6 a 20 caratteri.', // NUOVO
  'nocode.text': 'Per rispondere usate il link che vi abbiamo mandato, oppure scriveteci.', // NUOVO
  // Errori e stato dell'invio
  'error.name': 'Inserite nome e cognome.',
  'error.attendance': 'Indicate se parteciperete.',
  'error.people': 'Inserite un numero di persone tra 1 e 120.',
  'error.children': 'Il numero di bambini non può superare il totale delle persone. Se non ci sono bambini, indicate 0.',
  'error.check': 'Controllate i campi indicati prima di inviare.',
  'error.send': 'Non abbiamo ricevuto la conferma dell’invio. Controllate la connessione e riprovate: i dati sono ancora qui.',
  'status.new': 'Grazie, la vostra risposta è arrivata.',
  'status.updated': 'Grazie, abbiamo aggiornato la vostra risposta.',
  'status.mock': 'Prova completata. Nessuna risposta è stata inviata agli sposi.',
  // Link personale (?i=CODICE)
  'invite.for': 'Invito per {cognome}: {persone}. Potete correggere i dati qui sotto.',
  'invite.reply': 'Qui sotto c’è la vostra risposta del {data}: cambiate ciò che serve e inviate di nuovo.',
  'count.people.one': 'una persona',
  'count.people.many': '{n} persone',
  'count.children.one': '1 bambino',
  'count.children.many': '{n} bambini',
  // Chiusura con dati inseriti
  'discard.title': 'Chiudere senza inviare?', // NUOVO
  'discard.text': 'Quello che avete scritto andrà perso.', // NUOVO
  'discard.keep': 'Continua a compilare', // NUOVO
  'discard.leave': 'Chiudi senza inviare', // NUOVO
  // Esito
  'done.thanks': 'Grazie,',
  'done.arrived': 'la vostra risposta è arrivata',
  'done.updated': 'abbiamo aggiornato la vostra risposta',
  'done.edit': 'Modificare ancora la risposta',
  'done.close': 'Chiudi', // NUOVO
  // Invio a un tocco (F37): conferma in scheda mentre parte la risposta. NUOVO, da approvare.
  // F51 scheda 4 E1: proposta da approvare con Kira.
  'quick.hint': 'Toccando la risposta la inviate subito. Per cambiare numero o aggiungere allergie, fatelo prima.',
  'quick.done': 'Fatto!',
  'quick.one': 'Abbiamo segnato una persona.',
  'quick.many': 'Abbiamo segnato {n} persone.',
  'quick.no': 'Abbiamo segnato che non potrete esserci.',
  'quick.edit': 'Modifica',
  // Scheda «Avete già risposto» (F18)
  'existing.title': 'Avete già risposto',
  'existing.yes': 'Ci saremo: {persone}.',
  'existing.yes.children': 'Ci saremo: {persone}, di cui {bambini}.',
  'existing.no': 'Non potremo esserci.',
  'existing.allergies': 'Allergie: {testo}',
  'existing.message': 'Messaggio: {testo}',
  'existing.date': 'Risposta del {data}',
  'existing.ask': 'Volete cambiare qualcosa?',
  'existing.edit': 'Modifica la risposta',
  'existing.keep': 'Va bene così',
  'existing.kept': 'Grazie, la vostra risposta è al sicuro. A presto!',
  // Calendario e file .ics
  'calendar.title': 'Save the Date!',
  'calendar.when': 'Sabato 22 maggio 2027 · alle ore 11:00',
  'calendar.add': 'Aggiungi al calendario',
  'calendar.add.detail': 'Per il calendario del telefono',
  'calendar.newtab': 'Si apre in una nuova scheda',
  'calendar.album': 'Le foto della giornata',
  'ics.title': 'Matrimonio Arturo e Kira',
  'ics.description': 'Cerimonia alle 11:00. Ricevimento alle 13:30 presso Villa Le Ginestre, Via dei Glicini 12, Valleverde.',
  // Chiusura
  'closing.wait': 'Vi aspettiamo,',
});

// F53: lingue offerte. Il nome di ogni lingua resta nella sua lingua, qualunque sia quella della pagina.
export const LANGS = Object.freeze({ it: 'Italiano', en: 'English', es: 'Español' });
// EN ed ES sono file di dati in src/lingue/ (BOZZE da rileggere, specs/TRADUZIONI-F53.md): si scaricano solo quando servono,
// così chi apre in italiano non paga il loro peso (budget INV-PERF-001).
export const COPIES = { it: COPY };
const FILES = { en: new URL('./lingue/en.json', import.meta.url).href, es: new URL('./lingue/es.json', import.meta.url).href };
const loading = {};
const load = code => (loading[code] ??= fetch(FILES[code]).then(response => response.json()).then(copy => { COPIES[code] = copy; }).catch(() => { delete loading[code]; }));
const LOCALES = { it: 'it-IT', en: 'en-GB', es: 'es-ES' };
const STORE = 'invito-lingua';
const ATTRS = ['aria-label', 'alt', 'title', 'abbr'];

const known = value => (Object.hasOwn(LANGS, value ?? '') ? value : '');
const stored = () => { try { return known(localStorage.getItem(STORE)); } catch { return ''; } };
// Ordine (scelta di Federico, 07/12): scelta fatta a mano dall'ospite > ?lingua= nell'indirizzo > lingua del telefono > italiano.
// La famiglia in Airtable arriva dopo, con suggestLang. La lingua del telefono conta solo se è inglese o spagnolo.
export function pickLang(nav = globalThis.navigator) {
  let param = '';
  try { param = known(new URLSearchParams(location.search).get('lingua')); } catch { /* senza indirizzo */ }
  const phone = [...(nav?.languages?.length ? nav.languages : [nav?.language || ''])].map(tag => known(String(tag).slice(0, 2).toLowerCase())).find(Boolean);
  return stored() || param || phone || 'it';
}

let current = 'it';
export const lang = () => current;
export const locale = () => LOCALES[current];
// Il testo di una chiave nella lingua attuale, con {segnaposto} riempiti da vars. Se manca in EN o ES vale l'italiano.
export function t(key, vars = {}) {
  const text = COPIES[current][key] ?? COPY[key] ?? '';
  return text.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}
// Conteggi con singolare e plurale: count('people', 3) → «3 persone».
export const count = (noun, n) => t(n === 1 ? `count.${noun}.one` : `count.${noun}.many`, { n });

// Le variabili possono essere a loro volta testi da tradurre: { count: ['people', 3] } → «3 persone», { date: '2027-01-01T…' } → «1 gennaio».
// Una stringa resta com'è (testo dell'ospite: mai letto come chiave).
export const day = iso => new Date(iso).toLocaleDateString(LOCALES[current], { day: 'numeric', month: 'long', timeZone: 'Europe/Rome' });
const resolve = v => (v?.count ? count(...v.count) : v?.date ? day(v.date) : v);
const fill = (key, vars = {}) => t(key, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, resolve(v)])));

// Scrive una chiave su un nodo e la ricorda: al cambio di lingua applyCopy la riscrive da sola (anche i testi messi da JavaScript).
// key vuota: il nodo torna vuoto e senza chiave.
export function say(node, key, vars) {
  if (!node) return;
  if (!key) { delete node.dataset.copy; delete node.dataset.copyVars; node.textContent = ''; return; }
  node.dataset.copy = key;
  if (vars) node.dataset.copyVars = JSON.stringify(vars); else delete node.dataset.copyVars;
  node.textContent = fill(key, vars);
}
export function sayAttr(node, attr, key) {
  node?.setAttribute(`data-copy-${attr}`, key);
  node?.setAttribute(attr, t(key));
}

// Riempie ogni `[data-copy]` e ogni `[data-copy-<attributo>]`. Un elemento senza chiave nota resta com'è (ripiego del markup).
export function applyCopy(root = document) {
  root.querySelectorAll('[data-copy]').forEach(node => {
    if (!(node.dataset.copy in COPY)) return;
    let vars;
    try { vars = JSON.parse(node.dataset.copyVars || '{}'); } catch { vars = {}; }
    const text = fill(node.dataset.copy, vars);
    if (node.textContent !== text) node.textContent = text;
  });
  ATTRS.forEach(attr => root.querySelectorAll(`[data-copy-${attr}]`).forEach(node => {
    const key = node.getAttribute(`data-copy-${attr}`);
    if (key in COPY) node.setAttribute(attr, t(key));
  }));
}

// Cambia lingua: testi, <html lang>, titolo della scheda; `remember` solo per la scelta fatta a mano (tocco sul selettore).
// Avvisa gli altri moduli con l'evento `lingua` sul document (calendario, modulo).
// Una lingua non ancora scaricata arriva dopo il suo file; vince l'ultima chiesta. Se il file non arriva la pagina resta com'è, visibile.
let asked = 0;
export function setLang(next, { remember = false } = {}) {
  if (!known(next)) return;
  if (remember) { try { localStorage.setItem(STORE, next); } catch { /* memoria non disponibile: vale per questa visita */ } }
  const ask = ++asked;
  if (COPIES[next]) return show(next);
  return load(next).then(() => {
    if (ask !== asked) return;
    if (COPIES[next]) show(next); else if (typeof document !== 'undefined') document.documentElement.removeAttribute('data-lang-pending');
  });
}
function show(next) {
  const changed = next !== current;
  current = next;
  if (typeof document === 'undefined') return;
  document.documentElement.lang = next;
  document.documentElement.removeAttribute('data-lang-pending');
  document.title = t('meta.title');
  applyCopy();
  document.querySelectorAll('[data-lang-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.langChoice === next)));
  if (changed) document.dispatchEvent(new CustomEvent('lingua', { detail: next }));
}
// Una lingua proposta da fuori (famiglia in Airtable): vale solo se l'ospite non ne ha scelta una a mano.
export function suggestLang(value) { if (!stored()) setLang(value); }

// Il selettore IT · EN · ES: tre pulsanti con il nome della lingua per gli screen reader. Lo usano la prima schermata e il menu.
export function langButtons() {
  return Object.entries(LANGS).map(([code, name]) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'lang-choice', textContent: code.toUpperCase(), lang: code });
    button.dataset.langChoice = code;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', String(code === current));
    button.addEventListener('click', () => setLang(code, { remember: true }));
    return button;
  });
}
