'use client'
import type { NucleoInvito } from '@/types'
import { riepilogo } from '@/lib/inviti'

interface RSVPWidgetProps {
  nuclei: NucleoInvito[]
  loading: boolean
}

// Stessa fonte della sezione Inviti: nuclei con link personale (sposi esclusi), persone dalla risposta del nucleo
export function RSVPWidget({ nuclei, loading }: RSVPWidgetProps) {
  const t = riepilogo(nuclei)
  const confirmed = nuclei.filter((n) => n.risposta === 'confermato' || n.risposta === 'parziale')
  const pending = nuclei.filter((n) => n.risposta === 'in_attesa')
  const declined = nuclei.filter((n) => n.risposta === 'declinato')
  const totalPresenze = t.personeInvitate
  const confirmedPresenze = t.personeConfermate
  const pct = totalPresenze > 0 ? Math.round((confirmedPresenze / totalPresenze) * 100) : 0

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-[#ece8e0] p-5 ">
        <div className="skeleton h-4 w-24 mb-4" />
        <div className="skeleton h-10 w-16 mb-3" />
        <div className="skeleton h-3 w-full" />
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-[#ece8e0] p-5  animate-fade-in stagger-1">
      <div className="flex items-start justify-between mb-4">
        <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#78695F]">
          Invitati · RSVP
        </p>
        <span className="text-xs font-semibold text-[#AD5138] bg-[#F7EBE4] px-2 py-0.5 rounded-full">
          {pct}% confermati
        </span>
      </div>

      {/* Main stat */}
      <div className="flex items-baseline gap-1.5 mb-4">
        <span className="text-4xl font-bold text-[#2a1f1a] tabular-nums">{confirmedPresenze}</span>
        <span className="text-sm text-[#78695F]">/ {totalPresenze} presenze</span>
      </div>

      {/* Progress bar */}
      {totalPresenze > 0 && (
        <div className="h-2 bg-[#f5f0e8] rounded-full overflow-hidden mb-4">
          <div
            className="h-full bg-[#AD5138] rounded-full animate-progress"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#78695F] border-t border-[#e8e2d9] pt-4">
        <span><strong className="text-[#2a1f1a] font-medium">{confirmed.length}</strong> nuclei confermati</span>
        <span><strong className="text-[#2a1f1a] font-medium">{pending.length}</strong> in attesa</span>
        <span><strong className="text-[#2a1f1a] font-medium">{declined.length}</strong> declinati</span>
      </div>
      <p className="text-xs text-[#78695F] mt-4">{nuclei.length} nuclei con link personale</p>
    </div>
  )
}
