'use client'
import { AppShell } from '@/components/layout/AppShell'
import { CountdownWidget } from '@/components/dashboard/CountdownWidget'
import { RSVPWidget } from '@/components/dashboard/RSVPWidget'
import { BudgetWidget } from '@/components/dashboard/BudgetWidget'
import { UrgentTasksWidget } from '@/components/dashboard/UrgentTasksWidget'
import { DataFreshness } from '@/components/ui/DataFreshness'
import { ToastContainer } from '@/components/ui/Toast'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { useToast } from '@/hooks/useToast'
import { weddingConfig } from '@/config/wedding.config'
import type { Guest, Spesa, Fornitore, Deliverable, InvitiResponse } from '@/types'
import { riepilogo } from '@/lib/inviti'
import { differenceInDays, parseISO } from 'date-fns'
import Link from 'next/link'
import { UsersIcon as Users, ReceiptIcon as Receipt, BagIcon as ShoppingBag, CheckSquareIcon as CheckSquare, BellIcon as Bell, WarningCircleIcon as AlertCircle } from '@phosphor-icons/react'
import { useRouter } from 'next/navigation'

export default function DashboardPage() {
  const { toasts, removeToast } = useToast()

  const {
    data: guests,
    loading: guestsLoading,
    error: guestsError,
    lastUpdated: guestsLastUpdated,
    refresh: guestsRefresh,
  } = useAirtablePolling<Guest[]>(() => fetch('/api/guests').then((r) => r.json()))

  const {
    data: spese,
    loading: speseLoading,
    error: speseError,
    refresh: speseRefresh,
  } = useAirtablePolling<Spesa[]>(() => fetch('/api/spese').then((r) => r.json()))

  const {
    data: fornitori,
    loading: fornitoriLoading,
    error: fornitoriError,
    refresh: fornitoriRefresh,
  } = useAirtablePolling<Fornitore[]>(() => fetch('/api/fornitori').then((r) => r.json()))

  const {
    data: deliverables,
    loading: deliverablesLoading,
    error: deliverablesError,
    refresh: deliverablesRefresh,
  } = useAirtablePolling<Deliverable[]>(() => fetch('/api/deliverables').then((r) => r.json()))

  const { data: budgetStats, error: budgetError, refresh: budgetRefresh } = useAirtablePolling<{ budgetTotal: number }>(() =>
    fetch('/api/budget').then((r) => r.json())
  )

  const { data: invitations, error: invitationsError, refresh: invitationsRefresh } = useAirtablePolling<InvitiResponse>(async () => {
    const response = await fetch('/api/inviti')
    const value = await response.json()
    if (!response.ok || !Array.isArray(value.nuclei)) throw new Error('Inviti non disponibili')
    return value
  })
  const invitationTotals = invitations ? riepilogo(invitations.nuclei) : null
  const { data: sala } = useAirtablePolling<{ attesa: unknown[] }>(() => fetch('/api/sala-attesa').then((r) => r.json()))
  const daApprovare = Array.isArray(sala?.attesa) ? sala.attesa.length : 0

  const loading = guestsLoading || speseLoading || fornitoriLoading
  const error = guestsError ?? speseError ?? fornitoriError ?? deliverablesError ?? budgetError

  const router = useRouter()

  // RSVP deadline logic
  const daysToDeadline = differenceInDays(parseISO(weddingConfig.rsvpDeadline), new Date())
  const isRsvpUrgent = daysToDeadline <= 30
  const isRsvpOverdue = daysToDeadline < 0
  const pendingGuests = (guests ?? []).filter(g => g.rsvp_status === 'in_attesa')
  const showRsvpAlert = pendingGuests.length > 0 && isRsvpUrgent

  // Fornitori scadenza alert (within 7 days)
  const urgentFornitori = (fornitori ?? [])
    .filter(f => {
      if (!f.data_scadenza_saldo || f.stato_pagamento === 'saldato') return false
      const days = differenceInDays(parseISO(f.data_scadenza_saldo), new Date())
      return days >= 0 && days <= 7
    })
    .sort((a, b) =>
      differenceInDays(parseISO(a.data_scadenza_saldo!), new Date()) -
      differenceInDays(parseISO(b.data_scadenza_saldo!), new Date())
    )

  return (
    <AppShell>
      <div className="page-content">
        <div className="dashboard-heading">
          <div><p className="eyebrow">Arturo & Kira · 22 maggio 2027</p><h1 className="page-title">Tutto prende forma.</h1><p className="text-sm text-[#78695F]">Inviti, risposte e prossime cose da fare. Tutto al suo posto.</p></div>
          <DataFreshness lastUpdated={guestsLastUpdated} loading={loading} error={error} onRefresh={() => { guestsRefresh(); speseRefresh(); fornitoriRefresh(); deliverablesRefresh(); budgetRefresh(); invitationsRefresh() }} />
        </div>

        {/* Alerts */}
        <div className="space-y-2 mb-3">
          {urgentFornitori.length > 0 && (
            <button
              onClick={() => router.push('/fornitori')}
              className="w-full flex items-center gap-3 bg-[#FFF5F0] border border-[#FDDBC8] rounded-xl px-4 py-3 text-left hover:bg-[#F7EBE4] transition-colors"
            >
              <AlertCircle aria-hidden="true" size={16} className="text-[#AD5138] flex-shrink-0" />
              <div className="flex-1 text-sm text-[#7A4A3A]">
                <strong>{urgentFornitori[0].nome}</strong> scade tra{' '}
                {differenceInDays(parseISO(urgentFornitori[0].data_scadenza_saldo!), new Date())} giorni
                {urgentFornitori.length > 1 && ` · e altri ${urgentFornitori.length - 1}`}
              </div>
              <span className="text-xs text-[#AD5138] font-semibold">Vai →</span>
            </button>
          )}
          {daApprovare > 0 && (
            <Link
              href="/invitati"
              className="w-full flex items-center gap-3 bg-white border border-[#e8e2d9] rounded-xl px-4 py-3 text-left hover:bg-[#f3eee7] transition-colors"
            >
              <Users aria-hidden="true" size={16} className="text-[#AD5138] flex-shrink-0" />
              <div className="flex-1 text-sm text-[#7A4A3A]">
                <strong>{daApprovare} {daApprovare === 1 ? 'conferma' : 'conferme'} da approvare</strong> · dal link aperto
              </div>
              <span className="text-xs text-[#AD5138] font-semibold">Vedi →</span>
            </Link>
          )}
          {showRsvpAlert && (
            <button
              onClick={() => router.push('/invitati')}
              className="w-full flex items-center gap-3 bg-[#FFFBEB] border border-[#F6CC6C] rounded-xl px-4 py-3 text-left hover:bg-[#FFF8D6] transition-colors"
            >
              <Bell aria-hidden="true" size={16} className={isRsvpOverdue ? 'text-[#994C42]' : 'text-amber-500'} />
              <div className="flex-1 text-sm text-[#7A4A3A]">
                {isRsvpOverdue
                  ? <><strong>Scadenza RSVP superata</strong> · {pendingGuests.length} ospiti senza risposta</>
                  : <><strong>{pendingGuests.length} ospiti</strong> non hanno risposto · scadenza tra {daysToDeadline} giorni</>
                }
              </div>
              <span className="text-xs text-[#806330] font-semibold">Vedi →</span>
            </button>
          )}
        </div>

        <section className="invitation-overview" aria-label="Riepilogo inviti">
          <div><h2>Le persone che saranno con voi</h2><p>{invitationTotals ? `${invitationTotals.inviati} inviti inviati · ${invitationTotals.daInviare} da preparare · ${invitationTotals.daSollecitare} senza risposta` : invitationsError ? 'Gli inviti non sono disponibili. Riprova ad aggiornare i dati.' : 'Caricamento degli inviti…'}</p></div>
          <Link href="/inviti" className="button-secondary">Gestisci gli inviti →</Link>
        </section>
        <div className="dashboard-grid">
          <div>
            <div className="section-heading"><h2>A colpo d’occhio</h2><Link href="/invitati">Gestisci gli invitati →</Link></div>
            {error && (!guests || !fornitori || !spese || !budgetStats) ? <div role="alert" className="p-6 bg-white rounded-xl border border-[#e8e2d9] mb-6"><p className="font-medium">I dati non sono disponibili</p><p className="text-sm text-[#78695F] mt-2">Riprova con il comando di aggiornamento. I totali compariranno quando la connessione sarà ripristinata.</p></div> :
            <div className="dashboard-stats">
              <Link href="/invitati" aria-label="Apri invitati e risposte"><RSVPWidget nuclei={invitations?.nuclei ?? []} loading={!invitations && !invitationsError} /></Link>
              <Link href="/budget" aria-label="Apri il budget"><BudgetWidget fornitori={fornitori ?? []} spese={spese ?? []} budgetTotale={budgetStats?.budgetTotal ?? 0} loading={fornitoriLoading || speseLoading} /></Link>
            </div>}
            <div className="section-heading"><h2>Da tenere d’occhio</h2><Link href="/deliverables">Tutte le attività →</Link></div>
            {fornitoriError || deliverablesError ? <p role="status" className="text-sm text-[#78695F] bg-white p-6 rounded-xl">Scadenze non disponibili. Aggiorna i dati per riprovare.</p> : <UrgentTasksWidget fornitori={fornitori ?? []} deliverables={deliverables ?? []} loading={fornitoriLoading || deliverablesLoading} />}
          </div>
          <aside className="dashboard-aside" aria-label="Il giorno del matrimonio e azioni rapide">
            <CountdownWidget />
            <div><p className="eyebrow mt-6 mb-3">Azioni rapide</p><div className="quick-actions">
              <Link href="/invitati?new=1" className="quick-action"><Users aria-hidden="true" size={19} strokeWidth={1.6} />Un invitato</Link>
              <Link href="/fornitori?new=1" className="quick-action"><Receipt aria-hidden="true" size={19} strokeWidth={1.6} />Un fornitore</Link>
              <Link href="/shopping?new=1" className="quick-action"><ShoppingBag aria-hidden="true" size={19} strokeWidth={1.6} />Un acquisto</Link>
              <Link href="/deliverables?new=1" className="quick-action"><CheckSquare aria-hidden="true" size={19} strokeWidth={1.6} />Un’attività</Link>
            </div></div>
          </aside>
        </div>
      </div>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </AppShell>
  )
}
