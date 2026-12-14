'use client'
import { useState } from 'react'
import { SectionWrapper } from '@/components/ui/SectionWrapper'
import type { RsvpPayload } from '@/types'

type FormState = 'idle' | 'loading' | 'success' | 'error'

export function RsvpSection() {
  const [partecipa, setPartecipa] = useState<boolean | null>(null)
  const [form, setForm] = useState({ nome: '', cognome: '', n_persone: 1, allergie: '', messaggio: '' })
  const [state, setState] = useState<FormState>('idle')
  const [errorMessage, setErrorMessage] = useState('Qualcosa è andato storto. Riprova.')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (partecipa === null) return
    setState('loading')

    const payload: RsvpPayload = { ...form, partecipa }
    const res = await fetch('/api/rsvp', {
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
    return (
      <SectionWrapper id="rsvp" className="text-center">
        <div className="py-8">
          <p className="text-5xl mb-4">{partecipa ? '🥂' : '💌'}</p>
          <h2 className="font-[family-name:var(--font-script)] text-salmon text-4xl mb-3">
            {partecipa ? "Non vediamo l'ora!" : 'Ci mancherai'}
          </h2>
          <p className="font-serif italic text-moka/90">
            {partecipa
              ? `Perfetto, ${form.nome}! Ci vediamo il 22 Maggio.`
              : `Grazie per averci fatto sapere, ${form.nome}.`}
          </p>
        </div>
      </SectionWrapper>
    )
  }

  return (
    <SectionWrapper id="rsvp">
      <h2 className="font-[family-name:var(--font-script)] text-center text-salmon text-4xl mb-2">Parteciperai?</h2>
      <p className="text-center font-serif italic text-moka/90 text-sm mb-8">
        Conferma entro il 22 Marzo 2027
      </p>

      <div className="flex gap-3 mb-6">
        {[
          { value: true, label: '🥂 Sì, ci sarò!', active: partecipa === true },
          { value: false, label: '😔 Non posso', active: partecipa === false },
        ].map(({ value, label, active }) => (
          <button
            key={String(value)}
            onClick={() => setPartecipa(value)}
            className={`flex-1 py-3 rounded-2xl text-sm font-medium border transition-all ${
              active
                ? 'bg-salmon text-white border-salmon shadow-md'
                : 'bg-white border-[#ece8e0] text-moka/90'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {partecipa !== null && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="nome" className="text-xs text-moka/90 uppercase tracking-widest block mb-1">Nome</label>
              <input
                id="nome"
                value={form.nome}
                onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                required
                className="w-full px-4 py-3 rounded-xl border border-[#ece8e0] bg-white text-moka text-sm focus:outline-none focus:border-salmon"
              />
            </div>
            <div>
              <label htmlFor="cognome" className="text-xs text-moka/90 uppercase tracking-widest block mb-1">Cognome</label>
              <input
                id="cognome"
                value={form.cognome}
                onChange={e => setForm(f => ({ ...f, cognome: e.target.value }))}
                required
                className="w-full px-4 py-3 rounded-xl border border-[#ece8e0] bg-white text-moka text-sm focus:outline-none focus:border-salmon"
              />
            </div>
          </div>

          {partecipa && (
            <>
              <div>
                <label htmlFor="n-persone" className="text-xs text-moka/90 uppercase tracking-widest block mb-1">N° persone</label>
                <input
                  id="n-persone"
                  type="number"
                  min={1}
                  max={10}
                  value={form.n_persone}
                  onChange={e => setForm(f => ({ ...f, n_persone: parseInt(e.target.value) || 1 }))}
                  className="w-full px-4 py-3 rounded-xl border border-[#ece8e0] bg-white text-moka text-sm focus:outline-none focus:border-salmon"
                />
              </div>
              <div>
                <label htmlFor="allergie" className="text-xs text-moka/90 uppercase tracking-widest block mb-1">Allergie o intolleranze</label>
                <input
                  id="allergie"
                  value={form.allergie}
                  onChange={e => setForm(f => ({ ...f, allergie: e.target.value }))}
                  placeholder="es. glutine, lattosio (lascia vuoto se nessuna)"
                  className="w-full px-4 py-3 rounded-xl border border-[#ece8e0] bg-white text-moka text-sm focus:outline-none focus:border-salmon"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="messaggio" className="text-xs text-moka/90 uppercase tracking-widest block mb-1">Un messaggio per noi</label>
            <textarea
              id="messaggio"
              value={form.messaggio}
              onChange={e => setForm(f => ({ ...f, messaggio: e.target.value }))}
              rows={3}
              placeholder="(facoltativo)"
              className="w-full px-4 py-3 rounded-xl border border-[#ece8e0] bg-white text-moka text-sm focus:outline-none focus:border-salmon resize-none"
            />
          </div>

          {state === 'error' && (
            <p className="text-red-500 text-sm text-center">{errorMessage}</p>
          )}

          <button
            type="submit"
            disabled={state === 'loading'}
            className="w-full py-4 rounded-2xl bg-salmon text-white font-medium text-sm tracking-wide disabled:opacity-60"
          >
            {state === 'loading' ? 'Invio...' : partecipa ? 'Conferma la presenza 🥂' : 'Invia risposta'}
          </button>
        </form>
      )}
    </SectionWrapper>
  )
}
