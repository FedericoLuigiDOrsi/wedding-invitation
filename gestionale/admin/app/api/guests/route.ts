import { NextResponse } from 'next/server'
import { listRecords, createRecord, updateRecord, deleteRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import type { Guest, RsvpStatus, GruppoGuest, AirtableRecord } from '@/types'

function mapGuest(record: AirtableRecord<Record<string, unknown>>): Guest {
  const f = record.fields
  return {
    id: record.id,
    nome: (f[FIELDS.INVITATI.NOME] as string) ?? '',
    cognome: (f[FIELDS.INVITATI.COGNOME] as string) ?? '',
    gruppo: ((f[FIELDS.INVITATI.GRUPPO] as GruppoGuest) ?? 'altro'),
    rsvp_status: ((f[FIELDS.INVITATI.RSVP_STATUS] as RsvpStatus) ?? 'in_attesa'),
    n_persone: (f[FIELDS.INVITATI.N_PERSONE] as number) ?? 1,
    allergie: (f[FIELDS.INVITATI.ALLERGIE] as string) ?? null,
    note: (f[FIELDS.INVITATI.NOTE] as string) ?? null,
    rsvp_link_ids: (f[FIELDS.INVITATI.RSVP_LINK] as string[]) ?? [],
    nucleo_ids: (f[FIELDS.INVITATI.NUCLEO] as string[]) ?? [],
    tavolo_ids: (f[FIELDS.INVITATI.TAVOLO] as string[]) ?? [],
  }
}

function guestToFields(g: Partial<Guest>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (g.nome !== undefined) out[FIELDS.INVITATI.NOME] = g.nome
  if (g.cognome !== undefined) out[FIELDS.INVITATI.COGNOME] = g.cognome
  if (g.gruppo !== undefined) out[FIELDS.INVITATI.GRUPPO] = g.gruppo
  if (g.rsvp_status !== undefined) out[FIELDS.INVITATI.RSVP_STATUS] = g.rsvp_status
  if (g.n_persone !== undefined) out[FIELDS.INVITATI.N_PERSONE] = g.n_persone
  if (g.allergie !== undefined) out[FIELDS.INVITATI.ALLERGIE] = g.allergie
  if (g.note !== undefined) out[FIELDS.INVITATI.NOTE] = g.note
  if (g.rsvp_link_ids !== undefined) out[FIELDS.INVITATI.RSVP_LINK] = g.rsvp_link_ids
  if (g.nucleo_ids !== undefined) out[FIELDS.INVITATI.NUCLEO] = g.nucleo_ids
  if (g.tavolo_ids !== undefined) out[FIELDS.INVITATI.TAVOLO] = g.tavolo_ids
  return out
}

export async function GET() {
  try {
    const records = await listRecords(TABLES.INVITATI, {
      sort: [{ field: FIELDS.INVITATI.COGNOME, direction: 'asc' }],
    })
    return NextResponse.json(records.map(mapGuest))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Guest>
    const record = await createRecord(TABLES.INVITATI, guestToFields(body))
    return NextResponse.json(mapGuest(record), { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ...updates } = (await request.json()) as Partial<Guest> & { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const record = await updateRecord(TABLES.INVITATI, id, guestToFields(updates))
    return NextResponse.json(mapGuest(record))
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = (await request.json()) as { id: string }
    if (!id || typeof id !== 'string') return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await deleteRecord(TABLES.INVITATI, id)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
