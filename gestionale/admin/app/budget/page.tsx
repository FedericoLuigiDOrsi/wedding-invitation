'use client'
import { useState } from 'react'
import { ResourceUnavailablePage } from '@/components/ui/ResourceUnavailablePage'
import { AppShell } from '@/components/layout/AppShell'
import { formatCurrency, formatDate } from '@/lib/utils'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { DataFreshness } from '@/components/ui/DataFreshness'
import { ToastContainer } from '@/components/ui/Toast'
import { useToast } from '@/hooks/useToast'
import type { BudgetStats, Spesa, Fornitore } from '@/types'
import { WarningCircleIcon as AlertCircle, ClockIcon as Clock } from '@phosphor-icons/react'

function getBarColor(percentuale: number): string {
  if (percentuale >= 90) return 'bg-[#F8EFED]0'
  if (percentuale >= 70) return 'bg-amber-400'
  return 'bg-[#F0F3ED]0'
}

export default function BudgetPage() {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const { toasts, addToast, removeToast } = useToast()

  const { data: stats, loading, error, lastUpdated, refresh } =
    useAirtablePolling<BudgetStats[]>(() =>
      fetch('/api/budget').then(r => r.json()).then(d => {
        if (Array.isArray(d)) return d
        if (d.byCategory) return d.byCategory
        throw new Error(d.error ?? 'Errore nel caricamento del budget')
      })
    )

  const { data: spese } =
    useAirtablePolling<Spesa[]>(() => fetch('/api/spese').then(r => r.json()))

  const { data: fornitori } =
    useAirtablePolling<Fornitore[]>(() => fetch('/api/fornitori').then(r => r.json()))

  const statsList = stats ?? []
  const categorieList = statsList.map(s => s.categoria)
  const speseList = spese ?? []
  const fornitoriList = fornitori ?? []

  // Fix totale generale
  const totaleImpegnato =
    fornitoriList.reduce((sum, f) => sum + (f.preventivo ?? 0), 0) +
    speseList.reduce((sum, s) => sum + (s.importo ?? 0), 0)

  const totalePagato =
    fornitoriList.reduce((sum, f) => sum + (f.acconto_pagato ?? 0), 0) +
    speseList
      .filter(s => s.stato === 'pagato')
      .reduce((sum, s) => sum + (s.importo ?? 0), 0)

  const budgetTotale = categorieList.reduce((sum, c) => sum + (c.budget_allocato ?? 0), 0)
  const remaining = budgetTotale - totaleImpegnato

  // Fix scadenze — spese non pagate con data, ordinate per data, prime 5
  const oggi = new Date()
  const scadenze = speseList
    .filter(s => s.stato !== 'pagato' && s.data)
    .sort((a, b) => new Date(a.data!).getTime() - new Date(b.data!).getTime())
    .slice(0, 5)
    .map(s => {
      const giorni = Math.ceil((new Date(s.data!).getTime() - oggi.getTime()) / 86400000)
      const urgente: 'scaduto' | 'imminente' | 'ok' =
        giorni < 0 ? 'scaduto' : giorni <= 7 ? 'imminente' : 'ok'
      return { ...s, giorni, urgente }
    })

  async function saveBudget(id: string) {
    const importo = parseFloat(editValue)
    if (isNaN(importo) || importo < 0) {
      addToast('Il budget non può essere negativo', 'error')
      return
    }
    try {
      const res = await fetch('/api/budget', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, budget_allocato: importo }),
      })
      if (!res.ok) throw new Error('Salvataggio fallito')
      addToast('Budget aggiornato', 'success')
      setEditingId(null)
      refresh()
    } catch (e) {
      addToast(e instanceof Error ? e.message : 'Errore durante il salvataggio', 'error')
    }
  }

  if (loading && categorieList.length === 0) {
    return (
      <AppShell>
        <div className="page-content pt-6">
          <div className="skeleton h-8 w-32 mb-6 rounded-xl" />
          <div className="skeleton h-28 rounded-2xl mb-4" />
          {[0, 1, 2].map(i => <div key={i} className="skeleton h-20 rounded-2xl mb-3" />)}
        </div>
      </AppShell>
    )
  }

  if (error && !stats) return <ResourceUnavailablePage title="Budget" onRetry={refresh} />

  return (
    <AppShell>
      <div className="page-content">
        {/* Header */}
        <div className="pt-2 mb-5 flex items-start justify-between gap-2">
          <div>
            <h1 className="page-title">Budget</h1>
            <p className="text-xs text-[#78695F] mt-0.5">Dashboard finanziaria · tocca un importo per modificarlo</p>
          </div>
          <div className="mt-1">
            <DataFreshness
              lastUpdated={lastUpdated}
              loading={loading}
              error={error}
              onRefresh={refresh}
            />
          </div>
        </div>

        {/* Overview card */}
        <div className="bg-white rounded-2xl border border-[#ece8e0] p-5  mb-4">
          <div className="flex items-end justify-between mb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#78695F] mb-1">Totale impegnato</p>
              <p className="text-3xl font-bold text-[#2a1f1a] tabular-nums">{formatCurrency(totaleImpegnato)}</p>
              <p className="text-xs text-[#78695F] mt-0.5">su {formatCurrency(budgetTotale)} budget</p>
            </div>
            <div className="text-right space-y-1">
              <div>
                <p className="text-base font-bold text-[#5F704F] tabular-nums">{formatCurrency(totalePagato)}</p>
                <p className="text-xs text-[#78695F]">già pagati</p>
              </div>
              {remaining > 0 && (
                <div>
                  <p className="text-sm font-semibold text-[#2a1f1a] tabular-nums">{formatCurrency(remaining)}</p>
                  <p className="text-xs text-[#78695F]">disponibili</p>
                </div>
              )}
            </div>
          </div>
          {budgetTotale > 0 && (
            <div className="h-3 bg-[#f5f0e8] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#5F704F] rounded-full float-left animate-progress"
                style={{ width: `${Math.min(100, (totalePagato / budgetTotale) * 100)}%` }}
              />
              <div
                className="h-full bg-[#AD5138]/50 rounded-full float-left animate-progress"
                style={{
                  width: `${Math.min(100, Math.max(0, (totaleImpegnato - totalePagato) / budgetTotale * 100))}%`,
                  animationDelay: '0.1s',
                }}
              />
            </div>
          )}
          <div className="flex gap-4 mt-2 text-xs text-[#78695F]">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#5F704F]" />Pagato</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#AD5138]/50" />Impegnato</span>
          </div>
        </div>

        {/* Monthly spending chart */}
        {(() => {
          // Group spese+fornitori payments by month
          const byMonth: Record<string, number> = {}
          speseList.forEach((s) => {
            if (!s.data) return
            const m = s.data.slice(0, 7)
            byMonth[m] = (byMonth[m] ?? 0) + (s.importo ?? 0)
          })
          fornitoriList.forEach((f) => {
            if (!f.data_acconto || !f.acconto_pagato) return
            const m = f.data_acconto.slice(0, 7)
            byMonth[m] = (byMonth[m] ?? 0) + f.acconto_pagato
          })
          const months = Object.keys(byMonth).sort().slice(-7)
          if (months.length < 2) return null
          const maxVal = Math.max(...months.map((m) => byMonth[m]), 1)
          return (
            <div className="bg-white rounded-2xl border border-[#ece8e0] p-4  mb-4">
              <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#78695F] mb-4">Spese mensili</p>
              <div className="flex items-end gap-1.5" style={{ height: 80 }}>
                {months.map((m) => {
                  const val = byMonth[m] ?? 0
                  const pct = Math.max((val / maxVal) * 100, val > 0 ? 6 : 0)
                  const [year, month] = m.split('-')
                  const label = new Date(parseInt(year), parseInt(month) - 1, 1)
                    .toLocaleDateString('it-IT', { month: 'short' })
                  return (
                    <div key={m} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      {val > 0 && (
                        <p className="text-[8px] text-[#78695F] tabular-nums leading-none">
                          {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : Math.round(val)}
                        </p>
                      )}
                      <div
                        className="w-full rounded-t-lg bg-[#AD5138] transition-all duration-700"
                        style={{ height: `${pct}%`, minHeight: val > 0 ? 4 : 0 }}
                      />
                      <p className="text-[11px] text-[#78695F] capitalize leading-none">{label}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })()}

        {/* Upcoming payment deadlines */}
        {scadenze.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#ece8e0] p-4  mb-4">
            <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#78695F] mb-3">Prossime scadenze</p>
            <div className="space-y-2">
              {scadenze.map(s => {
                const textClass =
                  s.urgente === 'scaduto'
                    ? 'text-[#994C42] font-semibold'
                    : s.urgente === 'imminente'
                    ? 'text-[#806330] font-medium'
                    : 'text-gray-600'
                const iconClass =
                  s.urgente === 'scaduto'
                    ? 'text-[#994C42]'
                    : s.urgente === 'imminente'
                    ? 'text-amber-500'
                    : 'text-[#78695F]'
                const giorniLabel =
                  s.urgente === 'scaduto'
                    ? `Scaduto ${Math.abs(s.giorni)}g fa`
                    : s.giorni === 0
                    ? 'Scade oggi'
                    : `${s.giorni} giorni`
                return (
                  <div key={s.id} className="flex items-center gap-3">
                    <div className={`flex-shrink-0 ${iconClass}`}>
                      {s.urgente === 'scaduto' ? <AlertCircle aria-hidden="true" size={14} /> : <Clock aria-hidden="true" size={14} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#2a1f1a] truncate">{s.descrizione}</p>
                      {s.data && (
                        <p className={`text-xs ${textClass}`}>
                          {giorniLabel}{' · '}{formatDate(s.data)}
                        </p>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#AD5138] tabular-nums flex-shrink-0">
                      {formatCurrency(s.importo ?? 0)}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Category breakdown */}
        <div className="space-y-2">
          {statsList.map(({ categoria, impegnato, speso: pagatoCategoria }) => {
            const pct =
              categoria.budget_allocato > 0
                ? Math.min(100, Math.round((impegnato / categoria.budget_allocato) * 100))
                : 0
            const overBudget = categoria.budget_allocato > 0 && impegnato > categoria.budget_allocato
            const barColorClass = getBarColor(pct)

            return (
              <div key={categoria.id} className="bg-white rounded-2xl border border-[#ece8e0] p-4 ">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: categoria.colore }} />
                    <p className="text-sm font-semibold text-[#2a1f1a]">{categoria.nome}</p>
                    {overBudget && (
                      <span className="text-xs text-[#994C42] bg-[#F8EFED] px-1.5 py-0.5 rounded-full font-medium">
                        over budget
                      </span>
                    )}
                  </div>
                  <p className={`text-sm font-bold tabular-nums ${overBudget ? 'text-[#994C42]' : 'text-[#2a1f1a]'}`}>
                    {formatCurrency(impegnato)}
                  </p>
                </div>
                {categoria.budget_allocato > 0 && (
                  <div className="h-2 bg-[#f5f0e8] rounded-full overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full animate-progress transition-all ${barColorClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-[#78695F]">
                    {formatCurrency(pagatoCategoria)}{' '}
                    pagati
                  </p>
                  {editingId === categoria.id ? (
                    <div className="flex gap-1.5 items-center">
                      <input
                        type="number"
                        step="100"
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') saveBudget(categoria.id) }}
                        autoFocus
                        className="w-24 h-7 px-2 rounded-lg border border-[#AD5138]/40 text-xs text-[#2a1f1a] focus:outline-none"
                      />
                      <button
                        onClick={() => saveBudget(categoria.id)}
                        className="h-7 px-2 bg-[#AD5138] text-white rounded-lg text-xs font-medium"
                      >
                        OK
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="h-7 px-2 border border-[#ece8e0] rounded-lg text-xs text-[#78695F]"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingId(categoria.id)
                        setEditValue(String(categoria.budget_allocato))
                      }}
                      className="text-[11px] text-[#78695F] hover:text-[#AD5138] underline underline-offset-2"
                    >
                      {categoria.budget_allocato > 0
                        ? `Budget: ${formatCurrency(categoria.budget_allocato)}`
                        : 'Imposta budget'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </AppShell>
  )
}
