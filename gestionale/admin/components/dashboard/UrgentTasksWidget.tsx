'use client'
import Link from 'next/link'
import { formatCurrency, saldoFornitore } from '@/lib/utils'
import type { Fornitore, Deliverable } from '@/types'
import { differenceInDays } from 'date-fns'
import { WarningCircleIcon as AlertCircle, CheckCircleIcon as CheckCircle2, ClockIcon as Clock, ListChecksIcon as ListTodo, TrendDownIcon as TrendingDown } from '@phosphor-icons/react'

interface UrgentItem {
  key: string
  label: string
  subtitle: string
  daysFromNow: number
  overdue: boolean
  urgent: boolean
  amount: number | null
  type: 'fornitore' | 'deliverable'
}

interface UrgentTasksWidgetProps {
  fornitori: Fornitore[]
  deliverables: Deliverable[]
  loading: boolean
}

export function UrgentTasksWidget({ fornitori, deliverables, loading }: UrgentTasksWidgetProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-[#ece8e0] p-5 ">
        <div className="skeleton h-4 w-36 mb-4" />
        {[0, 1].map((i) => (
          <div key={i} className="flex justify-between items-center py-3 border-b border-[#f5f0e8] last:border-0">
            <div className="skeleton h-4 w-32" />
            <div className="skeleton h-4 w-16" />
          </div>
        ))}
      </div>
    )
  }

  const today = new Date()

  // Fornitori urgenti (scaduti o entro 7 giorni)
  const urgentFornitori: UrgentItem[] = fornitori
    .filter((f) => f.stato_pagamento !== 'saldato' && f.data_scadenza_saldo)
    .map((f) => {
      const days = differenceInDays(new Date(f.data_scadenza_saldo!), today)
      return {
        key: `f-${f.id}`,
        label: f.nome,
        subtitle: f.categoria,
        daysFromNow: days,
        overdue: days < 0,
        urgent: days >= 0 && days <= 7,
        amount: saldoFornitore(f),
        type: 'fornitore' as const,
      }
    })
    .filter((item) => item.overdue || item.urgent)

  // Attivitàs priorità 1, non completati, scadenza entro 14 giorni
  const urgentDeliverables: UrgentItem[] = deliverables
    .filter((d) => d.priorita === 1 && d.status !== 'completato' && d.data_scadenza != null)
    .map((d) => {
      const days = differenceInDays(new Date(d.data_scadenza!), today)
      return {
        key: `d-${d.id}`,
        label: d.nome,
        subtitle: d.categoria,
        daysFromNow: days,
        overdue: days < 0,
        urgent: days >= 0 && days <= 14,
        amount: null,
        type: 'deliverable' as const,
      }
    })
    .filter((item) => item.overdue || item.urgent)

  // Previsione pagamenti prossimi 30 giorni
  const next30 = fornitori
    .filter((f) => f.stato_pagamento !== 'saldato' && f.data_scadenza_saldo)
    .filter((f) => {
      const days = differenceInDays(new Date(f.data_scadenza_saldo!), today)
      return days >= 0 && days <= 30
    })
  const totale30Giorni = next30.reduce((sum, f) => sum + saldoFornitore(f), 0)

  const allItems = [...urgentFornitori, ...urgentDeliverables]
    .sort((a, b) => a.daysFromNow - b.daysFromNow)
    .slice(0, 5)

  return (
    <div className="bg-white rounded-2xl border border-[#ece8e0] p-5  animate-fade-in stagger-3 space-y-4">
      <p className="text-xs uppercase tracking-[0.12em] font-medium text-[#78695F]">
        Urgenze & scadenze
      </p>

      {/* Previsione 30gg */}
      {totale30Giorni > 0 && (
        <div className="flex items-center gap-3 bg-[#F7EBE4] rounded-xl px-4 py-3">
          <TrendingDown aria-hidden="true" size={16} className="text-[#AD5138] flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-[#7A4A3A]">Da pagare nei prossimi 30 giorni</p>
            <p className="text-xs text-[#78695F]">{next30.length} fornitore{next30.length !== 1 ? 'i' : ''}</p>
          </div>
          <p className="text-base font-bold text-[#AD5138] tabular-nums flex-shrink-0">
            {formatCurrency(totale30Giorni)}
          </p>
        </div>
      )}

      {/* Lista urgenze */}
      {allItems.length === 0 ? (
        <div className="flex items-center gap-2 text-[#5F704F]">
          <CheckCircle2 aria-hidden="true" size={16} />
          <p className="text-sm">Nessuna urgenza imminente</p>
        </div>
      ) : (
        <div className="space-y-1">
          {allItems.map((item) => {
            const { daysFromNow, overdue } = item
            return (
              <Link
                href={item.type === 'fornitore' ? '/fornitori' : '/deliverables'}
                key={item.key}
                className="flex items-center gap-3 py-3 hover:bg-[#F8F6F1] rounded-md border-b border-[#f5f0e8] last:border-0"
              >
                <div className={`flex-shrink-0 ${overdue ? 'text-[#994C42]' : 'text-amber-500'}`}>
                  {item.type === 'deliverable' ? (
                    <ListTodo aria-hidden="true" size={15} />
                  ) : overdue ? (
                    <AlertCircle aria-hidden="true" size={15} />
                  ) : (
                    <Clock aria-hidden="true" size={15} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#2a1f1a] truncate">{item.label}</p>
                  <p className={`text-xs ${overdue ? 'text-[#994C42]' : 'text-[#806330]'}`}>
                    {overdue
                      ? `Scaduto ${Math.abs(daysFromNow)}g fa`
                      : daysFromNow === 0
                      ? 'Scade oggi'
                      : `${daysFromNow} giorni`}
                  </p>
                </div>
                {item.amount != null && (
                  <p className="text-sm font-semibold text-[#AD5138] tabular-nums flex-shrink-0">
                    {formatCurrency(item.amount)}
                  </p>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
