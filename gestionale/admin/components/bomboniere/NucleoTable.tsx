'use client'
import { UsersThreeIcon } from '@phosphor-icons/react'
import type { Nucleo } from '@/types'
import { PencilSimpleIcon as Pencil, TrashIcon as Trash2 } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

interface NucleoTableProps {
  nuclei: Nucleo[]
  onEdit: (n: Nucleo) => void
  onDelete: (id: string) => void
}

export function NucleoTable({ nuclei, onEdit, onDelete }: NucleoTableProps) {
  const reduced = useReducedMotion()

  if (nuclei.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-12 h-12 rounded-full bg-[#F7EBE4] flex items-center justify-center mb-3">
          <span className="text-2xl">🎁</span>
        </div>
        <p className="text-sm font-medium text-[#7A4A3A]">Nessun nucleo aggiunto</p>
        <p className="text-xs text-[#78695F] mt-1">Aggiungi il primo nucleo familiare</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <AnimatePresence mode="popLayout">
        {nuclei.map((n, i) => (
          <motion.div
            key={n.id}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2, delay: Math.min(i * 0.04, 0.32) }}
          >
          <div
            className="bg-white rounded-2xl border border-[#ece8e0]  p-4 flex items-center gap-3"
          >
          <div className="w-9 h-9 rounded-full bg-[#F7EBE4] flex items-center justify-center flex-shrink-0">
            <UsersThreeIcon aria-hidden="true" size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-[#2a1f1a] text-sm">
              Fam. {n.cognome_riferimento}
            </p>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="text-xs text-[#78695F]">{n.persone || n.n_componenti} persone</span>
              <span className="text-[#ece8e0]">·</span>
              <span className="text-xs font-semibold text-[#AD5138]">
                {n.n_bomboniere} bomboniere
              </span>
              {n.tipo_bomboniera && (
                <>
                  <span className="text-[#ece8e0]">·</span>
                  <span className="text-xs text-[#78695F] truncate max-w-[120px]">
                    {n.tipo_bomboniera}
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="flex gap-1 flex-shrink-0">
            <button
              aria-label="Modifica nucleo"
              onClick={() => onEdit(n)}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#78695F] hover:text-[#AD5138] hover:bg-[#F7EBE4] transition-colors"
            >
              <Pencil aria-hidden="true" size={15} />
            </button>
            <button
              aria-label={n.invitato ? 'Nucleo già invitato: non si può eliminare' : 'Elimina nucleo'}
              title={n.invitato ? 'Ha già ricevuto l\'invito o ha risposto: non si può eliminare' : undefined}
              disabled={n.invitato}
              onClick={() => onDelete(n.id)}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-[#78695F] hover:text-[#994C42] hover:bg-[#F8EFED] transition-colors disabled:opacity-30 disabled:pointer-events-none"
            >
              <Trash2 aria-hidden="true" size={15} />
            </button>
          </div>
          </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
