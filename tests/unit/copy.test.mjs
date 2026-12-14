import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { COPY, COPIES, LANGS, pickLang, setLang, t, count } from '../../src/copy.js';

// F35: i testi stanno in src/copy.js; il markup di index.html ne tiene una copia di ripiego (pagina senza JavaScript).
// Se i due divergono, vince COPY a pagina caricata: questo test impedisce che il ripiego resti indietro.
// F53: stesso controllo per gli attributi (data-copy-aria-label, -alt, -title, -abbr) e per le tre lingue.
const html = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
const nodes = [...html.matchAll(/data-copy="([^"]+)"[^>]*>([^<]*)</g)];
const ATTRS = ['aria-label', 'alt', 'title', 'abbr'];
const attrNodes = ATTRS.flatMap(attr => [...html.matchAll(new RegExp(`<[^>]*data-copy-${attr}="([^"]+)"[^>]*>`, 'g'))]
  .map(([tag, key]) => [attr, key, tag.match(new RegExp(`\\s${attr}="([^"]*)"`))?.[1]]));
const srcDir = new URL('../../src/', import.meta.url);
// EN ed ES si scaricano dal browser solo quando servono; qui si leggono dal disco.
for (const code of ['en', 'es']) COPIES[code] = JSON.parse(await readFile(new URL(`../../src/lingue/${code}.json`, import.meta.url), 'utf8'));
const scripts =(await Promise.all((await readdir(srcDir)).filter(name => name.endsWith('.js') && !name.startsWith('copy')).map(name => readFile(new URL(name, srcDir), 'utf8')))).join('\n');

test('ogni data-copy di index.html ha una chiave in COPY', () => {
  assert.ok(nodes.length > 60);
  for (const [, key] of nodes) assert.ok(key in COPY, `chiave mancante in COPY: ${key}`);
  for (const [attr, key] of attrNodes) assert.ok(key in COPY, `chiave mancante in COPY (${attr}): ${key}`);
});

test('il testo di ripiego del markup coincide con COPY', () => {
  for (const [, key, text] of nodes) assert.equal(text.trim(), COPY[key], `index.html diverge da COPY per «${key}»`);
  for (const [attr, key, value] of attrNodes) assert.equal(value, COPY[key], `index.html diverge da COPY per ${attr} «${key}»`);
});

test('ogni chiave di COPY è usata nel markup o nel codice', () => {
  const used = new Set([...nodes.map(([, key]) => key), ...attrNodes.map(([, key]) => key)]);
  for (const key of Object.keys(COPY)) {
    // le voci del menu prendono il dettaglio come `${chiave}.detail`, i conteggi passano da count('people'|'children', n)
    const derived = (key.endsWith('.detail') && scripts.includes(`'${key.slice(0, -7)}'`)) || (key.startsWith('count.') && scripts.includes(`'${key.split('.')[1]}'`));
    // meta.title: lo scrive setLang in copy.js (titolo della scheda)
    assert.ok(used.has(key) || scripts.includes(`'${key}'`) || derived || key === 'meta.title', `chiave non usata: ${key}`);
  }
});

test('testi attuali del modulo invariati', () => {
  assert.equal(COPY['dialog.title'], 'Ci sarete?');
  assert.equal(COPY['dialog.intro'], 'Fateci sapere se ci sarete e in quanti, e segnalateci allergie o altre esigenze.');
  assert.equal(COPY.deadline, 'entro il 15 marzo 2027');
  assert.equal(COPY['form.yes'], 'Sì, ci saremo');
  assert.equal(COPY['form.no'], 'Non potremo esserci');
  assert.equal(COPY['done.arrived'], 'la vostra risposta è arrivata');
});

// F53: inglese e spagnolo hanno esattamente le chiavi dell'italiano, nessun testo vuoto e gli stessi {segnaposto}.
test('tre lingue con le stesse chiavi e gli stessi segnaposto', () => {
  assert.deepEqual(Object.keys(COPIES), Object.keys(LANGS));
  const holes = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
  for (const [code, copy] of Object.entries(COPIES)) {
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(COPY).sort(), `chiavi diverse in ${code}`);
    for (const [key, text] of Object.entries(copy)) {
      assert.ok(text.trim(), `${code} «${key}» vuoto`);
      assert.deepEqual(holes(text), holes(COPY[key]), `${code} «${key}»: segnaposto diversi dall'italiano`);
    }
  }
});

test('lingua iniziale: telefono inglese o spagnolo, altrimenti italiano', () => {
  assert.equal(pickLang({ languages: ['es-AR', 'en'] }), 'es');
  assert.equal(pickLang({ languages: ['en-US'] }), 'en');
  assert.equal(pickLang({ languages: ['fr-FR', 'en-GB'] }), 'en');
  assert.equal(pickLang({ languages: ['de-DE'] }), 'it');
  assert.equal(pickLang({ language: 'it-IT' }), 'it');
});

test('testi con segnaposto e conteggi nella lingua scelta', () => {
  setLang('es');
  assert.equal(t('quick.many', { n: 4 }), 'Hemos anotado 4 personas.');
  assert.equal(count('children', 1), '1 niño');
  setLang('en');
  assert.equal(count('people', 2), '2 guests');
  setLang('it');
  assert.equal(t('invite.for', { cognome: 'Rinaldi', persone: count('people', 1) }), 'Invito per Rinaldi: una persona. Potete correggere i dati qui sotto.');
});
