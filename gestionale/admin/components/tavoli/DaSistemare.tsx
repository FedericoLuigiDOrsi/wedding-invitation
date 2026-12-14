'use client'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Guest, Nucleo } from '@/types'
import type { Presa } from '@/lib/useTrascina'
import { cn } from '@/lib/utils'
import { iniziali } from './Pianta'

/** Card di una persona: usata nella colonna e come fantasma durante il trascinamento. */
export function CardPersona({ g, sotto, className }: { g: Guest; sotto?: string | null; className?: string }) {
  const attesa = g.rsvp_status === 'in_attesa'
  return (
    <span className={cn('flex items-center gap-2 w-full bg-white border border-[#ece8e0] rounded-lg px-2 py-1.5 text-sm text-left', attesa && 'opacity-70', className)}>
      <span className={cn('grid place-items-center w-[26px] h-[26px] rounded-full text-[11px] font-semibold flex-none',
        attesa ? 'bg-[#ECE8E0] text-[#78695F]' : 'bg-[#F7EBE4] text-[#AD5138]')}>{iniziali(g)}</span>
      <span className="flex-1 min-w-0 truncate text-[#2a1f1a]">{g.nome} {g.cognome}</span>
      {g.allergie && <span className="text-[11px] px-1.5 rounded bg-[#F7EBE4] text-[#97513D] whitespace-nowrap max-w-[90px] truncate">{g.allergie}</span>}
      {(attesa || sotto) && <small className="text-xs text-[#78695F] whitespace-nowrap max-w-[110px] truncate">{attesa ? 'in attesa' : sotto}</small>}
    </span>
  )
}

interface Props {
  ospiti: Guest[]
  nuclei: Nucleo[]
  sopra: string | null
  inizia: (e: ReactPointerEvent, p: Presa) => void
  onPersona: (id: string) => void
}

export function DaSistemare({ ospiti, nuclei, sopra, inizia, onPersona }: Props) {
  const nomeNucleo = (g: Guest) => nuclei.find(n => n.id === g.nucleo_ids?.[0])?.cognome_riferimento ?? null
  return (
    <section
      data-drop="tavolo:"
      aria-label="Da sistemare"
      className={cn('rounded-xl p-3 border-2 border-dashed transition-colors', sopra === 'tavolo:' ? 'border-[#AD5138] bg-[#F7EBE4]' : 'border-transparent bg-[#F0EDE6]')}
    >
      <h2 className="font-serif text-[17px] font-semibold flex items-baseline justify-between mb-2">
        Da sistemare <span className="font-sans text-sm text-[#78695F] tabular-nums">{ospiti.length}</span>
      </h2>
      {ospiti.length === 0
        ? <p className="text-[13px] text-[#78695F] m-1">Tutti hanno un tavolo.</p>
        : (
          <ul className="flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto">
            {ospiti.map(g => (
              <li key={g.id}>
                <button
                  type="button"
                  onPointerDown={e => inizia(e, { tipo: 'persona', id: g.id })}
                  onClick={() => onPersona(g.id)}
                  aria-label={`${g.nome} ${g.cognome}, sposta`}
                  className="w-full touch-manipulation [-webkit-touch-callout:none] select-none cursor-grab rounded-lg"
                >
                  <CardPersona g={g} sotto={nomeNucleo(g)} />
                </button>
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}
