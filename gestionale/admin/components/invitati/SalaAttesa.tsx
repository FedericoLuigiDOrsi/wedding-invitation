'use client'
import { useState } from 'react'
import { PhoneIcon as Phone } from '@phosphor-icons/react'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { formatDataInvio } from '@/lib/inviti'
import type { AzioneSala, RispostaAperta } from '@/lib/sala-attesa'
import type { ToastAction } from '@/hooks/useToast'

type Sala = { attesa: RispostaAperta[]; declinate: RispostaAperta[] }
type AddToast = (m: string, t?: 'success' | 'error' | 'info', o?: { duration?: number; action?: ToastAction }) => string

const OSPITI: Record<string, string> = { sposo: 'Sposo', sposa: 'Sposa', entrambi: 'entrambi' }

/** Conferme arrivate dal link aperto: entrano fra gli invitati solo con «Aggiungi agli invitati». */
export function SalaAttesa({ addToast, onAggiunti }: { addToast: AddToast; onAggiunti: () => void }) {
  const { data, refresh } = useAirtablePolling<Sala>(async () => {
    const r = await fetch('/api/sala-attesa')
    const v = await r.json()
    if (!r.ok || !Array.isArray(v.attesa)) throw new Error(v.error ?? 'Sala d\'attesa non disponibile')
    return v
  }, { interval: 30000 })
  const [inCorso, setInCorso] = useState<string | null>(null)

  async function esegui(r: RispostaAperta, azione: AzioneSala) {
    setInCorso(r.id)
    try {
      const res = await fetch('/api/sala-attesa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: r.id, azione }),
      })
      const v = await res.json().catch(() => ({}))
      if (res.status === 409) addToast('Già gestita da un\'altra scheda', 'info')
      else if (!res.ok) addToast(v.error ?? 'Operazione non riuscita, riprova', 'error')
      else if (azione === 'approva') { addToast(`${r.partecipanti.length || 1} invitati aggiunti · ${r.cognome}`, 'success'); onAggiunti() }
      else if (azione === 'scarta') addToast(`Risposta di ${r.nome} ${r.cognome} scartata`, 'success', { duration: 6000, action: { label: 'Annulla', onClick: () => esegui(r, 'ripristina') } })
      else addToast('Risposta rimessa in attesa', 'success')
    } finally {
      setInCorso(null)
      refresh()
    }
  }

  if (!data || data.attesa.length === 0) return null

  return (
    <section aria-labelledby="sala-attesa-titolo" className="mb-6 border-y border-[#e8e2d9] py-5">
      <div className="mb-3">
        <h2 id="sala-attesa-titolo" className="font-serif text-xl text-[#2a1f1a]">Sala d&rsquo;attesa · {data.attesa.length}</h2>
        <p className="text-xs text-[#78695F] mt-0.5">Conferme dal link aperto. Contano nei totali solo dopo «Aggiungi agli invitati».</p>
      </div>
      <ul className="space-y-2">
        {data.attesa.map((r) => {
          const persone = r.partecipanti.length ? r.partecipanti : [{ nome: r.nome, cognome: r.cognome, bambino: false, allergie: r.allergie }]
          const occupata = inCorso === r.id
          return (
            <li key={r.id} className="bg-white rounded-xl border border-[#ece8e0] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="font-semibold text-sm text-[#2a1f1a]">{r.cognome || r.nome} · {persone.length} {persone.length === 1 ? 'persona' : 'persone'}</p>
                <p className="text-xs text-[#78695F]">{formatDataInvio(r.data)}{r.ospiti_di && <> · ospiti di {OSPITI[r.ospiti_di]}</>}</p>
              </div>
              <ul className="mt-2 text-sm text-[#2a1f1a] space-y-0.5">
                {persone.map((p, i) => (
                  <li key={i}>
                    {p.nome} {p.cognome}
                    {p.bambino && <span className="text-[#78695F]"> · bambino</span>}
                    {p.allergie && <span className="text-[#806330]"> · {p.allergie}</span>}
                  </li>
                ))}
              </ul>
              {r.telefono && (
                <a href={`tel:${r.telefono.replace(/\s/g, '')}`} className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#AD5138] min-h-9">
                  <Phone aria-hidden="true" size={14} />{r.telefono}
                </a>
              )}
              {r.messaggio && <p className="mt-1 text-sm text-[#78695F] whitespace-pre-line">«{r.messaggio}»</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="button-primary" disabled={occupata} onClick={() => esegui(r, 'approva')}>
                  {occupata ? 'Un momento…' : 'Aggiungi agli invitati'}
                </button>
                <button type="button" className="button-secondary" disabled={occupata} onClick={() => esegui(r, 'scarta')}>Scarta</button>
              </div>
            </li>
          )
        })}
      </ul>
      {data.declinate.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-[#78695F] min-h-9 flex items-center">Hanno risposto no dal link aperto ({data.declinate.length})</summary>
          <ul className="mt-2 space-y-1 text-[#2a1f1a]">
            {data.declinate.map((r) => (
              <li key={r.id}>{r.nome} {r.cognome} <span className="text-xs text-[#78695F]">· {formatDataInvio(r.data)}</span>{r.messaggio && <span className="text-[#78695F]"> · «{r.messaggio}»</span>}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
