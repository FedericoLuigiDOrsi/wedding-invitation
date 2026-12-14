import { NextResponse } from 'next/server'
import { listRecords, updateRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import { MESSAGGIO_INVITO_DEFAULT, statoRisposta } from '@/lib/inviti'
import type { AirtableRecord, InvitiResponse, NucleoInvito, RsvpStatus } from '@/types'

type Fields = Record<string, unknown>

const str = (v: unknown) => (typeof v === 'string' ? v : '')
const num = (v: unknown, d = 0) => (typeof v === 'number' ? v : d)
const ids = (v: unknown) => (Array.isArray(v) ? (v as string[]) : [])

function erroreIt(err: unknown): string {
  const m = String(err)
  if (m.includes('Missing AIRTABLE')) return 'Configurazione Airtable mancante sul server.'
  return 'Non riesco a parlare con Airtable in questo momento. Riprova tra poco.'
}

export async function GET() {
  try {
    // 3 letture paginate (nuclei, invitati, risposte RSVP) + la piccola tabella di configurazione
    const [nucleiRec, invitatiRec, rsvpRec, configRec] = await Promise.all([
      listRecords<Fields>(TABLES.NUCLEI, {
        fields: [
          FIELDS.NUCLEI.COGNOME_RIFERIMENTO, FIELDS.NUCLEI.N_COMPONENTI, FIELDS.NUCLEI.TOKEN,
          FIELDS.NUCLEI.INVITO_INVIATO_IL, FIELDS.NUCLEI.INVIATO_DA, FIELDS.NUCLEI.PERSONE, FIELDS.NUCLEI.RISPOSTE,
        ],
      }),
      listRecords<Fields>(TABLES.INVITATI, {
        fields: [FIELDS.INVITATI.RSVP_STATUS, FIELDS.INVITATI.N_PERSONE, FIELDS.INVITATI.RSVP_LINK, FIELDS.INVITATI.NUCLEO],
      }),
      listRecords<Fields>(TABLES.RSVP, {
        fields: [FIELDS.RSVP.PARTECIPA, FIELDS.RSVP.N_PERSONE, FIELDS.RSVP.DATA_RISPOSTA],
      }),
      listRecords<Fields>(TABLES.APP_CONFIG, { fields: [FIELDS.APP_CONFIG.KEY, FIELDS.APP_CONFIG.VALUE] }),
    ])

    const rsvpById = new Map<string, AirtableRecord<Fields>>(rsvpRec.map((r) => [r.id, r]))
    const invitatiPerNucleo = new Map<string, AirtableRecord<Fields>[]>()
    for (const g of invitatiRec) {
      for (const nid of ids(g.fields[FIELDS.INVITATI.NUCLEO])) {
        const lista = invitatiPerNucleo.get(nid) ?? []
        lista.push(g)
        invitatiPerNucleo.set(nid, lista)
      }
    }

    const nuclei: NucleoInvito[] = []
    for (const n of nucleiRec) {
      const f = n.fields
      const token = str(f[FIELDS.NUCLEI.TOKEN]).trim()
      const nome = str(f[FIELDS.NUCLEI.COGNOME_RIFERIMENTO]).trim()
      // niente Token = niente link personale (es. gli sposi); il nucleo di prova del collaudo non va invitato
      if (!token || /^collaudo\s*f18/i.test(nome)) continue

      const invitati = invitatiPerNucleo.get(n.id) ?? []
      const stati = invitati.map((g) => ({
        stato: (str(g.fields[FIELDS.INVITATI.RSVP_STATUS]) || 'in_attesa') as RsvpStatus,
        persone: num(g.fields[FIELDS.INVITATI.N_PERSONE], 1),
      }))
      // «Persone» è la somma calcolata in Airtable (decisione A1); «N Componenti» solo per un nucleo senza invitati
      const persone = num(f[FIELDS.NUCLEI.PERSONE]) || stati.reduce((s, g) => s + g.persone, 0) || num(f[FIELDS.NUCLEI.N_COMPONENTI], 1)

      // risposte: collegamento diretto al nucleo (dal 08/12/2026) più i vecchi collegamenti passati dagli invitati
      const rsvpIds = Array.from(new Set([...ids(f[FIELDS.NUCLEI.RISPOSTE]), ...invitati.flatMap((g) => ids(g.fields[FIELDS.INVITATI.RSVP_LINK]))]))
      let ultima: AirtableRecord<Fields> | null = null
      let ultimaData = ''
      for (const id of rsvpIds) {
        const r = rsvpById.get(id)
        if (!r) continue
        const quando = str(r.fields[FIELDS.RSVP.DATA_RISPOSTA]) || r.createdTime
        if (!ultima || quando > ultimaData) { ultima = r; ultimaData = quando }
      }
      const n_risposta = ultima?.fields[FIELDS.RSVP.N_PERSONE]
      const stato = statoRisposta(persone, stati, ultima && {
        partecipa: ultima.fields[FIELDS.RSVP.PARTECIPA] === true,
        persone: typeof n_risposta === 'number' ? n_risposta : null,
      })

      nuclei.push({
        id: n.id,
        cognome_riferimento: nome,
        token,
        n_persone: persone,
        inviato_il: str(f[FIELDS.NUCLEI.INVITO_INVIATO_IL]) || null,
        inviato_da: str(f[FIELDS.NUCLEI.INVIATO_DA]) || null,
        ...stato,
        risposta_il: ultima ? ultimaData : null,
      })
    }
    nuclei.sort((a, b) => a.cognome_riferimento.localeCompare(b.cognome_riferimento, 'it', { sensitivity: 'base' }))

    const riga = configRec.find((r) => r.fields[FIELDS.APP_CONFIG.KEY] === 'messaggio_invito')
    const messaggio = str(riga?.fields[FIELDS.APP_CONFIG.VALUE]).trim() || MESSAGGIO_INVITO_DEFAULT

    const body: InvitiResponse = { nuclei, messaggio }
    return NextResponse.json(body)
  } catch (err) {
    console.error('[api/inviti GET]', err)
    return NextResponse.json({ error: erroreIt(err) }, { status: 500 })
  }
}

/** Segna un nucleo come invitato (data e ora attuali + chi ha inviato) oppure come non invitato. */
export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { id?: unknown; inviato?: unknown; da?: unknown }
    const { id, inviato } = body
    if (typeof id !== 'string' || !/^rec[A-Za-z0-9]{14}$/.test(id)) {
      return NextResponse.json({ error: 'Nucleo non valido.' }, { status: 400 })
    }
    if (typeof inviato !== 'boolean') {
      return NextResponse.json({ error: 'Indica se l\'invito è stato inviato o no.' }, { status: 400 })
    }
    const da = typeof body.da === 'string' ? body.da.trim().slice(0, 40) : ''
    if (inviato && !da) {
      return NextResponse.json({ error: 'Indica chi sta inviando l\'invito.' }, { status: 400 })
    }

    const fields = inviato
      ? { [FIELDS.NUCLEI.INVITO_INVIATO_IL]: new Date().toISOString(), [FIELDS.NUCLEI.INVIATO_DA]: da }
      : { [FIELDS.NUCLEI.INVITO_INVIATO_IL]: null, [FIELDS.NUCLEI.INVIATO_DA]: null }
    const rec = await updateRecord<Fields>(TABLES.NUCLEI, id, fields)
    return NextResponse.json({
      id: rec.id,
      inviato_il: str(rec.fields[FIELDS.NUCLEI.INVITO_INVIATO_IL]) || null,
      inviato_da: str(rec.fields[FIELDS.NUCLEI.INVIATO_DA]) || null,
    })
  } catch (err) {
    console.error('[api/inviti PATCH]', err)
    return NextResponse.json({ error: erroreIt(err) }, { status: 500 })
  }
}
