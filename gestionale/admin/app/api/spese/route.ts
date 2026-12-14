import { NextResponse } from 'next/server'
import { listRecords, createRecord, updateRecord, deleteRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import type { Spesa, SpesaStato, AirtableRecord } from '@/types'

function mapSpesa(r: AirtableRecord<Record<string, unknown>>): Spesa {
  const f = r.fields
  const quantita = (f[FIELDS.SPESE.QUANTITA] as number) ?? 1
  const prezzoUnitario = (f[FIELDS.SPESE.PREZZO_UNITARIO] as number) ?? null
  const importoRaw = f[FIELDS.SPESE.IMPORTO] as number | undefined
  const importo = importoRaw ?? (prezzoUnitario ? prezzoUnitario * quantita : 0)
  return {
    id: r.id,
    descrizione: (f[FIELDS.SPESE.DESCRIZIONE] as string) ?? '',
    importo,
    quantita,
    prezzo_unitario: prezzoUnitario,
    data: (f[FIELDS.SPESE.DATA] as string) ?? null,
    stato: ((f[FIELDS.SPESE.STATO] as SpesaStato) ?? 'da_pagare'),
    categoria: (f[FIELDS.SPESE.CATEGORIA] as string) ?? 'Altro',
    note: (f[FIELDS.SPESE.NOTE] as string) ?? null,
    fornitore_ids: (f[FIELDS.SPESE.FORNITORE] as string[]) ?? [],
    acquisto_ids: (f[FIELDS.SPESE.ACQUISTO] as string[]) ?? [],
  }
}

function spesaToFields(s: Partial<Spesa>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (s.descrizione !== undefined) out[FIELDS.SPESE.DESCRIZIONE] = s.descrizione
  if (s.importo !== undefined) out[FIELDS.SPESE.IMPORTO] = s.importo
  if (s.quantita !== undefined) out[FIELDS.SPESE.QUANTITA] = s.quantita
  if (s.prezzo_unitario !== undefined) out[FIELDS.SPESE.PREZZO_UNITARIO] = s.prezzo_unitario
  if (s.data !== undefined) out[FIELDS.SPESE.DATA] = s.data
  if (s.stato !== undefined) out[FIELDS.SPESE.STATO] = s.stato
  if (s.categoria !== undefined) out[FIELDS.SPESE.CATEGORIA] = s.categoria
  if (s.note !== undefined) out[FIELDS.SPESE.NOTE] = s.note
  if (s.fornitore_ids !== undefined) out[FIELDS.SPESE.FORNITORE] = s.fornitore_ids
  if (s.acquisto_ids !== undefined) out[FIELDS.SPESE.ACQUISTO] = s.acquisto_ids
  return out
}

export async function GET() {
  try {
    const records = await listRecords(TABLES.SPESE, {
      sort: [{ field: FIELDS.SPESE.DATA, direction: 'desc' }],
    })
    return NextResponse.json(records.map(mapSpesa))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Spesa>
    if (body.prezzo_unitario != null && body.quantita != null && body.importo == null) {
      body.importo = body.prezzo_unitario * body.quantita
    }
    const record = await createRecord(TABLES.SPESE, spesaToFields(body))
    return NextResponse.json(mapSpesa(record), { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ...updates } = (await request.json()) as Partial<Spesa> & { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    if (updates.prezzo_unitario != null && updates.quantita != null && updates.importo == null) {
      updates.importo = updates.prezzo_unitario * updates.quantita
    }
    const record = await updateRecord(TABLES.SPESE, id, spesaToFields(updates))
    return NextResponse.json(mapSpesa(record))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = (await request.json()) as { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await deleteRecord(TABLES.SPESE, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
