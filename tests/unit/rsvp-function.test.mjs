import test from 'node:test';
import assert from 'node:assert/strict';
import { toRecord, toRecordAperto, onRequestPost } from '../../functions/api/rsvp.js';
import { onRequestGet as nucleoGet } from '../../functions/api/nucleo.js';
import { onRequestGet as albumGet } from '../../functions/api/album.js';

const base = { name: 'Maria Rosa De Luca', attendance: 'yes', people: 3, children: 1, allergies: ' glutine ', notes: '' };
const req = body => new Request('https://x.test/api/rsvp', { method: 'POST', body: JSON.stringify(body) });
const env = { AIRTABLE_TOKEN: 'tok' };
const ok = body => new Response(JSON.stringify(body), { status: 200 });
// Finto Airtable: registra le chiamate e risponde in base alla tabella.
function fakeAirtable(handlers) {
  const calls = []; const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => { calls.push({ url, init }); const key = Object.keys(handlers).find(k => url.includes(k)); return handlers[key](url, init); };
  return { calls, restore: () => { globalThis.fetch = real; } };
}
const nucleoRecord = { records: [{ id: 'recN', fields: { 'Cognome Riferimento': 'Rinaldi', 'N Componenti': 3, Invitati: ['recA', 'recB'] } }] };

