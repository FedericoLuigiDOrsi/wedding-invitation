import { NextResponse } from 'next/server'
import { listRecords, createRecord, updateRecord, deleteRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import type { Deliverable, AirtableRecord } from '@/types'

function mapDeliverable(r: AirtableRecord<Record<string, unknown>>): Deliverable {
  const f = r.fields
  return {
    id: r.id,
    nome: (f[FIELDS.DELIVERABLES.NOME] as string) ?? '',
    categoria: (f[FIELDS.DELIVERABLES.CATEGORIA] as string) ?? 'admin',
    status: ((f[FIELDS.DELIVERABLES.STATUS] as Deliverable['status']) ?? 'ideazione'),
    priorita: (f[FIELDS.DELIVERABLES.PRIORITA] as number) ?? 3,
    note: (f[FIELDS.DELIVERABLES.NOTE] as string) ?? null,
    descrizione: (f[FIELDS.DELIVERABLES.DESCRIZIONE] as string) ?? null,
    data_scadenza: (f[FIELDS.DELIVERABLES.DATA_SCADENZA] as string) ?? null,
  }
}

function deliverableToFields(d: Partial<Deliverable>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (d.nome !== undefined) out[FIELDS.DELIVERABLES.NOME] = d.nome
  if (d.categoria !== undefined) out[FIELDS.DELIVERABLES.CATEGORIA] = d.categoria
  if (d.status !== undefined) out[FIELDS.DELIVERABLES.STATUS] = d.status
  if (d.priorita !== undefined) out[FIELDS.DELIVERABLES.PRIORITA] = d.priorita
  if (d.note !== undefined) out[FIELDS.DELIVERABLES.NOTE] = d.note
  if (d.descrizione !== undefined) out[FIELDS.DELIVERABLES.DESCRIZIONE] = d.descrizione
  if (d.data_scadenza !== undefined) out[FIELDS.DELIVERABLES.DATA_SCADENZA] = d.data_scadenza
  return out
}

export async function GET() {
  try {
    const records = await listRecords(TABLES.DELIVERABLES, {
      sort: [
        { field: FIELDS.DELIVERABLES.PRIORITA, direction: 'asc' },
        { field: FIELDS.DELIVERABLES.NOME, direction: 'asc' },
      ],
    })
    return NextResponse.json(records.map(mapDeliverable))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Deliverable>
    const record = await createRecord(TABLES.DELIVERABLES, deliverableToFields(body))
    return NextResponse.json(mapDeliverable(record), { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ...updates } = (await request.json()) as Partial<Deliverable> & { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const record = await updateRecord(TABLES.DELIVERABLES, id, deliverableToFields(updates))
    return NextResponse.json(mapDeliverable(record))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = (await request.json()) as { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await deleteRecord(TABLES.DELIVERABLES, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
