// GET /api/nucleo?i=CODICE: dice al sito per chi è l'invito (cognome di riferimento e numero di persone previste)
// e, se il nucleo ha già risposto, la risposta più recente (F18).
// Con `&rapido=1` risponde solo con cognome e componenti (una sola lettura Airtable): serve alla busta dell'intro, che non può aspettare la risposta.
import { findNucleo, findRisposta, json } from '../_lib/airtable.js';

export async function onRequestGet({ request, env }) {
  const params = new URL(request.url).searchParams;
  const nucleo = await findNucleo(env, params.get('i'));
  if (!nucleo) return json({ ok: false }, 404);
  const base = { ok: true, cognome: nucleo.cognome, componenti: nucleo.componenti, ...(nucleo.lingua && { lingua: nucleo.lingua }) };
  if (params.has('rapido')) return json(base);
  // Se la lettura della risposta fallisce il sito mostra il modulo vuoto ma deve saperlo (F51): «non lo so» non è «nessuna risposta».
  let rispostaIgnota = false;
  const found = await findRisposta(env, nucleo.invitati, nucleo.risposte).catch(() => { rispostaIgnota = true; return null; });
  const { id, ...risposta } = found || {};
  return json({ ...base, risposta: found ? risposta : null, ...(rispostaIgnota && { rispostaIgnota }) });
}