test('mappa i campi del form sui campi Airtable', () => {
  assert.deepEqual(toRecord(base, new Date('2027-01-01T10:00:00Z')), { Nome: 'Maria', Cognome: 'Rosa De Luca', Partecipa: true, 'N° Persone': 3, Bambini: 1, Allergie: 'glutine', Messaggio: '', 'Data risposta': '2027-01-01T10:00:00.000Z' });
});
test('chi non partecipa ha zero persone e zero bambini', () => {
  const r = toRecord({ ...base, attendance: 'no' });
  assert.equal(r.Partecipa, false); assert.equal(r['N° Persone'], 0); assert.equal(r.Bambini, 0);
});
test('rifiuta dati incoerenti', () => {
  assert.equal(toRecord({ ...base, children: 4 }), null);
  assert.equal(toRecord({ ...base, name: 'A' }), null);
  assert.equal(toRecord({ ...base, attendance: 'forse' }), null);
});
test('honeypot: risponde ok senza chiamare Airtable', async () => {
  const air = fakeAirtable({});
  const res = await onRequestPost({ request: req({ ...base, website: 'spam' }), env });
  air.restore();
  assert.equal((await res.json()).ok, true); assert.equal(air.calls.length, 0);
});
test('senza codice scrive solo la riga RSVP', async () => {
  const air = fakeAirtable({ tblDEMOrsvp000001: () => ok({}) });
  const res = await onRequestPost({ request: req(base), env }); air.restore();
  assert.equal((await res.json()).ok, true); assert.equal(air.calls.length, 1);
  assert.equal(air.calls[0].init.headers.Authorization, 'Bearer tok');
  assert.equal(JSON.parse(air.calls[0].init.body).fields.Invitati, undefined);
});
test('con codice valido collega gli invitati e ne aggiorna lo stato', async () => {
  const air = fakeAirtable({ tblDEMOnuclei0001: () => ok(nucleoRecord), tblDEMOrsvp000001: () => ok({}), tblDEMOinvitati01: () => ok({}) });
  const res = await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.equal((await res.json()).ok, true);
  const rsvp = air.calls.find(c => c.url.includes('tblDEMOrsvp000001'));
  assert.deepEqual(JSON.parse(rsvp.init.body).fields.Invitati, ['recA', 'recB']);
  const patch = air.calls.find(c => c.init.method === 'PATCH');
  assert.deepEqual(JSON.parse(patch.init.body).records, [{ id: 'recA', fields: { 'RSVP Status': 'confermato' } }, { id: 'recB', fields: { 'RSVP Status': 'confermato' } }]);
});
test('codice sconosciuto: la risposta si salva lo stesso, senza collegamento', async () => {
  const air = fakeAirtable({ tblDEMOnuclei0001: () => ok({ records: [] }), tblDEMOrsvp000001: () => ok({}) });
  const res = await onRequestPost({ request: req({ ...base, token: 'ZZZZZZ' }), env }); air.restore();
  assert.equal((await res.json()).ok, true); assert.equal(air.calls.some(c => c.init.method === 'PATCH'), false);
});
test('codice con formato non valido non arriva nemmeno ad Airtable', async () => {
  const air = fakeAirtable({ tblDEMOrsvp000001: () => ok({}) });
  await onRequestPost({ request: req({ ...base, token: '" OR 1=1' }), env }); air.restore();
  assert.equal(air.calls.length, 1);
});
test('errore di Airtable sulla riga RSVP: 502', async () => {
  const air = fakeAirtable({ tblDEMOrsvp000001: () => new Response('{}', { status: 422 }) });
  const res = await onRequestPost({ request: req(base), env }); air.restore();
  assert.equal(res.status, 502);
});
test('/api/nucleo: cognome e componenti, 404 se sconosciuto', async () => {
  let air = fakeAirtable({ tblDEMOnuclei0001: () => ok(nucleoRecord), tblDEMOinvitati01: () => ok({ records: [] }) });
  let res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268'), env }); air.restore();
  // F18: la risposta ora porta anche `risposta` (null se il nucleo non ha ancora risposto): aspettativa aggiornata per scelta approvata.
  assert.deepEqual(await res.json(), { ok: true, cognome: 'Rinaldi', componenti: 3, risposta: null });
  air = fakeAirtable({ tblDEMOnuclei0001: () => ok({ records: [] }) });
  res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268'), env }); air.restore();
  assert.equal(res.status, 404);
});
// F02 rifinitura: la busta chiede solo cognome e persone, con una sola lettura Airtable (niente invitati, niente righe RSVP).
test('/api/nucleo?rapido=1: solo cognome e componenti, una sola lettura', async () => {
  const air = fakeAirtable({ tblDEMOnuclei0001: () => ok(nucleoRecord), tblDEMOinvitati01: () => ok({}), tblDEMOrsvp000001: () => ok({}) });
  const res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268&rapido=1'), env }); air.restore();
  assert.deepEqual(await res.json(), { ok: true, cognome: 'Rinaldi', componenti: 3 });
  assert.equal(air.calls.length, 1);
  assert.ok(air.calls[0].url.includes('tblDEMOnuclei0001'));
});
test('/api/nucleo?rapido=1: codice sconosciuto o non valido = 404, errore di Airtable = nessun nome', async () => {
  let air = fakeAirtable({ tblDEMOnuclei0001: () => ok({ records: [] }) });
  let res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268&rapido=1'), env }); air.restore();
  assert.equal(res.status, 404);
  air = fakeAirtable({ tblDEMOnuclei0001: () => ok(nucleoRecord) });
  res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=abc&rapido=1'), env }); air.restore();
  assert.equal(res.status, 404); assert.equal(air.calls.length, 0);
  air = fakeAirtable({ tblDEMOnuclei0001: () => new Response('{}', { status: 500 }) });
  res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268&rapido=1'), env }); air.restore();
  assert.equal((await res.json()).cognome, undefined);
});
test('/api/album: il link esce solo se sbloccato', async () => {
  const cfg = unlocked => ok({ records: [{ fields: { Key: 'album_unlocked', Value: unlocked } }, { fields: { Key: 'album_url', Value: 'https://photos.google.com/share/x' } }] });
  let air = fakeAirtable({ tblDEMOconfig0001: () => cfg('false') });
  assert.deepEqual(await (await albumGet({ env })).json(), { unlocked: false, url: null }); air.restore();
  air = fakeAirtable({ tblDEMOconfig0001: () => cfg('true') });
  assert.deepEqual(await (await albumGet({ env })).json(), { unlocked: true, url: 'https://photos.google.com/share/x' }); air.restore();
});

