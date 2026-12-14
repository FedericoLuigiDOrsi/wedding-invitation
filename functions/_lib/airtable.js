// Accesso minimo ad Airtable (base Matrimonio 2k27). Il token vive solo come variabile segreta di Pages.
export const BASE_ID = 'appDEMOwedding001';
export const TABLES = { RSVP: 'tblDEMOrsvp000001', NUCLEI: 'tblDEMOnuclei0001', INVITATI: 'tblDEMOinvitati01', CONFIG: 'tblDEMOconfig0001' };
export const json = (body, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } });
export const validToken = token => typeof token === 'string' && /^[A-Z0-9]{6}$/.test(token);

export function airtable(env, path, init = {}) {
  return fetch(`https://api.airtable.com/v0/${BASE_ID}/${path}`, { ...init, headers: { Authorization: `Bearer ${env.AIRTABLE_TOKEN}`, 'Content-Type': 'application/json' } });
}

// Il codice del link personale è la sola credenziale: nessun dato oltre cognome di riferimento e numero componenti.
export async function findNucleo(env, token) {
  if (!validToken(token)) return null;
  const qs = new URLSearchParams({ filterByFormula: `{Token}="${token}"`, maxRecords: '1' });
  const response = await airtable(env, `${TABLES.NUCLEI}?${qs}`);
  if (!response.ok) return null;
  const record = (await response.json()).records?.[0];
  if (!record) return null;
  const f = record.fields;
  // F53: «Lingua» (IT, EN, ES) apre il link già nella lingua della famiglia; vuoto o altro = nessuna preferenza.
  const lingua = ['IT', 'EN', 'ES'].includes(f.Lingua) ? f.Lingua.toLowerCase() : '';
  // «Persone» = somma di «N Persone» degli invitati (campo calcolato, decisione A1 del 08/12/2026). «N Componenti» resta solo come ripiego per un nucleo senza invitati.
  return { id: record.id, cognome: f['Cognome Riferimento'] || '', componenti: f.Persone || f['N Componenti'] || 1, invitati: f.Invitati || [], risposte: f.Risposte || [], lingua };
}

const byIds = ids => new URLSearchParams({ filterByFormula: `OR(${ids.map(id => `RECORD_ID()="${id}"`).join(',')})` });
async function listByIds(env, table, ids) {
  if (!ids.length) return [];
  const response = await airtable(env, `${table}?${byIds(ids)}`);
  if (!response.ok) throw new Error(`Airtable ${table}: ${response.status}`);
  return (await response.json()).records || [];
}

// F18: la risposta più recente del nucleo. Le righe RSVP si trovano dal nucleo (`Risposte`, lato inverso di RSVP › Nucleo)
// e, per le risposte salvate prima di quel campo, dagli invitati (`RSVP Link`); poi si rileggono:
// un link che punta a una riga cancellata non torna indietro dalla lettura e quindi non conta.
export async function findRisposta(env, invitati, risposte = []) {
  const ids = invitati.slice(0, 50);
  const linked = [...new Set([...risposte, ...(await listByIds(env, TABLES.INVITATI, ids)).flatMap(r => r.fields['RSVP Link'] || [])])];
  const rows = (await listByIds(env, TABLES.RSVP, linked.slice(0, 50))).filter(r => linked.includes(r.id));
  const time = r => Date.parse(r.fields['Data risposta']) || 0;
  const latest = rows.sort((a, b) => time(b) - time(a))[0];
  if (!latest) return null;
  const f = latest.fields;
  return {
    id: latest.id,
    nome: [f.Nome, f.Cognome].filter(Boolean).join(' '),
    partecipa: Boolean(f.Partecipa), persone: f['N° Persone'] || 0, bambini: f.Bambini || 0,
    allergie: f.Allergie || '', messaggio: f.Messaggio || '', data: f['Data risposta'] || null,
  };
}
