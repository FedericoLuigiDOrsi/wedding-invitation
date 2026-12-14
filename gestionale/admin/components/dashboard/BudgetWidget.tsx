'use client'
import { formatCurrency } from '@/lib/utils'
import type { Fornitore, Spesa } from '@/types'

interface BudgetWidgetProps {
  fornitori: Fornitore[]
  spese: Spesa[]
  budgetTotale: number
  loading: boolean
}

export function BudgetWidget({ fornitori, spese, budgetTotale: BUDGET_TOTAL, loading }: BudgetWidgetProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-[#ece8e0] p-5 ">
        <div className="skeleton h-4 w-20 mb-4" />
        <div className="skeleton h-8 w-32 mb-4" />
        <div className="skeleton h-2 w-full rounded-full" />
      </div>
    )
  }

  const totalePagato =
    fornitori.reduce((sum, f) => sum + (f.acconto_pagato ?? 0), 0) +
    spese.filter((s) => s.stato === 'pagato').reduce((sum, s) => sum + (s.importo ?? 0), 0)

  const totaleImpegnato =
    fornitori.reduce((sum, f) => sum + (f.preventivo ?? 0), 0) +
    spese.reduce((sum, s) => sum + (s.importo ?? 0), 0)

  const pct = BUDGET_TOTAL > 0
    ? Math.min(100, Math.round((totaleImpegnato / BUDGET_TOTAL) * 100))
    : 0

  const pctPagato = BUDGET_TOTAL > 0
    ? Math.min(100, Math.round((totalePagato / BUDGET_TOTAL) * 100))
    : 0

  // committed-but-not-paid portion (capped so sum doesn't exceed 100%)
  const pctImpegnatoNonPagato = Math.max(0, Math.min(100 - pctPagato, pct - pctPagato))

  const remaining = BUDGET_TOTAL - totaleImpegnato

  return (
    <div className="bg-white rounded-2xl border border-[#ece8e0] p-5  animate-fade-in stagger-2">
      <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#78695F] mb-4">Budget</p>

      <div className="flex items-end justify-between mb-4">
        <div>
          <p className="text-2xl font-bold text-[#2a1f1a] tabular-nums">
            {formatCurrency(totaleImpegnato)}
          </p>
          <p className="text-xs text-[#78695F] mt-0.5">
            {BUDGET_TOTAL > 0 ? `impegnati su ${formatCurrency(BUDGET_TOTAL)}` : 'budget non ancora impostato'}
          </p>
        </div>
        {remaining > 0 && (
          <div className="text-right">
            <p className="text-sm font-semibold text-[#5F704F] tabular-nums">
              {formatCurrency(remaining)}
            </p>
            <p className="text-xs text-[#78695F]">disponibili</p>
          </div>
        )}
      </div>

      {BUDGET_TOTAL > 0 && remaining < 0 && <p className="text-sm text-red-700 mb-3">Budget superato di {formatCurrency(Math.abs(remaining))}</p>}
      {/* Stacked progress */}
      <div className="h-3 bg-[#f5f0e8] rounded-full overflow-hidden mb-3">
        {BUDGET_TOTAL > 0 && (
          <>
            {/* Paid portion */}
            <div
              className="h-full bg-[#5F704F] rounded-full float-left animate-progress"
              style={{ width: `${pctPagato}%` }}
            />
            {/* Committed but not paid */}
            <div
              className="h-full bg-[#AD5138]/40 rounded-full float-left animate-progress"
              style={{ width: `${pctImpegnatoNonPagato}%`, animationDelay: '0.1s' }}
            />
          </>
        )}
      </div>

      <div className="flex justify-between text-xs text-[#78695F]">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#5F704F] inline-block" />
          {formatCurrency(totalePagato)} pagati
        </span>
        <span>{pct}% del budget</span>
      </div>
    </div>
  )
}