// F18: finto Airtable con un nucleo che ha già risposto. `rows` sono le righe RSVP che esistono davvero; `links` quelle puntate da RSVP Link.
const row = (id, data, extra = {}) => ({ id, fields: { Nome: 'Maria', Cognome: 'Rosa', Partecipa: true, 'N° Persone': 2, Bambini: 0, Allergie: 'noci', Messaggio: 'ciao', 'Data risposta': data, ...extra } });
function withReplies({ links, rows }) {
  const rowsById = Object.fromEntries(rows.map(r => [r.id, r]));
  return fakeAirtable({
    tblDEMOnuclei0001: () => ok(nucleoRecord),
    tblDEMOinvitati01: (url, init) => init.method === 'PATCH' ? ok({}) : ok({ records: [{ id: 'recA', fields: { 'RSVP Link': links } }, { id: 'recB', fields: { 'RSVP Link': links } }] }),
    tblDEMOrsvp000001: (url, init) => {
      if (init.method) return ok({});
      const wanted = [...decodeURIComponent(url).matchAll(/RECORD_ID\(\)="(rec\w+)"/g)].map(m => m[1]);
      return ok({ records: wanted.filter(id => rowsById[id]).map(id => rowsById[id]) });
    },
  });
}
const rsvpWrites = air => air.calls.filter(c => c.url.includes('tblDEMOrsvp000001') && c.init.method);

test('nucleo senza risposta: POST di una riga nuova', async () => {
  const air = withReplies({ links: [], rows: [] });
  const res = await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.deepEqual(await res.json(), { ok: true, aggiornata: false });
  assert.deepEqual(rsvpWrites(air).map(c => c.init.method), ['POST']);
});
test('nucleo con risposta: PATCH sulla riga giusta e nessun POST', async () => {
  const air = withReplies({ links: ['recR1'], rows: [row('recR1', '2020-01-01T10:00:00.000Z')] });
  const res = await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.deepEqual(await res.json(), { ok: true, aggiornata: true });
  const writes = rsvpWrites(air);
  assert.deepEqual(writes.map(c => c.init.method), ['PATCH']);
  assert.ok(writes[0].url.endsWith('/tblDEMOrsvp000001/recR1'));
  const body = JSON.parse(writes[0].init.body);
  assert.equal(body.typecast, true); assert.equal(body.fields.Nome, 'Maria'); assert.equal(body.fields.Allergie, 'glutine'); assert.deepEqual(body.fields.Invitati, ['recA', 'recB']);
  assert.ok(Date.parse(body.fields['Data risposta']) > Date.parse('2020-01-02'));
  const status = air.calls.find(c => c.url.includes('tblDEMOinvitati01') && c.init.method === 'PATCH');
  assert.equal(JSON.parse(status.init.body).records[0].fields['RSVP Status'], 'confermato');
});
test('più righe collegate: vince la più recente', async () => {
  const air = withReplies({ links: ['recOld', 'recNew', 'recMid'], rows: [row('recOld', '2027-01-01T10:00:00.000Z'), row('recNew', '2027-03-01T10:00:00.000Z'), row('recMid', '2027-02-01T10:00:00.000Z')] });
  await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.ok(rsvpWrites(air)[0].url.endsWith('/recNew'));
});
test('riga RSVP cancellata (link pendente): ignorata', async () => {
  let air = withReplies({ links: ['recGone', 'recLive'], rows: [row('recLive', '2027-01-01T10:00:00.000Z')] });
  await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.ok(rsvpWrites(air)[0].url.endsWith('/recLive'));
  air = withReplies({ links: ['recGone'], rows: [] });
  const res = await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.equal((await res.json()).aggiornata, false);
  assert.deepEqual(rsvpWrites(air).map(c => c.init.method), ['POST']);
});
test('invio anonimo: sempre POST, senza leggere gli invitati', async () => {
  const air = fakeAirtable({ tblDEMOrsvp000001: () => ok({}) });
  const res = await onRequestPost({ request: req(base), env }); air.restore();
  assert.deepEqual(await res.json(), { ok: true, aggiornata: false });
  assert.deepEqual(air.calls.map(c => c.init.method), ['POST']);
});
test('lettura della risposta esistente fallita: 502, nessun duplicato scritto', async () => {
  const air = fakeAirtable({ tblDEMOnuclei0001: () => ok(nucleoRecord), tblDEMOinvitati01: () => new Response('{}', { status: 500 }), tblDEMOrsvp000001: () => ok({}) });
  const res = await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.equal(res.status, 502); assert.equal(rsvpWrites(air).length, 0);
});
test('/api/nucleo con risposta: riepilogo senza id interni', async () => {
  const air = withReplies({ links: ['recR1'], rows: [row('recR1', '2027-01-01T10:00:00.000Z', { Bambini: 1, 'N° Persone': 3 })] });
  const res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268'), env }); air.restore();
  assert.deepEqual(await res.json(), { ok: true, cognome: 'Rinaldi', componenti: 3, risposta: { nome: 'Maria Rosa', partecipa: true, persone: 3, bambini: 1, allergie: 'noci', messaggio: 'ciao', data: '2027-01-01T10:00:00.000Z' } });
});
test('/api/nucleo con solo link pendente: risposta null', async () => {
  const air = withReplies({ links: ['recGone'], rows: [] });
  const res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268'), env }); air.restore();
  assert.equal((await res.json()).risposta, null);
});
// F53: il campo «Lingua» di Nuclei arriva al sito in minuscolo (it, en, es), anche nella richiesta veloce; un valore estraneo non arriva.
test('/api/nucleo: lingua della famiglia da Airtable', async () => {
  const withLang = lingua => ({ records: [{ ...nucleoRecord.records[0], fields: { ...nucleoRecord.records[0].fields, Lingua: lingua } }] });
  let air = fakeAirtable({ tblDEMOnuclei0001: () => ok(withLang('ES')) });
  let res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268&rapido=1'), env }); air.restore();
  assert.deepEqual(await res.json(), { ok: true, cognome: 'Rinaldi', componenti: 3, lingua: 'es' });
  air = fakeAirtable({ tblDEMOnuclei0001: () => ok(withLang('FR')) });
  res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268&rapido=1'), env }); air.restore();
  assert.equal((await res.json()).lingua, undefined);
});

