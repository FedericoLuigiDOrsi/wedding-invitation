// Cloudflare Pages Function: riceve l'RSVP dal sito e lo scrive su Airtable (base Matrimonio 2k27).
// Con un codice di invito valido collega la risposta al nucleo e aggiorna lo stato dei suoi invitati.
import { TABLES, airtable, findNucleo, findRisposta, json } from '../_lib/airtable.js';

const int = (value, min, max) => { const n = Number(value); return Number.isInteger(n) && n >= min && n <= max ? n : null; };
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export function toRecord(input, now = new Date()) {
  const full = text(input.name, 120);
  if (full.length < 2 || !['yes', 'no'].includes(input.attendance)) return null;
  const attending = input.attendance === 'yes';
  const people = attending ? int(input.people, 1, 120) : 0;
  const children = attending ? int(input.children, 0, 120) : 0;
  if (people === null || children === null || children > people) return null;
  const [first, ...rest] = full.split(/\s+/);
  return {
    Nome: first,
    Cognome: rest.join(' '),
    Partecipa: attending,
    'N° Persone': people,
    Bambini: children,
    Allergie: text(input.allergies, 1000),
    Messaggio: text(input.notes, 2000),
    'Data risposta': now.toISOString(),
  };
}

// Link aperto: niente codice, tutti i partecipanti in un campo. Via a capo e pipe dai valori, così le righe restano leggibili.
const clean = (value, max) => text(value, 500).replace(/[\r\n]+/g, ' ').replace(/\|/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

export function toRecordAperto(input, now = new Date()) {
  if (!['yes', 'no'].includes(input.attendance)) return null;
  const notes = text(input.notes, 2000);
  if (input.attendance === 'no') {
    const record = toRecord({ name: input.name, attendance: 'no', notes }, now);
    return record && { ...record, Origine: 'aperto' };
  }
  if (!Array.isArray(input.people) || input.people.length < 1 || input.people.length > 8) return null;
  if (!['arturo', 'kira', 'entrambi'].includes(input.guestsOf)) return null;
  const phone = text(input.phone, 40);
  if (!/^[\d\s+]{6,20}$/.test(phone)) return null;
  const people = input.people.map(p => ({ first: clean(p?.first, 60), last: clean(p?.last, 60), child: p?.child === true, allergies: clean(p?.allergies, 300) }));
  if (people.some(p => !p.first || !p.last)) return null;
  return {
    Nome: people[0].first,
    Cognome: people[0].last,
    Partecipa: true,
    'N° Persone': people.length,
    Bambini: people.filter(p => p.child).length,
    Allergie: people.filter(p => p.allergies).map(p => `${p.first} ${p.last}: ${p.allergies}`).join('; ').slice(0, 1000),
    Messaggio: notes,
    'Data risposta': now.toISOString(),
    Partecipanti: people.map(p => [p.first, p.last, p.child ? 'bambino' : 'adulto', p.allergies].filter(Boolean).join(' | ')).join('\n'),
    'Ospiti di': input.guestsOf,
    Telefono: phone,
    Origine: 'aperto',
    'Stato revisione': 'da_approvare',
  };
}

export async function onRequestPost({ request, env }) {
  let input;
  try { input = await request.json(); } catch { return json({ ok: false }, 400); }
  // Trappola anti-bot: il campo è invisibile, un umano non lo compila. Si risponde "ok" senza scrivere.
  if (input.website) return json({ ok: true });
  if (input.aperto === true) {
    const fields = toRecordAperto(input);
    if (!fields) return json({ ok: false }, 400);
    const saved = await airtable(env, TABLES.RSVP, { method: 'POST', body: JSON.stringify({ fields, typecast: true }) });
    return saved.ok ? json({ ok: true }) : json({ ok: false }, 502);
  }
  const fields = toRecord(input);
  if (!fields) return json({ ok: false }, 400);
  // Un codice sconosciuto non deve far perdere la risposta: si salva comunque, senza collegamento.
  const nucleo = await findNucleo(env, input.token);
  // Con codice valido la risposta si collega sempre al nucleo, anche se il nucleo non ha ancora invitati: l'admin la conta da lì.
  if (nucleo) fields.Nucleo = [nucleo.id];
  if (nucleo?.invitati.length) fields.Invitati = nucleo.invitati;
  // F18: chi ha già risposto dal link personale aggiorna la sua riga, non ne crea una seconda. Senza codice non si sa chi sia: sempre riga nuova.
  let previous = null;
  if (nucleo) {
    try { previous = await findRisposta(env, nucleo.invitati, nucleo.risposte); } catch { return json({ ok: false }, 502); }
  }
  // F51: chi non ha visto la risposta salvata (`cieco`) non ne cancella allergie e messaggio: i campi lasciati vuoti non si scrivono.
  if (previous && input.cieco) for (const key of ['Allergie', 'Messaggio']) if (!fields[key]) delete fields[key];
  const saved = await airtable(env, previous ? `${TABLES.RSVP}/${previous.id}` : TABLES.RSVP, { method: previous ? 'PATCH' : 'POST', body: JSON.stringify({ fields, typecast: true }) });
  if (!saved.ok) return json({ ok: false }, 502);
  if (nucleo?.invitati.length) {
    const status = fields.Partecipa ? 'confermato' : 'declinato';
    // Il log RSVP è già salvato: un errore qui non deve far rifare l'invio all'ospite.
    await airtable(env, TABLES.INVITATI, {
      method: 'PATCH',
      body: JSON.stringify({ records: nucleo.invitati.slice(0, 10).map(id => ({ id, fields: { 'RSVP Status': status } })), typecast: true }),
    }).catch(() => {});
  }
  return json({ ok: true, aggiornata: Boolean(previous) });
}

export const onRequest = () => json({ ok: false }, 405);
