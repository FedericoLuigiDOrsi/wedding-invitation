'use client'
import { useState } from 'react'
import { SectionWrapper } from '@/components/ui/SectionWrapper'
import type { NucleoInvitato, RispostaInvitato } from '@/lib/airtable-nuclei'

type FormState = 'idle' | 'loading' | 'success' | 'error'

interface Props {
  token: string
  cognomeRiferimento: string
  invitatiIniziali: NucleoInvitato[]
}

interface RispostaForm {
  invitatoId: string
  nome: string
  partecipa: boolean | null
  allergie: string
}

export function InvitoConferma({ token, cognomeRiferimento, invitatiIniziali }: Props) {
  const [risposte, setRisposte] = useState<RispostaForm[]>(
    invitatiIniziali.map(i => ({
      invitatoId: i.id,
      nome: i.nome,
      partecipa: i.rsvpStatus === 'confermato' ? true : i.rsvpStatus === 'declinato' ? false : null,
      allergie: i.allergie,
    }))
  )
  const [messaggio, setMessaggio] = useState('')
  const [state, setState] = useState<FormState>('idle')
  const [errorMessage, setErrorMessage] = useState('Qualcosa è andato storto. Riprova.')

  function setPartecipa(invitatoId: string, partecipa: boolean) {
    setRisposte(prev => prev.map(r => (r.invitatoId === invitatoId ? { ...r, partecipa } : r)))
  }

  function setAllergie(invitatoId: string, allergie: string) {
    setRisposte(prev => prev.map(r => (r.invitatoId === invitatoId ? { ...r, allergie } : r)))
  }

  const tutteRisposte = risposte.every(r => r.partecipa !== null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!tutteRisposte) return
    setState('loading')

    const payload: { risposte: RispostaInvitato[]; messaggio: string } = {
      risposte: risposte.map(r => ({ invitatoId: r.invitatoId, partecipa: r.partecipa!, allergie: r.allergie })),
      messaggio,
    }

    const res = await fetch(`/api/invito/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (res.ok) {
      setState('success')
      return
    }
    const data = await res.json().catch(() => ({} as { error?: string }))
    setErrorMessage(data.error ?? 'Qualcosa è andato storto. Riprova.')
    setState('error')
  }

  if (state === 'success') {
    const presenti = risposte.filter(r => r.partecipa).map(r => r.nome)
    return (
      <SectionWrapper id="invito-conferma" className="text-center min-h-screen flex flex-col items-center justify-center">
        <p className="text-5xl mb-4">🥂</p>
        <h2 className="font-[family-name:var(--font-script)] text-salmon text-4xl mb-3">Grazie, {cognomeRiferimento}!</h2>
        <p className="font-serif italic text-moka/90">
          {presenti.length > 0
            ? `Abbiamo segnato: ${presenti.join(', ')}. Ci vediamo il 22 Maggio.`
            : 'Abbiamo segnato la vostra risposta. Ci mancherete.'}
        </p>
      </SectionWrapper>
    )
  }

  return (
    <SectionWrapper id="invito-conferma" className="min-h-screen flex flex-col justify-center">
      <p className="font-serif italic text-moka/90 text-sm tracking-widest text-center mb-2">— per voi —</p>
      <h1 className="font-[family-name:var(--font-script)] text-salmon text-4xl text-center mb-8">
        Invito di {cognomeRiferimento}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {risposte.map(r => (
          <div key={r.invitatoId} className="bg-white rounded-2xl border border-[#ece8e0] p-4">
            <p className="font-serif italic text-moka text-lg mb-3">Benvenuto/a {r.nome}</p>
            <div className="flex gap-3 mb-3">
              <button
                type="button"
                onClick={() => setPartecipa(r.invitatoId, true)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                  r.partecipa === true ? 'bg-salmon text-white border-salmon' : 'bg-white border-[#ece8e0] text-moka/90'
                }`}
              >
                🥂 Ci sarò
              </button>
              <button
                type="button"
                onClick={() => setPartecipa(r.invitatoId, false)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                  r.partecipa === false ? 'bg-salmon text-white border-salmon' : 'bg-white border-[#ece8e0] text-moka/90'
                }`}
              >
                😔 Non posso
              </button>
            </div>
            {r.partecipa && (
              <input
                value={r.allergie}
                onChange={e => setAllergie(r.invitatoId, e.target.value)}
                placeholder="Allergie o intolleranze (lascia vuoto se nessuna)"
                className="w-full px-3 py-2 rounded-lg border border-[#ece8e0] bg-linen text-moka text-sm focus:outline-none focus:border-salmon"
              />
            )}
          </div>
        ))}

        <div>
          <label htmlFor="messaggio" className="text-xs text-moka/90 uppercase tracking-widest block mb-1">
            Un messaggio per noi
          </label>
          <textarea
            id="messaggio"
            value={messaggio}
            onChange={e => setMessaggio(e.target.value)}
            rows={3}
            placeholder="(facoltativo)"
            className="w-full px-4 py-3 rounded-xl border border-[#ece8e0] bg-white text-moka text-sm focus:outline-none focus:border-salmon resize-none"
          />
        </div>

        {state === 'error' && <p className="text-red-500 text-sm text-center">{errorMessage}</p>}

        <button
          type="submit"
          disabled={!tutteRisposte || state === 'loading'}
          className="w-full py-4 rounded-2xl bg-salmon text-white font-medium text-sm tracking-wide disabled:opacity-40"
        >
          {state === 'loading' ? 'Invio...' : 'Conferma la presenza 🥂'}
        </button>
      </form>
    </SectionWrapper>
  )
}