// Decisione A1 (08/12/2026): le persone proposte vengono da «Persone» (somma degli invitati), non più da «N Componenti».
const nucleoWith = fields => ({ records: [{ id: 'recN', fields: { 'Cognome Riferimento': 'Rinaldi', 'N Componenti': 3, ...fields } }] });
test('/api/nucleo: «Persone» vince su «N Componenti», che resta solo come ripiego', async () => {
  let air = fakeAirtable({ tblDEMOnuclei0001: () => ok(nucleoWith({ Persone: 5, Invitati: ['recA'] })) });
  let res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268&rapido=1'), env }); air.restore();
  assert.equal((await res.json()).componenti, 5);
  air = fakeAirtable({ tblDEMOnuclei0001: () => ok(nucleoWith({ Persone: 0 })) });
  res = await nucleoGet({ request: new Request('https://x.test/api/nucleo?i=HDT268&rapido=1'), env }); air.restore();
  assert.equal((await res.json()).componenti, 3);
});
test('codice valido: la risposta si collega al nucleo anche senza invitati', async () => {
  const air = fakeAirtable({ tblDEMOnuclei0001: () => ok(nucleoWith({})), tblDEMOrsvp000001: () => ok({ records: [] }) });
  const res = await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.deepEqual(await res.json(), { ok: true, aggiornata: false });
  const post = air.calls.find(c => c.init.method === 'POST');
  assert.deepEqual(JSON.parse(post.init.body).fields.Nucleo, ['recN']);
  assert.equal(JSON.parse(post.init.body).fields.Invitati, undefined);
  assert.equal(air.calls.some(c => c.url.includes('tblDEMOinvitati01') && c.init.method === 'PATCH'), false);
});
test('nucleo senza invitati che ha già risposto: PATCH della riga trovata da «Risposte»', async () => {
  const air = fakeAirtable({
    tblDEMOnuclei0001: () => ok(nucleoWith({ Risposte: ['recR9'] })),
    tblDEMOrsvp000001: (url, init) => init.method ? ok({}) : ok({ records: [row('recR9', '2027-01-01T10:00:00.000Z')] }),
  });
  const res = await onRequestPost({ request: req({ ...base, token: 'HDT268' }), env }); air.restore();
  assert.deepEqual(await res.json(), { ok: true, aggiornata: true });
  assert.ok(rsvpWrites(air)[0].url.endsWith('/tblDEMOrsvp000001/recR9'));
});

