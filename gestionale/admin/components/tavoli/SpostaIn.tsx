'use client'
import { Modal } from '@/components/ui/Modal'
import type { Guest, Tavolo } from '@/types'
import { occupati, tavoloDi } from '@/lib/tavoli'
import { cn } from '@/lib/utils'

interface Props {
  ospite: Guest | null
  tavoli: Tavolo[]
  ospiti: Guest[]
  onClose: () => void
  onScegli: (tavoloId: string | null) => void
}

/** Alternativa al trascinamento: tocco su una persona o Invio da tastiera. */
export function SpostaIn({ ospite, tavoli, ospiti, onClose, onScegli }: Props) {
  const attuale = ospite ? tavoloDi(ospite) : null
  const voce = 'w-full flex items-center justify-between gap-3 min-h-[44px] px-3 rounded-lg border text-left text-sm'
  return (
    <Modal open={ospite !== null} onClose={onClose} title={ospite ? `Sposta ${ospite.nome} ${ospite.cognome}` : ''} size="sm">
      <ul className="flex flex-col gap-1.5">
        <li>
          <button type="button" disabled={!attuale} onClick={() => onScegli(null)}
            className={cn(voce, 'border-[#ece8e0] bg-[#F0EDE6] disabled:opacity-50')}>
            Da sistemare {!attuale && <small className="text-[#78695F]">qui ora</small>}
          </button>
        </li>
        {tavoli.map(t => {
          const n = occupati(t.id, ospiti)
          return (
            <li key={t.id}>
              <button type="button" disabled={attuale === t.id} onClick={() => onScegli(t.id)}
                className={cn(voce, 'border-[#ece8e0] bg-white disabled:opacity-50')}>
                <span className="font-medium">{t.nome}</span>
                <span className={cn('tabular-nums font-semibold', n > t.capienza ? 'text-[#B3261E]' : n === t.capienza ? 'text-[#5E7B5A]' : 'text-[#78695F]')}>
                  {attuale === t.id ? 'qui ora · ' : ''}{n}/{t.capienza}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
