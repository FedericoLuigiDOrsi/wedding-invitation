import { NextResponse } from 'next/server'
import { listRecords, createRecord, updateRecord, deleteRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import type { Tavolo, AirtableRecord } from '@/types'

function mapTavolo(r: AirtableRecord<Record<string, unknown>>): Tavolo {
  const f = r.fields
  return {
    id: r.id,
    nome: (f[FIELDS.TAVOLI.NOME] as string) ?? '',
    capienza: (f[FIELDS.TAVOLI.CAPIENZA] as number) ?? 10,
    note: (f[FIELDS.TAVOLI.NOTE] as string) ?? null,
    pos_x: (f[FIELDS.TAVOLI.POS_X] as number) ?? null,
    pos_y: (f[FIELDS.TAVOLI.POS_Y] as number) ?? null,
    forma: f[FIELDS.TAVOLI.FORMA] === 'rettangolare' ? 'rettangolare' : 'tondo',
  }
}

function tavoloToFields(t: Partial<Tavolo>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (t.nome !== undefined) out[FIELDS.TAVOLI.NOME] = t.nome
  if (t.capienza !== undefined) out[FIELDS.TAVOLI.CAPIENZA] = t.capienza
  if (t.note !== undefined) out[FIELDS.TAVOLI.NOTE] = t.note
  if (t.pos_x !== undefined) out[FIELDS.TAVOLI.POS_X] = t.pos_x
  if (t.pos_y !== undefined) out[FIELDS.TAVOLI.POS_Y] = t.pos_y
  if (t.forma !== undefined) out[FIELDS.TAVOLI.FORMA] = t.forma
  return out
}

export async function GET() {
  try {
    const records = await listRecords(TABLES.TAVOLI, {
      sort: [{ field: FIELDS.TAVOLI.NOME, direction: 'asc' }],
    })
    return NextResponse.json(records.map(mapTavolo))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Tavolo>
    const record = await createRecord(TABLES.TAVOLI, tavoloToFields(body))
    return NextResponse.json(mapTavolo(record), { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ...updates } = (await request.json()) as Partial<Tavolo> & { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const record = await updateRecord(TABLES.TAVOLI, id, tavoloToFields(updates))
    return NextResponse.json(mapTavolo(record))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = (await request.json()) as { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await deleteRecord(TABLES.TAVOLI, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
