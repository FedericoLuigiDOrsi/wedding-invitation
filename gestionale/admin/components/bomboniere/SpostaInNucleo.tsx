'use client'
import { Modal } from '@/components/ui/Modal'
import type { Guest, Nucleo } from '@/types'
import { nucleoDi, personeNucleo } from '@/lib/nuclei'
import { cn } from '@/lib/utils'

interface Props {
  ospite: Guest | null
  nuclei: Nucleo[]
  ospiti: Guest[]
  onClose: () => void
  /** id del nucleo, null = senza nucleo, 'nuovo' = nucleo nuovo */
  onScegli: (dest: string | null) => void
}

/** Alternativa al trascinamento: tocco su una persona o Invio da tastiera. */
export function SpostaInNucleo({ ospite, nuclei, ospiti, onClose, onScegli }: Props) {
  const id = ospite ? nucleoDi(ospite) : null
  const attuale = id && nuclei.some(n => n.id === id) ? id : null
  const voce = 'w-full flex items-center justify-between gap-3 min-h-[44px] px-3 rounded-lg border border-[#ece8e0] text-left text-sm disabled:opacity-50'
  return (
    <Modal open={ospite !== null} onClose={onClose} title={ospite ? `Sposta ${ospite.nome} ${ospite.cognome}` : ''} size="sm">
      <ul className="flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto">
        <li>
          <button type="button" disabled={!attuale} onClick={() => onScegli(null)} className={cn(voce, 'bg-[#F0EDE6]')}>
            Senza nucleo {!attuale && <small className="text-[#78695F]">qui ora</small>}
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onScegli('nuovo')} className={cn(voce, 'border-dashed bg-white')}>Nuovo nucleo</button>
        </li>
        {nuclei.filter(n => !n.id.startsWith('nuovo-')).map(n => {
          const p = personeNucleo(n.id, ospiti)
          return (
            <li key={n.id}>
              <button type="button" disabled={attuale === n.id} onClick={() => onScegli(n.id)} className={cn(voce, 'bg-white')}>
                <span className="font-medium min-w-0 truncate">{n.cognome_riferimento}</span>
                <span className="text-[#78695F] whitespace-nowrap">
                  {attuale === n.id ? 'qui ora · ' : ''}{n.invitato ? 'invito inviato · ' : ''}{p} {p === 1 ? 'persona' : 'persone'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
