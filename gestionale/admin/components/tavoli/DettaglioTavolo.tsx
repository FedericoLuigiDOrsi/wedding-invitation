'use client'
import { useState } from 'react'
import { MinusIcon as Minus, PlusIcon as Plus, XIcon as X } from '@phosphor-icons/react'
import { Modal } from '@/components/ui/Modal'
import type { FormaTavolo, Guest, Tavolo } from '@/types'
import { cn } from '@/lib/utils'

interface Props {
  tavolo: Tavolo | null
  seduti: Guest[]
  onRinomina: (nome: string) => void
  onPosti: (capienza: number) => void
  onForma: (forma: FormaTavolo) => void
  onTogli: (ospiteId: string) => void
  onElimina: () => void
}

export function DettaglioTavolo({ tavolo, seduti, onRinomina, onPosti, onForma, onTogli, onElimina }: Props) {
  const [conferma, setConferma] = useState(false)
  if (!tavolo) {
    return (
      <div className="rounded-xl border border-[#ece8e0] bg-white p-3 text-[13px] text-[#78695F]">
        Tocca un tavolo per vedere chi c’è e cambiarne nome, posti e forma.
      </div>
    )
  }
  const bottone = 'min-w-[44px] min-h-[44px] px-3 rounded-lg border border-[#ece8e0] bg-[#F8F6F1] text-sm'
  const salvaNome = (valore: string) => {
    const nome = valore.trim()
    if (nome && nome !== tavolo.nome) onRinomina(nome)
  }
  return (
    <div className="rounded-xl border border-[#ece8e0] bg-white p-3">
      <input
        key={tavolo.id + tavolo.nome}
        defaultValue={tavolo.nome}
        aria-label="Nome del tavolo"
        onBlur={e => salvaNome(e.currentTarget.value)}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
        className="w-full font-serif text-[17px] font-semibold bg-transparent rounded-md px-1 hover:bg-[#F0EDE6]"
      />
      <div className="flex items-center gap-1.5 mt-2">
        <span className="flex-1 text-sm text-[#78695F]">Posti</span>
        <button type="button" aria-label="Un posto in meno" disabled={tavolo.capienza <= 1} onClick={() => onPosti(tavolo.capienza - 1)} className={cn(bottone, 'disabled:opacity-40')}><Minus aria-hidden="true" size={14} /></button>
        <b className="w-8 text-center tabular-nums">{tavolo.capienza}</b>
        <button type="button" aria-label="Un posto in più" onClick={() => onPosti(tavolo.capienza + 1)} className={bottone}><Plus aria-hidden="true" size={14} /></button>
      </div>
      <div className="flex items-center gap-1.5 mt-2" role="group" aria-label="Forma">
        <span className="flex-1 text-sm text-[#78695F]">Forma</span>
        {(['tondo', 'rettangolare'] as const).map(f => (
          <button key={f} type="button" aria-pressed={tavolo.forma === f} onClick={() => onForma(f)}
            className={cn(bottone, tavolo.forma === f && 'border-[#AD5138] text-[#AD5138] font-semibold')}>
            {f === 'tondo' ? 'Tondo' : 'Rettangolare'}
          </button>
        ))}
      </div>
      <ul className="mt-3 text-sm">
        {seduti.length === 0 && <li className="py-1 text-[13px] text-[#78695F]">Nessuno seduto.</li>}
        {seduti.map(g => (
          <li key={g.id} className="flex items-center gap-2 py-1 border-t border-[#ece8e0]">
            <span className={cn('flex-1 min-w-0 truncate', g.rsvp_status === 'declinato' && 'line-through text-[#78695F]')}>
              {g.nome} {g.cognome}
              {g.rsvp_status === 'in_attesa' && <span className="text-[#78695F]"> (in attesa)</span>}
              {g.rsvp_status === 'declinato' && <span className="text-[#B3261E] no-underline"> (ha declinato)</span>}
            </span>
            {g.allergie && <span className="text-[11px] px-1.5 rounded bg-[#F7EBE4] text-[#97513D] max-w-[90px] truncate">{g.allergie}</span>}
            <button type="button" aria-label={`Togli ${g.nome} ${g.cognome} dal tavolo`} onClick={() => onTogli(g.id)}
              className="grid place-items-center min-w-[36px] min-h-[36px] rounded-md text-[#78695F] hover:bg-[#F0EDE6]"><X aria-hidden="true" size={14} /></button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setConferma(true)} className="mt-2 text-[13px] text-[#78695F] underline py-2">Elimina tavolo</button>
      <Modal open={conferma} onClose={() => setConferma(false)} title={`Eliminare ${tavolo.nome}?`} size="sm">
        <p className="text-sm text-[#2a1f1a]">
          {seduti.length === 0 ? 'Il tavolo è vuoto.' : `Le ${seduti.length} persone sedute tornano da sistemare.`}
        </p>
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" onClick={() => setConferma(false)} className="min-h-[44px] px-4 rounded-lg border border-[#ece8e0]">Annulla</button>
          <button type="button" onClick={() => { setConferma(false); onElimina() }} className="min-h-[44px] px-4 rounded-lg bg-[#B3261E] text-white font-semibold">Elimina</button>
        </div>
      </Modal>
    </div>
  )
}
