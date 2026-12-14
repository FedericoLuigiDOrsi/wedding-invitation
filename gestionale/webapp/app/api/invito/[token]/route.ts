import { NextResponse } from 'next/server'
import { getNucleoByToken, submitConferma } from '@/lib/airtable-nuclei'
import type { RispostaInvitato } from '@/lib/airtable-nuclei'

export async function POST(request: Request, { params }: { params: { token: string } }) {
  let body: { risposte: RispostaInvitato[]; messaggio: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Richiesta non valida' }, { status: 400 })
  }

  if (!Array.isArray(body.risposte) || body.risposte.length === 0) {
    return NextResponse.json({ error: 'Nessuna risposta da salvare' }, { status: 400 })
  }

  const nucleo = await getNucleoByToken(params.token)
  if (!nucleo) {
    return NextResponse.json({ error: 'Invito non trovato' }, { status: 404 })
  }

  const idValidi = new Set(nucleo.invitati.map(i => i.id))
  const risposteValide = body.risposte.filter(r => idValidi.has(r.invitatoId))
  if (risposteValide.length === 0) {
    return NextResponse.json({ error: 'Le risposte non corrispondono a questo invito' }, { status: 400 })
  }

  try {
    await submitConferma(nucleo.id, nucleo.cognomeRiferimento, risposteValide, body.messaggio?.trim() ?? '')
  } catch (err) {
    console.error('[invito] submitConferma failed:', err)
    return NextResponse.json({ error: 'Errore nel salvataggio. Riprova.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}
