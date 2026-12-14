import { NextResponse } from 'next/server'
import { listRecords, createRecord, updateRecord, deleteRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import type { ShoppingItem, ShoppingStato, AirtableRecord } from '@/types'

function mapItem(r: AirtableRecord<Record<string, unknown>>): ShoppingItem {
  const f = r.fields
  return {
    id: r.id,
    nome: (f[FIELDS.SHOPPING_ITEMS.NOME] as string) ?? '',
    categoria: (f[FIELDS.SHOPPING_ITEMS.CATEGORIA] as string) ?? 'Altro',
    quantita: (f[FIELDS.SHOPPING_ITEMS.QUANTITA] as number) ?? 1,
    stato: ((f[FIELDS.SHOPPING_ITEMS.STATO] as ShoppingStato) ?? 'da_ordinare'),
    data_consegna_prevista: (f[FIELDS.SHOPPING_ITEMS.DATA_CONSEGNA_PREVISTA] as string) ?? null,
    costo: (f[FIELDS.SHOPPING_ITEMS.COSTO] as number) ?? null,
    prezzo_unitario: (f[FIELDS.SHOPPING_ITEMS.PREZZO_UNITARIO] as number) ?? null,
    da_personalizzare: (f[FIELDS.SHOPPING_ITEMS.DA_PERSONALIZZARE] as boolean) ?? false,
    note: (f[FIELDS.SHOPPING_ITEMS.NOTE] as string) ?? null,
    fornitore_ids: (f[FIELDS.SHOPPING_ITEMS.FORNITORE] as string[]) ?? [],
  }
}

function itemToFields(x: Partial<ShoppingItem>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (x.nome !== undefined) out[FIELDS.SHOPPING_ITEMS.NOME] = x.nome
  if (x.categoria !== undefined) out[FIELDS.SHOPPING_ITEMS.CATEGORIA] = x.categoria
  if (x.quantita !== undefined) out[FIELDS.SHOPPING_ITEMS.QUANTITA] = x.quantita
  if (x.stato !== undefined) out[FIELDS.SHOPPING_ITEMS.STATO] = x.stato
  if (x.data_consegna_prevista !== undefined) out[FIELDS.SHOPPING_ITEMS.DATA_CONSEGNA_PREVISTA] = x.data_consegna_prevista
  if (x.costo !== undefined) out[FIELDS.SHOPPING_ITEMS.COSTO] = x.costo
  if (x.prezzo_unitario !== undefined) out[FIELDS.SHOPPING_ITEMS.PREZZO_UNITARIO] = x.prezzo_unitario
  if (x.da_personalizzare !== undefined) out[FIELDS.SHOPPING_ITEMS.DA_PERSONALIZZARE] = x.da_personalizzare
  if (x.note !== undefined) out[FIELDS.SHOPPING_ITEMS.NOTE] = x.note
  if (x.fornitore_ids !== undefined) out[FIELDS.SHOPPING_ITEMS.FORNITORE] = x.fornitore_ids
  return out
}

export async function GET() {
  try {
    const records = await listRecords(TABLES.SHOPPING_ITEMS, {
      sort: [{ field: FIELDS.SHOPPING_ITEMS.CATEGORIA, direction: 'asc' }],
    })
    return NextResponse.json(records.map(mapItem))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<ShoppingItem>
    const record = await createRecord(TABLES.SHOPPING_ITEMS, itemToFields(body))
    return NextResponse.json(mapItem(record), { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ...updates } = (await request.json()) as Partial<ShoppingItem> & { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const record = await updateRecord(TABLES.SHOPPING_ITEMS, id, itemToFields(updates))
    return NextResponse.json(mapItem(record))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = (await request.json()) as { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await deleteRecord(TABLES.SHOPPING_ITEMS, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
