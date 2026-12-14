'use client'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { WarningIcon as Warning } from '@phosphor-icons/react'
import type { Guest, Tavolo } from '@/types'
import { larghezzaSala, misura, occupati, persone, posizioni, sedie, seduti, type Avvisi } from '@/lib/tavoli'
import type { Presa } from '@/lib/useTrascina'
import { cn } from '@/lib/utils'

export const iniziali = (g: Guest) =>
  ((g.nome[0] ?? '') + (g.cognome.replace(/^D'/i, '')[0] ?? '')).toUpperCase()

const AMBRA = '#A86A12'
const ROSSO = '#B3261E'

export function motivoAvviso(g: Guest, a: Avvisi): string | null {
  if (a.declinatiSeduti.has(g.id)) return 'ha declinato: toglilo dal tavolo'
  if (a.piuTavoli.has(g.id)) return 'in Airtable è collegato a più tavoli'
  return null
}

interface SediaProps {
  g: Guest | null
  extra?: boolean
  diviso?: boolean
  oltre?: boolean
  avviso?: string | null
  className?: string
}

/** Sedia: iniziali della persona, vuota tratteggiata, +1 per i posti in più della stessa persona. */
export function Sedia({ g, extra, diviso, oltre, avviso, className }: SediaProps) {
  const anello = oltre ? ROSSO : diviso ? AMBRA : null
  if (!g) return <span className={cn('block w-[26px] h-[26px] rounded-full border-[1.5px] border-dashed border-[#D8D1C5]', className)} />
  return (
    <span
      className={cn(
        'relative grid place-items-center w-[26px] h-[26px] rounded-full text-[11px] font-semibold border-2 border-white',
        g.rsvp_status === 'in_attesa' ? 'bg-[#ECE8E0] text-[#78695F]' : 'bg-[#F7EBE4] text-[#AD5138]',
        g.rsvp_status === 'declinato' && 'line-through opacity-60',
        className,
      )}
      style={anello ? { boxShadow: `0 0 0 2px ${anello}` } : undefined}
    >
      {extra ? '+1' : iniziali(g)}
      {g.allergie && !extra && <i className="absolute -right-[3px] -top-[3px] w-[9px] h-[9px] rounded-full bg-[#AD5138] border-[1.5px] border-white" />}
      {avviso && !extra && <Warning aria-hidden="true" weight="fill" size={12} className="absolute -left-[4px] -bottom-[4px] text-[#B3261E] bg-white rounded-full" />}
    </span>
  )
}

interface Props {
  tavoli: Tavolo[]
  ospiti: Guest[]
  avvisi: Avvisi
  selezionato: string | null
  sopra: string | null
  salaRef: RefObject<HTMLDivElement>
  inizia: (e: ReactPointerEvent, p: Presa) => void
  onPersona: (id: string) => void
  onTavolo: (id: string) => void
}

export function Pianta({ tavoli, ospiti, avvisi, selezionato, sopra, salaRef, inizia, onPersona, onTavolo }: Props) {
  const dove = posizioni(tavoli)
  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-[#ece8e0]">
        <div
          ref={salaRef}
          className="relative aspect-[16/10] bg-white"
          style={{ minWidth: larghezzaSala(tavoli.length), backgroundImage: 'radial-gradient(circle, #E2DCD1 1px, transparent 1.2px)', backgroundSize: '22px 22px' }}
        >
          {tavoli.length === 0 && (
            <p className="absolute inset-0 grid place-items-center text-sm text-[#78695F]">Nessun tavolo: crea il primo con «+ Tavolo».</p>
          )}
          {tavoli.map(t => {
            const pos = dove[t.id]
            const chi = seduti(t.id, ospiti)
            // ogni persona occupa persone(g) sedie; chi ha declinato ne tiene una finché non lo si toglie
            const posti = chi.flatMap(g => g.rsvp_status === 'declinato' ? [{ g, extra: false }] : Array.from({ length: persone(g) }, (_, k) => ({ g, extra: k > 0 })))
            const n = occupati(t.id, ospiti)
            const { w, h } = misura(t.forma, Math.max(t.capienza, posti.length))
            const chiave = `tavolo:${t.id}`
            return (
              <div
                key={t.id}
                data-drop={chiave}
                // presa e clic stanno sul riquadro: globals.css toglie il transform ai bottoni in hover e quello centrale scapperebbe dal puntatore
                // (ponytail: rounded-[50%] e non rounded-full sui bottoni, che .page-content button.rounded-full appiattisce)
                onPointerDown={e => inizia(e, { tipo: 'tavolo', id: t.id })}
                onClick={() => onTavolo(t.id)}
                className={cn('absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-transparent transition-colors touch-manipulation [-webkit-touch-callout:none] select-none cursor-move',
                  sopra === chiave && 'border-[#AD5138] bg-[#F7EBE4]/50')}
                style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: w + 72, height: h + 72 }}
              >
                <button
                  type="button"
                  aria-label={`${t.nome}, ${n} su ${t.capienza} posti`}
                  className={cn('absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center bg-[#F0EDE6] border-[1.5px] pointer-events-none',
                    t.forma === 'tondo' ? 'rounded-[50%]' : 'rounded-[10px]',
                    n > t.capienza ? 'border-[#B3261E]' : 'border-[#E2DCD1]',
                    selezionato === t.id && 'outline outline-2 outline-offset-[3px] outline-[#AD5138]')}
                  style={{ width: w, height: h }}
                >
                  <b className="font-serif text-sm font-semibold leading-tight px-2 truncate max-w-full">{t.nome}</b>
                  <span className={cn('text-[13px] font-semibold tabular-nums', n > t.capienza ? 'text-[#B3261E]' : n === t.capienza ? 'text-[#5E7B5A]' : 'text-[#78695F]')}>
                    {n}/{t.capienza}
                  </span>
                </button>
                {sedie(t.forma, t.capienza, posti.length).map((s, i) => {
                  const p = posti[i]
                  const stile = { transform: `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)` }
                  if (!p) return <span key={i} aria-hidden="true" className="absolute left-1/2 top-1/2 -ml-[13px] -mt-[13px]" style={stile}><Sedia g={null} /></span>
                  const avviso = motivoAvviso(p.g, avvisi)
                  return (
                    <button
                      key={i}
                      type="button"
                      onPointerDown={e => { e.stopPropagation(); inizia(e, { tipo: 'persona', id: p.g.id }) }}
                      onClick={e => { e.stopPropagation(); onPersona(p.g.id) }}
                      title={`${p.g.nome} ${p.g.cognome}${p.g.allergie ? ` · ${p.g.allergie}` : ''}${avviso ? ` · ${avviso}` : ''}`}
                      aria-label={`${p.g.nome} ${p.g.cognome}${p.extra ? ', posto in più' : ''}, sposta`}
                      className="absolute left-1/2 top-1/2 -ml-[13px] -mt-[13px] touch-manipulation [-webkit-touch-callout:none] select-none cursor-grab rounded-[50%]"
                      style={stile}
                    >
                      <Sedia g={p.g} extra={p.extra} diviso={avvisi.ospitiDivisi.has(p.g.id)} oltre={s.oltre} avviso={avviso} />
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-[13px] text-[#78695F]" aria-label="Legenda">
        <span className="flex items-center gap-1.5"><Sedia g={LEGENDA} />confermato</span>
        <span className="flex items-center gap-1.5"><Sedia g={{ ...LEGENDA, rsvp_status: 'in_attesa' }} />in attesa</span>
        <span className="flex items-center gap-1.5"><Sedia g={{ ...LEGENDA, allergie: 'sì' }} />allergie</span>
        <span className="flex items-center gap-1.5"><Sedia g={LEGENDA} diviso />famiglia divisa</span>
        <span className="flex items-center gap-1.5"><Sedia g={LEGENDA} oltre />oltre i posti</span>
        <span className="flex items-center gap-1.5"><Sedia g={null} />posto libero</span>
      </div>
    </div>
  )
}

const LEGENDA: Guest = {
  id: 'legenda', nome: 'A', cognome: 'B', gruppo: 'altro', rsvp_status: 'confermato', n_persone: 1,
  allergie: null, note: null, rsvp_link_ids: [], nucleo_ids: [], tavolo_ids: [],
}
