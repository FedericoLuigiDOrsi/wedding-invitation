'use client'
import { UsersThreeIcon } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { PencilSimpleIcon as Pencil, TrashIcon as Trash2 } from '@phosphor-icons/react'
import type { Guest, Tavolo, RsvpStatus } from '@/types'
import { InlineEdit } from '@/components/ui/InlineEdit'

interface GuestTableProps {
  filtered?: boolean
  guests: Guest[]
  tavoli: Tavolo[]
  isRsvpUrgent: boolean
  onEdit: (g: Guest) => void
  onDelete: (id: string) => void
  onToggleRsvp?: (id: string, newStatus: RsvpStatus) => void
  onUpdateTavolo: (id: string, tavoloId: string) => Promise<void>
}

const RSVP_CONFIG: Record<RsvpStatus, { label: string; className: string; dot: string }> = {
  confermato: { label: 'Confermato', className: 'bg-[#F0F3ED] text-[#496248] border border-green-100', dot: 'bg-[#F0F3ED]0' },
  declinato:  { label: 'Declinato',  className: 'bg-[#F8EFED] text-[#994C42] border border-red-100',     dot: 'bg-red-400' },
  in_attesa:  { label: 'In attesa',  className: 'bg-[#F8F3E9] text-[#806330] border border-amber-100', dot: 'bg-amber-400 ' },
}

const GRUPPO_COLORS: Record<string, string> = {
  "famiglia Cognome": 'text-[#5F704F] bg-[#f0f4ea]',
  'famiglia Cognome':  'text-[#5F704F] bg-[#f0f4ea]',
  amici:    'text-[#7A4A3A] bg-[#f5ede8]',
  lavoro:   'text-[#6b7aab] bg-[#eef0f8]',
  altro:    'text-[#78695F] bg-[#f5f0e8]',
}

const AVATAR_BG: Record<string, string> = {
  "famiglia Cognome": 'bg-[#f0f4ea] text-[#5F704F]',
  'famiglia Cognome':  'bg-[#f0f4ea] text-[#5F704F]',
  amici:    'bg-[#F7EBE4] text-[#AD5138]',
  lavoro:   'bg-[#eef0f8] text-[#6b7aab]',
  altro:    'bg-[#f5f0e8] text-[#78695F]',
}

const SWIPE_THRESHOLD = 64
const SWIPE_REVEAL    = 72

interface SwipeableCardProps {
  children: React.ReactNode
  onDelete: () => void
}

function SwipeableCard({ children, onDelete }: SwipeableCardProps) {
  const startX = useRef(0)
  const [offset, setOffset] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const dragging = useRef(false)

  function onTouchStart(e: React.TouchEvent) {
    startX.current = e.touches[0].clientX
    dragging.current = true
  }

  function onTouchMove(e: React.TouchEvent) {
    if (!dragging.current) return
    const dx = startX.current - e.touches[0].clientX
    if (dx > 0) {
      setOffset(Math.min(dx, SWIPE_REVEAL + 8))
    } else if (revealed) {
      setOffset(Math.max(SWIPE_REVEAL + dx, 0))
    }
  }

  function onTouchEnd() {
    dragging.current = false
    if (offset > SWIPE_THRESHOLD) {
      setOffset(SWIPE_REVEAL)
      setRevealed(true)
    } else {
      setOffset(0)
      setRevealed(false)
    }
  }

  function reset() {
    setOffset(0)
    setRevealed(false)
  }

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Delete panel revealed on swipe */}
      <div aria-hidden={!revealed} className={cn("absolute right-0 top-0 bottom-0 w-[72px] bg-[#F8EFED]0 flex items-center justify-center rounded-r-2xl", offset === 0 && "invisible")}>
        <button
          tabIndex={revealed ? 0 : -1}
          onClick={() => { reset(); onDelete() }}
          className="flex flex-col items-center gap-1 text-white  transition-transform"
        >
          <Trash2 aria-hidden="true" size={18} />
          <span className="text-[11px] font-semibold uppercase tracking-wide">Elimina</span>
        </button>
      </div>

      {/* Swipeable card */}
      <div
        style={{
          transform: `translateX(-${offset}px)`,
          transition: dragging.current ? 'none' : 'transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)',
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={revealed ? reset : undefined}
      >
        {children}
      </div>
    </div>
  )
}

