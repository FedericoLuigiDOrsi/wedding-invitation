import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../../functions/api/rsvp.js';
import { onRequestGet as nucleoGet } from '../../functions/api/nucleo.js';
import { TABLES } from '../../functions/_lib/airtable.js';

// F51 scheda 4, D1: se la risposta già salvata non si è potuta leggere, un invio non deve cancellare allergie e messaggio.
// Airtable finto in memoria: nessuna rete.
const env = { AIRTABLE_TOKEN: 'tok' };
const ok = body => new Response(JSON.stringify(body), { status: 200 });
async function withAirtable({ replied = true, readFails = false }, run) {
  const writes = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    if (init.method && init.method !== 'GET') {
      if (url.includes(TABLES.RSVP)) writes.push({ method: init.method, fields: JSON.parse(init.body).fields });
      return ok({});
    }
    if (url.includes(TABLES.NUCLEI)) return ok({ records: [{ id: 'recN', fields: { 'Cognome Riferimento': 'Rinaldi', 'N Componenti': 3, Invitati: ['recI'] } }] });
    if (url.includes(TABLES.INVITATI)) return readFails ? new Response('{}', { status: 429 }) : ok({ records: [{ id: 'recI', fields: { 'RSVP Link': replied ? ['recOld'] : [] } }] });
    if (url.includes(TABLES.RSVP)) return ok({ records: replied ? [{ id: 'recOld', fields: { Nome: 'Maria', Partecipa: true, 'N° Persone': 3, Allergie: 'glutine', Messaggio: 'ciao', 'Data risposta': '2026-10-29T10:00:00.000Z' } }] : [] });
    throw new Error(`richiesta inattesa ${url}`);
  };
  try { return { result: await run(), writes }; } finally { globalThis.fetch = real; }
}
const getNucleo = async () => (await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268'), env })).json();
const send = extra => async () => (await onRequestPost({ request: new Request('https://x.test/api/rsvp', { method: 'POST', body: JSON.stringify({ token: 'HDT268', name: 'Rinaldi', attendance: 'yes', people: 3, children: 0, allergies: '', notes: '', website: '', ...extra }) }), env })).json();

test('INV-RSVP-005 D1 · lettura della risposta fallita: /api/nucleo lo dice invece di rispondere «nessuna risposta»', async () => {
  const { result } = await withAirtable({ readFails: true }, getNucleo);
  assert.deepEqual(result, { ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null, rispostaIgnota: true });
});

test('INV-RSVP-005 D1 · invio alla cieca con campi vuoti: allergie e messaggio salvati restano', async () => {
  const { writes } = await withAirtable({}, send({ cieco: true }));
  assert.equal(writes[0].method, 'PATCH');
  assert.equal('Allergie' in writes[0].fields, false);
  assert.equal('Messaggio' in writes[0].fields, false);
  assert.equal(writes[0].fields['N° Persone'], 3);
});

test('INV-RSVP-005 D1 · invio alla cieca con campi scritti: sostituiscono quelli salvati', async () => {
  const { writes } = await withAirtable({}, send({ cieco: true, allergies: 'noci', notes: 'a presto' }));
  assert.equal(writes[0].fields.Allergie, 'noci');
  assert.equal(writes[0].fields.Messaggio, 'a presto');
});

test('INV-RSVP-005 D1 · chi ha visto la risposta e svuota i campi li cancella davvero', async () => {
  const { writes } = await withAirtable({}, send({}));
  assert.equal(writes[0].method, 'PATCH');
  assert.equal(writes[0].fields.Allergie, '');
  assert.equal(writes[0].fields.Messaggio, '');
});

test('INV-RSVP-005 D1 · invio alla cieca senza risposta precedente: riga nuova completa', async () => {
  const { writes, result } = await withAirtable({ replied: false }, send({ cieco: true }));
  assert.equal(writes[0].method, 'POST');
  assert.equal(writes[0].fields.Allergie, '');
  assert.equal(result.aggiornata, false);
});
