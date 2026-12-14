'use client'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { Guest, Nucleo } from '@/types'
import type { Presa } from '@/lib/useTrascina'
import { CardPersona } from '@/components/tavoli/DaSistemare'
import { cn } from '@/lib/utils'

type Inizia = (e: ReactPointerEvent, p: Presa) => void

/** Card di una persona da trascinare; il tocco (o Invio) apre «Sposta in…». */
export function CardTrascinabile({ g, inizia, onPersona }: { g: Guest; inizia: Inizia; onPersona: (id: string) => void }) {
  return (
    <button
      type="button"
      onPointerDown={e => inizia(e, { tipo: 'persona', id: g.id })}
      onClick={() => onPersona(g.id)}
      data-ospite={g.id}
      aria-label={`${g.nome} ${g.cognome}, sposta`}
      className="w-full touch-manipulation [-webkit-touch-callout:none] select-none cursor-grab rounded-lg"
    >
      <CardPersona g={g} />
    </button>
  )
}

function Card({ ospiti, inizia, onPersona, vuoto, ferme }: { ospiti: Guest[]; inizia: Inizia; onPersona: (id: string) => void; vuoto: string; ferme?: boolean }) {
  if (ospiti.length === 0) return <p className="text-[13px] text-[#78695F] m-1">{vuoto}</p>
  return (
    <ul className="flex flex-col gap-1.5">
      {ospiti.map(g => <li key={g.id}>{ferme ? <CardPersona g={g} /> : <CardTrascinabile g={g} inizia={inizia} onPersona={onPersona} />}</li>)}
    </ul>
  )
}

export function SenzaNucleo({ ospiti, sopra, inizia, onPersona }: { ospiti: Guest[]; sopra: string | null; inizia: Inizia; onPersona: (id: string) => void }) {
  return (
    <section
      data-drop="nucleo:"
      aria-label="Senza nucleo"
      className={cn('rounded-xl p-3 border-2 border-dashed transition-colors', sopra === 'nucleo:' ? 'border-[#AD5138] bg-[#F7EBE4]' : 'border-transparent bg-[#F0EDE6]')}
    >
      <h2 className="font-serif text-[17px] font-semibold flex items-baseline justify-between mb-2">
        Senza nucleo <span className="font-sans text-sm text-[#78695F] tabular-nums">{ospiti.length}</span>
      </h2>
      <div className="max-h-[60vh] overflow-y-auto">
        <Card ospiti={ospiti} inizia={inizia} onPersona={onPersona} vuoto="Tutti hanno un nucleo." />
      </div>
    </section>
  )
}

interface Props {
  nucleo: Nucleo
  membri: Guest[]
  persone: number
  sopra: string | null
  eliminabile: boolean
  inizia: Inizia
  onPersona: (id: string) => void
  onRinomina: (nome: string) => void
  onElimina: () => void
}

export function RiquadroNucleo({ nucleo, membri, persone, sopra, eliminabile, inizia, onPersona, onRinomina, onElimina }: Props) {
  // il riquadro provvisorio di un nucleo appena creato resta fermo finché Airtable non risponde
  const provvisorio = nucleo.id.startsWith('nuovo-')
  const drop = provvisorio ? undefined : `nucleo:${nucleo.id}`
  const salvaNome = (input: HTMLInputElement) => {
    const nome = input.value.trim()
    if (!nome) input.value = nucleo.cognome_riferimento
    else if (nome !== nucleo.cognome_riferimento) onRinomina(nome)
  }
  return (
    <section
      data-drop={drop}
      aria-label={`Nucleo ${nucleo.cognome_riferimento}`}
      className={cn('rounded-xl p-3 border-2 transition-colors min-w-0', drop && sopra === drop ? 'border-[#AD5138] bg-[#F7EBE4]' : 'border-[#ece8e0] bg-white')}
    >
      <header className="flex items-center gap-2 mb-2">
        <input
          key={nucleo.id + nucleo.cognome_riferimento}
          defaultValue={nucleo.cognome_riferimento}
          aria-label="Nome del nucleo"
          disabled={provvisorio}
          onBlur={e => salvaNome(e.currentTarget)}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
          className="flex-1 min-w-0 font-serif text-[17px] font-semibold bg-transparent rounded-md px-1 hover:bg-[#F0EDE6]"
        />
        <span className="text-sm text-[#78695F] tabular-nums whitespace-nowrap">{persone} {persone === 1 ? 'persona' : 'persone'}</span>
      </header>
      {nucleo.invitato && <p className="mb-2 text-xs font-medium text-[#97513D]"><span className="px-1.5 py-0.5 rounded bg-[#F7EBE4]">invito inviato</span></p>}
      <Card ospiti={membri} inizia={inizia} onPersona={onPersona} vuoto="Trascina qui le persone" ferme={provvisorio} />
      {eliminabile && (
        <button type="button" onClick={onElimina} className="mt-1 text-[13px] text-[#78695F] underline py-2">Elimina nucleo</button>
      )}
    </section>
  )
}

export function NuovoNucleo({ sopra }: { sopra: string | null }) {
  return (
    <section
      data-drop="nuovo"
      aria-label="Nuovo nucleo"
      className={cn('grid place-items-center min-h-[120px] rounded-xl p-3 border-2 border-dashed text-center text-[13px] text-[#78695F] transition-colors',
        sopra === 'nuovo' ? 'border-[#AD5138] bg-[#F7EBE4]' : 'border-[#d9d2c5]')}
    >
      <p>Trascina qui una persona<br />per creare un nuovo nucleo</p>
    </section>
  )
}