export function GuestTable({ filtered, guests, tavoli, isRsvpUrgent, onEdit, onDelete, onToggleRsvp, onUpdateTavolo }: GuestTableProps) {
  const reduced = useReducedMotion()

  if (guests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in-up">
        <div className="w-14 h-14 rounded-2xl bg-[#F7EBE4] flex items-center justify-center mb-3 shadow-sm">
          <UsersThreeIcon aria-hidden="true" size={26} />
        </div>
        <p className="text-sm font-medium text-[#7A4A3A]">Nessun ospite trovato</p>
        <p className="text-xs text-[#78695F] mt-1">{filtered ? 'Modifica la ricerca o scegli un altro filtro.' : 'Usa Aggiungi per creare il primo invitato.'}</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <AnimatePresence mode="popLayout">
        {guests.map((g, i) => {
          const rsvpCfg = RSVP_CONFIG[g.rsvp_status]

          return (
            <motion.div
              key={g.id}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2, delay: Math.min(i * 0.04, 0.32) }}
            >
            <SwipeableCard onDelete={() => onDelete(g.id)}>
            <div
              className="group bg-white rounded-2xl border border-[#ece8e0]  p-4 flex items-center gap-3 transition-all duration-200   hover:border-[#AD5138]/20"
            >
              {/* Avatar */}
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-sm font-bold transition-transform duration-200 group-hover:scale-105 ${AVATAR_BG[g.gruppo] ?? AVATAR_BG.altro}`}>
                {g.nome.charAt(0)}{g.cognome.charAt(0)}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[#2a1f1a] text-sm truncate">
                  {g.cognome} {g.nome}
                </p>
                {isRsvpUrgent && g.rsvp_status === 'in_attesa' && (
                  <p className="text-[11px] text-amber-500 mt-0.5">RSVP non pervenuto</p>
                )}
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  {/* Clickable RSVP badge */}
                  {onToggleRsvp ? (
                    <select aria-label={`Risposta di ${g.nome} ${g.cognome}`} value={g.rsvp_status} onChange={e => onToggleRsvp(g.id, e.target.value as RsvpStatus)} className={cn('text-xs min-h-9 rounded-lg px-2 font-medium cursor-pointer', rsvpCfg.className)}>
                      <option value="in_attesa">In attesa</option><option value="confermato">Confermato</option><option value="declinato">Declinato</option>
                    </select>
                  ) : (
                    <span className={cn('inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full font-medium', rsvpCfg.className)}>
                      <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', rsvpCfg.dot)} />
                      {rsvpCfg.label}
                    </span>
                  )}
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${GRUPPO_COLORS[g.gruppo] || GRUPPO_COLORS.altro}`}>
                    {g.gruppo}
                  </span>
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-medium bg-[#f0f4ea] text-[#5F704F]">
                    {g.n_persone} {g.n_persone === 1 ? 'persona' : 'persone'}
                  </span>
                  {g.allergie && (
                    <span className="text-xs text-[#806330] bg-[#F8F3E9] border border-amber-100 px-1.5 py-0.5 rounded-full font-medium">
                      allergie
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-xs text-[#78695F] mt-0.5">
                  <span>Tavolo:</span>
                  <InlineEdit
                    value={g.tavolo_ids?.[0] ?? ''}
                    displayValue={tavoli.find(t => t.id === g.tavolo_ids?.[0])?.nome ?? 'Nessuno'}
                    onSave={tavoloId => onUpdateTavolo(g.id, tavoloId)}
                    type="select"
                    options={[
                      { value: '', label: 'Nessuno' },
                      ...tavoli.map(t => ({ value: t.id, label: t.nome })),
                    ]}
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-1 flex-shrink-0 md:opacity-70 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150">
                <button
                  onClick={() => onEdit(g)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-[#78695F] hover:text-[#AD5138] hover:bg-[#F7EBE4] transition-all "
                  aria-label="Modifica"
                >
                  <Pencil aria-hidden="true" size={14} />
                </button>
                <button
                  onClick={() => onDelete(g.id)}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-[#78695F] hover:text-[#994C42] hover:bg-[#F8EFED] transition-all "
                  aria-label="Elimina"
                >
                  <Trash2 aria-hidden="true" size={14} />
                </button>
              </div>
            </div>
            </SwipeableCard>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