// Link aperto (/aperto): nessun codice, tutti i partecipanti in un campo solo.
const aperto = { aperto: true, attendance: 'yes', guestsOf: 'kira', phone: '+39 333 1234567', notes: '', people: [{ first: 'Anna', last: 'Russo', child: false, allergies: 'noci' }, { first: 'Leo', last: 'Russo', child: true, allergies: '' }] };
test('aperto: mappa partecipanti, telefono e origine sui campi Airtable', () => {
  assert.deepEqual(toRecordAperto(aperto, new Date('2027-01-01T10:00:00Z')), { Nome: 'Anna', Cognome: 'Russo', Partecipa: true, 'N° Persone': 2, Bambini: 1, Allergie: 'Anna Russo: noci', Messaggio: '', 'Data risposta': '2027-01-01T10:00:00.000Z', Partecipanti: 'Anna | Russo | adulto | noci\nLeo | Russo | bambino', 'Ospiti di': 'kira', Telefono: '+39 333 1234567', Origine: 'aperto', 'Stato revisione': 'da_approvare' });
});
test('aperto: pipe e a capo nei nomi non rompono il formato', () => {
  const r = toRecordAperto({ ...aperto, people: [{ first: 'An|na\nX', last: 'Russo', child: false, allergies: '' }] });
  assert.equal(r.Partecipanti, 'Anna X | Russo | adulto');
});
test('aperto: dati incoerenti = null', () => {
  const p = aperto.people[0];
  assert.equal(toRecordAperto({ ...aperto, people: [] }), null);
  assert.equal(toRecordAperto({ ...aperto, people: Array(9).fill(p) }), null);
  assert.equal(toRecordAperto({ ...aperto, people: [{ ...p, first: ' ' }] }), null);
  assert.equal(toRecordAperto({ ...aperto, people: [{ ...p, last: '' }] }), null);
  assert.equal(toRecordAperto({ ...aperto, guestsOf: 'zio' }), null);
  assert.equal(toRecordAperto({ ...aperto, phone: 'abc' }), null);
  assert.equal(toRecordAperto({ ...aperto, phone: '' }), null);
  assert.equal(toRecordAperto({ ...aperto, attendance: 'forse' }), null);
});
test('aperto: chi non partecipa usa il nome intero, senza revisione né partecipanti', () => {
  const r = toRecordAperto({ aperto: true, attendance: 'no', name: 'Paolo Neri', notes: 'auguri' });
  assert.equal(r.Nome, 'Paolo'); assert.equal(r.Cognome, 'Neri');
  assert.equal(r.Partecipa, false); assert.equal(r['N° Persone'], 0); assert.equal(r.Bambini, 0); assert.equal(r.Origine, 'aperto');
  assert.equal('Stato revisione' in r, false); assert.equal('Partecipanti' in r, false);
  assert.equal(toRecordAperto({ aperto: true, attendance: 'no', name: 'P' }), null);
});
test('aperto: una sola POST su RSVP, il token è ignorato, niente Nuclei né Invitati', async () => {
  const air = fakeAirtable({ tblDEMOrsvp000001: () => ok({}) });
  const res = await onRequestPost({ request: req({ ...aperto, token: 'ABC123' }), env }); air.restore();
  assert.equal((await res.json()).ok, true); assert.equal(air.calls.length, 1);
  assert.equal(air.calls[0].init.method, 'POST'); assert.ok(air.calls[0].url.includes('tblDEMOrsvp000001'));
  assert.equal(JSON.parse(air.calls[0].init.body).fields.Nucleo, undefined);
});
test('aperto: dati non validi = 400 senza chiamate', async () => {
  const air = fakeAirtable({});
  const res = await onRequestPost({ request: req({ ...aperto, phone: 'abc' }), env }); air.restore();
  assert.equal(res.status, 400); assert.equal(air.calls.length, 0);
});
