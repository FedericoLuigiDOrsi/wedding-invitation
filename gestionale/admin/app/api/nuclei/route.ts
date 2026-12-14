import { NextResponse } from 'next/server'
import { listRecords, createRecord, updateRecord, deleteRecord, getRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import { nuovoToken, TOKEN_RE } from '@/lib/inviti'
import type { Nucleo, AirtableRecord } from '@/types'

type Fields = Record<string, unknown>
type NucleoInput = Partial<Nucleo> & { id?: string }

const ids = (v: unknown) => (Array.isArray(v) ? (v as string[]) : [])
const REC_RE = /^rec[A-Za-z0-9]{14}$/

function mapNucleo(r: AirtableRecord<Fields>): Nucleo {
  const f = r.fields
  return {
    id: r.id,
    cognome_riferimento: (f[FIELDS.NUCLEI.COGNOME_RIFERIMENTO] as string) ?? '',
    n_componenti: (f[FIELDS.NUCLEI.N_COMPONENTI] as number) ?? 1,
    n_bomboniere: (f[FIELDS.NUCLEI.N_BOMBONIERE] as number) ?? 1,
    tipo_bomboniera: (f[FIELDS.NUCLEI.TIPO_BOMBONIERA] as string) ?? null,
    note: (f[FIELDS.NUCLEI.NOTE] as string) ?? null,
    invitati_ids: ids(f[FIELDS.NUCLEI.INVITATI]),
    persone: (f[FIELDS.NUCLEI.PERSONE] as number) ?? 0,
    token: (f[FIELDS.NUCLEI.TOKEN] as string) || null,
    invitato: !!f[FIELDS.NUCLEI.INVITO_INVIATO_IL] || ids(f[FIELDS.NUCLEI.RISPOSTE]).length > 0,
  }
}

function nucleoToFields(n: NucleoInput): Fields {
  const out: Fields = {}
  if (n.cognome_riferimento !== undefined) out[FIELDS.NUCLEI.COGNOME_RIFERIMENTO] = n.cognome_riferimento
  if (n.n_componenti !== undefined) out[FIELDS.NUCLEI.N_COMPONENTI] = n.n_componenti
  if (n.n_bomboniere !== undefined) out[FIELDS.NUCLEI.N_BOMBONIERE] = n.n_bomboniere
  if (n.tipo_bomboniera !== undefined) out[FIELDS.NUCLEI.TIPO_BOMBONIERA] = n.tipo_bomboniera
  if (n.note !== undefined) out[FIELDS.NUCLEI.NOTE] = n.note
  if (n.invitati_ids !== undefined) out[FIELDS.NUCLEI.INVITATI] = n.invitati_ids.filter((g) => REC_RE.test(g))
  return out
}

// Un invitato appartiene a un solo nucleo: chi entra qui esce dal nucleo in cui era prima.
// ponytail: una scrittura per invitato aggiunto, pochi per nucleo; a blocchi da 10 se un giorno servisse spostarne tanti.
async function spostaNelNucleo(nucleoId: string, aggiunti: string[]) {
  for (const g of aggiunti) await updateRecord(TABLES.INVITATI, g, { [FIELDS.INVITATI.NUCLEO]: [nucleoId] })
}

export async function GET() {
  try {
    const records = await listRecords<Fields>(TABLES.NUCLEI, {
      sort: [{ field: FIELDS.NUCLEI.COGNOME_RIFERIMENTO, direction: 'asc' }],
    })
    return NextResponse.json(records.map(mapNucleo))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

/** Nuovo nucleo, con il suo link personale. Un token valido e libero si riusa (ripristino dopo un «Annulla»). */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as NucleoInput
    const usati = new Set(
      (await listRecords<Fields>(TABLES.NUCLEI, { fields: [FIELDS.NUCLEI.TOKEN] }))
        .map((r) => String(r.fields[FIELDS.NUCLEI.TOKEN] ?? '').trim()).filter(Boolean),
    )
    const richiesto = typeof body.token === 'string' ? body.token.trim() : ''
    const token = TOKEN_RE.test(richiesto) && !usati.has(richiesto) ? richiesto : nuovoToken(usati)
    const record = await createRecord<Fields>(TABLES.NUCLEI, { ...nucleoToFields(body), [FIELDS.NUCLEI.TOKEN]: token })
    await spostaNelNucleo(record.id, ids(record.fields[FIELDS.NUCLEI.INVITATI]))
    return NextResponse.json(mapNucleo(await getRecord<Fields>(TABLES.NUCLEI, record.id)), { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, token: _token, ...updates } = (await request.json()) as NucleoInput
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const prima = new Set(ids((await getRecord<Fields>(TABLES.NUCLEI, id)).fields[FIELDS.NUCLEI.INVITATI]))
    const record = await updateRecord<Fields>(TABLES.NUCLEI, id, nucleoToFields(updates))
    await spostaNelNucleo(id, ids(record.fields[FIELDS.NUCLEI.INVITATI]).filter((g) => !prima.has(g)))
    return NextResponse.json(mapNucleo(await getRecord<Fields>(TABLES.NUCLEI, id)))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = (await request.json()) as { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    // un nucleo che ha già il link in mano (o ha già risposto) non si cancella: il link smetterebbe di funzionare
    if (mapNucleo(await getRecord<Fields>(TABLES.NUCLEI, id)).invitato) {
      return NextResponse.json({ error: 'Questo nucleo ha già ricevuto l\'invito o ha risposto: non si può eliminare.' }, { status: 409 })
    }
    await deleteRecord(TABLES.NUCLEI, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
