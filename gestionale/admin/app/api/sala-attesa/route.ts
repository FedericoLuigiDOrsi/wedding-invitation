import { NextResponse } from 'next/server'
import { listRecords, createRecord, createRecords, updateRecord, getRecord, deleteRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import { nuovoToken } from '@/lib/inviti'
import { leggiPartecipanti, pianoApprovazione, dividi, transizioneValida, annullaCreati, DOPO } from '@/lib/sala-attesa'
import type { AzioneSala, OspitiDi, RispostaAperta, StatoRevisione } from '@/lib/sala-attesa'
import type { AirtableRecord } from '@/types'

type Fields = Record<string, unknown>

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const REC_RE = /^rec[A-Za-z0-9]{14}$/
const R = FIELDS.RSVP

function daRecord(r: AirtableRecord<Fields>): RispostaAperta {
  const f = r.fields
  return {
    id: r.id,
    partecipa: f[R.PARTECIPA] === true,
    nome: str(f[R.NOME]),
    cognome: str(f[R.COGNOME]),
    partecipanti: leggiPartecipanti(str(f[R.PARTECIPANTI])),
    ospiti_di: (str(f[R.OSPITI_DI]) || null) as OspitiDi | null,
    telefono: str(f[R.TELEFONO]),
    allergie: str(f[R.ALLERGIE]),
    messaggio: str(f[R.MESSAGGIO]),
    data: str(f[R.DATA_RISPOSTA]) || r.createdTime,
    stato: (str(f[R.STATO_REVISIONE]) || null) as StatoRevisione | null,
    origine: (str(f[R.ORIGINE]) || null) as RispostaAperta['origine'],
  }
}

function erroreIt(err: unknown): string {
  return String(err).includes('Missing AIRTABLE')
    ? 'Configurazione Airtable mancante sul server.'
    : 'Non riesco a parlare con Airtable in questo momento. Riprova tra poco.'
}

export async function GET() {
  try {
    const righe = await listRecords<Fields>(TABLES.RSVP, {
      fields: [R.NOME, R.COGNOME, R.PARTECIPA, R.ALLERGIE, R.MESSAGGIO, R.DATA_RISPOSTA, R.PARTECIPANTI, R.OSPITI_DI, R.TELEFONO, R.ORIGINE, R.STATO_REVISIONE],
    })
    return NextResponse.json(dividi(righe.map(daRecord)))
  } catch (err) {
    console.error('[api/sala-attesa GET]', err)
    return NextResponse.json({ error: erroreIt(err) }, { status: 502 })
  }
}

/** Approva (nucleo + invitati confermati, risposta collegata), scarta o ripristina una risposta dal link aperto. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { id?: unknown; azione?: unknown }
  const { id, azione } = body
  if (typeof id !== 'string' || !REC_RE.test(id)) return NextResponse.json({ error: 'Risposta non valida.' }, { status: 400 })
  if (azione !== 'approva' && azione !== 'scarta' && azione !== 'ripristina') {
    return NextResponse.json({ error: 'Azione non valida.' }, { status: 400 })
  }

  let risposta: RispostaAperta
  try {
    // si rilegge la riga: un doppio tocco o un'altra scheda aperta trovano lo stato già cambiato
    risposta = daRecord(await getRecord<Fields>(TABLES.RSVP, id))
  } catch (err) {
    console.error('[api/sala-attesa POST]', err)
    return NextResponse.json({ error: erroreIt(err) }, { status: 502 })
  }
  if (!transizioneValida(risposta.stato, azione)) {
    return NextResponse.json({ error: 'Questa risposta è già stata gestita.' }, { status: 409 })
  }

  if (azione !== 'approva') {
    try {
      await updateRecord(TABLES.RSVP, id, { [R.STATO_REVISIONE]: DOPO[azione as AzioneSala] })
      return NextResponse.json({ ok: true })
    } catch (err) {
      console.error('[api/sala-attesa POST]', err)
      return NextResponse.json({ error: erroreIt(err) }, { status: 502 })
    }
  }

  // Ordine: nucleo, invitati, poi la riga RSVP. Se un passo fallisce si cancella ciò che è stato creato e la risposta resta da approvare.
  const piano = pianoApprovazione(risposta)
  const creati: { tabella: string; id: string }[] = []
  try {
    const usati = new Set(
      (await listRecords<Fields>(TABLES.NUCLEI, { fields: [FIELDS.NUCLEI.TOKEN] }))
        .map((r) => str(r.fields[FIELDS.NUCLEI.TOKEN]).trim()).filter(Boolean),
    )
    // con Token e data d'invito il nucleo entra nei totali di /api/inviti (che salta i nuclei senza Token) e non risulta «da invitare»
    const nucleo = await createRecord(TABLES.NUCLEI, {
      [FIELDS.NUCLEI.COGNOME_RIFERIMENTO]: piano.nucleo.cognome_riferimento,
      [FIELDS.NUCLEI.N_COMPONENTI]: piano.nucleo.n_componenti,
      [FIELDS.NUCLEI.NOTE]: piano.nucleo.note,
      [FIELDS.NUCLEI.TOKEN]: nuovoToken(usati),
      [FIELDS.NUCLEI.INVITO_INVIATO_IL]: risposta.data,
      [FIELDS.NUCLEI.INVIATO_DA]: 'link aperto',
    })
    creati.push({ tabella: TABLES.NUCLEI, id: nucleo.id })
    // ponytail: una sola chiamata, il sito accetta al massimo 8 partecipanti (Airtable ne crea fino a 10)
    const invitati = await createRecords(TABLES.INVITATI, piano.invitati.map((g) => ({
      [FIELDS.INVITATI.NOME]: g.nome,
      [FIELDS.INVITATI.COGNOME]: g.cognome,
      [FIELDS.INVITATI.GRUPPO]: g.gruppo,
      [FIELDS.INVITATI.RSVP_STATUS]: 'confermato',
      [FIELDS.INVITATI.N_PERSONE]: 1,
      [FIELDS.INVITATI.ALLERGIE]: g.allergie,
      [FIELDS.INVITATI.NOTE]: g.note,
      [FIELDS.INVITATI.NUCLEO]: [nucleo.id],
    })))
    creati.push(...invitati.map((g) => ({ tabella: TABLES.INVITATI, id: g.id })))
    await updateRecord(TABLES.RSVP, id, {
      [R.NUCLEO]: [nucleo.id],
      [R.INVITATI]: invitati.map((g) => g.id),
      [R.STATO_REVISIONE]: 'approvato',
    })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[api/sala-attesa POST approva]', err)
    const rimasti = await annullaCreati(creati, (t, rid) => deleteRecord(t, rid))
    const extra = rimasti.length ? ` Rimasti da cancellare a mano in Airtable: ${rimasti.join(', ')}.` : ''
    return NextResponse.json({ error: `Approvazione non riuscita, la risposta resta in attesa. ${erroreIt(err)}${extra}` }, { status: 502 })
  }
}
