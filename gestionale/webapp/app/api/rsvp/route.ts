import { NextResponse } from 'next/server'
import { rsvpTable } from '@/lib/airtable'
import type { RsvpPayload } from '@/types'

// Basic in-memory dedup (not reliable in serverless — use Redis/KV for production rate limiting)
const submissions = new Map<string, number[]>()

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for') ?? 'unknown'
  const now = Date.now()
  const window = 60_000
  const prev = (submissions.get(ip) ?? []).filter(t => now - t < window)

  if (prev.length >= 3) {
    return NextResponse.json({ error: 'Troppi tentativi. Riprova tra un minuto.' }, { status: 429 })
  }
  submissions.set(ip, [...prev, now])

  const body: RsvpPayload = await request.json()

  if (!body.nome?.trim() || !body.cognome?.trim()) {
    return NextResponse.json({ error: 'Nome e cognome sono obbligatori' }, { status: 400 })
  }

  const nPersone = Number(body.n_persone)
  if (isNaN(nPersone) || nPersone < 1) {
    return NextResponse.json({ error: 'N° persone non valido' }, { status: 400 })
  }

  try {
    await rsvpTable.create({
      Nome: body.nome.trim(),
      Cognome: body.cognome.trim(),
      Partecipa: body.partecipa,
      'N° Persone': nPersone,
      Allergie: body.allergie?.trim() ?? '',
      Messaggio: body.messaggio?.trim() ?? '',
      'Data risposta': new Date().toISOString(),
    })
  } catch (err) {
    console.error('[rsvp] Airtable create failed:', err)
    return NextResponse.json({ error: 'Errore nel salvataggio. Riprova.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}
