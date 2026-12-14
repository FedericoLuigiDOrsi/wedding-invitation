import { NextResponse } from 'next/server'
import { listRecords, createRecord, updateRecord, deleteRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import type { Fornitore, StatoPagamento, AirtableRecord } from '@/types'

function mapFornitore(r: AirtableRecord<Record<string, unknown>>): Fornitore {
  const f = r.fields
  return {
    id: r.id,
    nome: (f[FIELDS.FORNITORI.NOME] as string) ?? '',
    categoria: (f[FIELDS.FORNITORI.CATEGORIA] as string) ?? 'Altro',
    contatto: (f[FIELDS.FORNITORI.CONTATTO] as string) ?? null,
    servizio: (f[FIELDS.FORNITORI.SERVIZIO] as string) ?? null,
    preventivo: (f[FIELDS.FORNITORI.PREVENTIVO] as number) ?? 0,
    acconto_pagato: (f[FIELDS.FORNITORI.ACCONTO_PAGATO] as number) ?? 0,
    data_acconto: (f[FIELDS.FORNITORI.DATA_ACCONTO] as string) ?? null,
    data_scadenza_saldo: (f[FIELDS.FORNITORI.DATA_SCADENZA_SALDO] as string) ?? null,
    stato_pagamento: ((f[FIELDS.FORNITORI.STATO_PAGAMENTO] as StatoPagamento) ?? 'da_pagare'),
    note: (f[FIELDS.FORNITORI.NOTE] as string) ?? null,
    budget_categoria_ids: (f[FIELDS.FORNITORI.BUDGET_CATEGORIA] as string[]) ?? [],
  }
}

function fornitoreToFields(x: Partial<Fornitore>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (x.nome !== undefined) out[FIELDS.FORNITORI.NOME] = x.nome
  if (x.categoria !== undefined) out[FIELDS.FORNITORI.CATEGORIA] = x.categoria
  if (x.contatto !== undefined) out[FIELDS.FORNITORI.CONTATTO] = x.contatto
  if (x.servizio !== undefined) out[FIELDS.FORNITORI.SERVIZIO] = x.servizio
  if (x.preventivo !== undefined) out[FIELDS.FORNITORI.PREVENTIVO] = x.preventivo
  if (x.acconto_pagato !== undefined) out[FIELDS.FORNITORI.ACCONTO_PAGATO] = x.acconto_pagato
  if (x.data_acconto !== undefined) out[FIELDS.FORNITORI.DATA_ACCONTO] = x.data_acconto
  if (x.data_scadenza_saldo !== undefined) out[FIELDS.FORNITORI.DATA_SCADENZA_SALDO] = x.data_scadenza_saldo
  if (x.stato_pagamento !== undefined) out[FIELDS.FORNITORI.STATO_PAGAMENTO] = x.stato_pagamento
  if (x.note !== undefined) out[FIELDS.FORNITORI.NOTE] = x.note
  if (x.budget_categoria_ids !== undefined) out[FIELDS.FORNITORI.BUDGET_CATEGORIA] = x.budget_categoria_ids
  return out
}

export async function GET() {
  try {
    const records = await listRecords(TABLES.FORNITORI, {
      sort: [{ field: FIELDS.FORNITORI.NOME, direction: 'asc' }],
    })
    return NextResponse.json(records.map(mapFornitore))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Fornitore>
    const record = await createRecord(TABLES.FORNITORI, fornitoreToFields(body))
    return NextResponse.json(mapFornitore(record), { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ...updates } = (await request.json()) as Partial<Fornitore> & { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const record = await updateRecord(TABLES.FORNITORI, id, fornitoreToFields(updates))
    return NextResponse.json(mapFornitore(record))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = (await request.json()) as { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await deleteRecord(TABLES.FORNITORI, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
