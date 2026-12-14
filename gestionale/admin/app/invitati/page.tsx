'use client'
import { useState } from 'react'
import { differenceInDays, parseISO } from 'date-fns'
import { SearchParamSync } from '@/components/ui/SearchParamSync'
import { ResourceUnavailablePage } from '@/components/ui/ResourceUnavailablePage'
import { AppShell } from '@/components/layout/AppShell'
import { GuestTable } from '@/components/invitati/GuestTable'
import { GuestForm } from '@/components/invitati/GuestForm'
import { SalaAttesa } from '@/components/invitati/SalaAttesa'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { DataFreshness } from '@/components/ui/DataFreshness'
import { ToastContainer } from '@/components/ui/Toast'
import { OpenOnNewParam } from '@/components/ui/OpenOnNewParam'
import { useToast } from '@/hooks/useToast'
import type { Guest, Nucleo, Tavolo, RsvpStatus, InvitiResponse } from '@/types'
import { riepilogo } from '@/lib/inviti'
import { PlusIcon as Plus, MagnifyingGlassIcon as Search, XIcon as X, DownloadSimpleIcon as Download } from '@phosphor-icons/react'
import { weddingConfig } from '@/config/wedding.config'

const FILTERS: { label: string; value: RsvpStatus | 'tutti' | 'da_sollecitare' }[] = [
  { label: 'Tutti', value: 'tutti' },
  { label: 'Confermati', value: 'confermato' },
  { label: 'In attesa', value: 'in_attesa' },
  { label: 'Declinati', value: 'declinato' },
  { label: 'Da sollecitare', value: 'da_sollecitare' },
]

export default function InvitatiPage() {
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<RsvpStatus | 'tutti' | 'da_sollecitare'>('tutti')
  const [formOpen, setFormOpen] = useState(false)
  const [editingGuest, setEditingGuest] = useState<Guest | undefined>()

  const { toasts, addToast, removeToast } = useToast()

  const { data: guests, loading, error, lastUpdated, refresh } = useAirtablePolling<Guest[]>(
    () => fetch('/api/guests').then((r) => r.json()),
    { interval: 30000 }
  )
  const guestList = guests ?? []

  const daysToDeadline = differenceInDays(parseISO(weddingConfig.rsvpDeadline), new Date())
  const isRsvpUrgent = daysToDeadline <= 30

  const { data: nuclei } = useAirtablePolling<Nucleo[]>(
    () => fetch('/api/nuclei').then((r) => r.json())
  )
  // totali di presenza: stessa fonte di Inviti e Dashboard (risposta del nucleo, sposi esclusi)
  const { data: inviti } = useAirtablePolling<InvitiResponse>(async () => {
    const response = await fetch('/api/inviti')
    const value = await response.json()
    if (!response.ok || !Array.isArray(value.nuclei)) throw new Error('Inviti non disponibili')
    return value
  })
  const { data: tavoli } = useAirtablePolling<Tavolo[]>(
    () => fetch('/api/tavoli').then((r) => r.json())
  )

  /* ── Undo-delete ─────────────────────────────────────────────────────────── */
  async function handleDelete(id: string) {
    const guestToDelete = guestList.find((g) => g.id === id)
    if (!guestToDelete) return

    // Delete immediately
    const res = await fetch('/api/guests', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (!res.ok) { addToast("Errore nell'eliminazione", 'error'); return }
    refresh()

    // Toast with undo
    addToast(`${guestToDelete.nome} ${guestToDelete.cognome} eliminato`, 'success', {
      duration: 6000,
      action: {
        label: 'Annulla',
        onClick: async () => {
          const { id: _gId, ...data } = guestToDelete
          const res = await fetch('/api/guests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          })
          refresh()
          if (res.ok) {
            addToast('Ospite ripristinato', 'success')
          } else {
            addToast('Ripristino fallito, riprova', 'error')
          }
        },
      },
    })
  }

  /* ── Quick RSVP toggle ───────────────────────────────────────────────────── */
  async function handleToggleRsvp(id: string, newStatus: RsvpStatus) {
    const res = await fetch('/api/guests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, rsvp_status: newStatus }),
    })
    if (!res.ok) { addToast('Errore aggiornamento RSVP', 'error'); return }
    refresh()
  }

  /* ── Update tavolo ──────────────────────────────────────────────────────── */
  async function handleUpdateTavolo(id: string, tavoloId: string) {
    const res = await fetch('/api/guests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, tavolo_ids: tavoloId ? [tavoloId] : [] }),
    })
    refresh()
    if (!res.ok) throw new Error('Aggiornamento tavolo fallito')
  }

  /* ── CSV export ──────────────────────────────────────────────────────────── */
  function exportCSV() {
    const headers = ['FamigliaD', 'Nome', 'RSVP', 'Gruppo', 'N. Persone', 'Allergie', 'Note']
    const rows = guestList.map((g) => [
      g.cognome, g.nome, g.rsvp_status, g.gruppo,
      g.n_persone, g.allergie ?? '', g.note ?? '',
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `invitati_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    addToast(`${guestList.length} ospiti esportati`, 'success')
  }

  /* ── Filters ─────────────────────────────────────────────────────────────── */
  const filtered = guestList.filter(g => {
    const matchSearch = `${g.nome} ${g.cognome}`.toLowerCase().includes(search.toLowerCase())
    const matchFilter =
      activeFilter === 'tutti' ? true :
      activeFilter === 'da_sollecitare' ? g.rsvp_status === 'in_attesa' :
      g.rsvp_status === activeFilter
    return matchSearch && matchFilter
  })

  const statsOspiti   = filtered.length
  const statsPresenze = filtered.reduce((sum, g) => sum + (g.n_persone ?? 1), 0)
  const totaliInviti = inviti ? riepilogo(inviti.nuclei) : null
  const pendingCount  = totaliInviti ? totaliInviti.daSollecitare : '…'
  const totalPeople     = totaliInviti ? totaliInviti.personeInvitate : '…'
  const confirmedPeople = totaliInviti ? totaliInviti.personeConfermate : '…'

  if (error && !guests) return <ResourceUnavailablePage title="Invitati" onRetry={refresh} />

  return (
    <AppShell>
      <SearchParamSync onQuery={setSearch} />
      <OpenOnNewParam path="/invitati" onOpen={() => setFormOpen(true)} />
      <div className="page-content">
        {/* Header */}
        <div className="flex items-center justify-between mb-2 pt-2">
          <div>
            <h1 className="page-title">Invitati</h1>
            <p className="text-xs text-[#78695F] mt-0.5">
              {statsOspiti} {statsOspiti === 1 ? 'invitato' : 'invitati'} · {statsPresenze} {statsPresenze === 1 ? 'presenza' : 'presenze'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {guestList.length > 0 && (
              <button
                onClick={exportCSV}
                title="Esporta CSV"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#78695F] border border-[#ece8e0] bg-white hover:text-[#AD5138] hover:border-[#AD5138]/40 transition-all "
              >
                <Download aria-hidden="true" size={15} />
              </button>
            )}
            <button
              onClick={() => { setEditingGuest(undefined); setFormOpen(true) }}
              className="flex items-center gap-1.5 bg-[#AD5138] hover:bg-[#903F2B] text-white text-sm font-semibold px-4 h-9 rounded-xl  transition-all tap-target"
            >
              <Plus aria-hidden="true" size={15} />
              Aggiungi
            </button>
          </div>
        </div>

        {/* Data freshness */}
        <div className="mb-4">
          <DataFreshness
            lastUpdated={lastUpdated}
            loading={loading}
            error={error}
            onRefresh={refresh}
          />
        </div>

        <SalaAttesa addToast={addToast} onAggiunti={refresh} />

        {guestList.length > 0 && <div className="summary-strip" aria-label="Riepilogo invitati">
          {[{ label: 'Persone invitate', value: totalPeople }, { label: 'Confermate', value: confirmedPeople }, { label: 'Inviti in attesa', value: pendingCount }, { label: 'Nuclei familiari', value: (nuclei ?? []).length }].map(item => <div className="summary-item" key={item.label}><span className="summary-number">{item.value}</span><span className="summary-label">{item.label}</span></div>)}
        </div>}

        {/* Hint RSVP toggle — mostrato solo la prima volta */}
        {guestList.length > 0 && (
          <p className="text-xs text-[#78695F] mb-2 px-1">
            Scegli la risposta dal menu di ogni invitato.
          </p>
        )}

        {/* Search */}
        <div className="relative mb-3">
          <Search aria-hidden="true" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#78695F]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Cerca nella sezione"
                placeholder="Cerca ospite..."
            className="w-full h-10 pl-9 pr-8 rounded-xl border border-[#ece8e0] bg-white text-sm text-[#2a1f1a] placeholder:text-[#78695F] focus:outline-none focus:ring-2 focus:ring-[#AD5138]/30 focus:border-[#AD5138] transition-all"
          />
          {search && (
            <button
              aria-label="Cancella ricerca"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#78695F] hover:text-[#AD5138]"
            >
              <X aria-hidden="true" size={14} />
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-0.5 no-scrollbar">
          {FILTERS.map((f) => {
            const count =
              f.value === 'tutti'
                ? guestList.length
                : f.value === 'da_sollecitare'
                ? guestList.filter((g) => g.rsvp_status === 'in_attesa').length
                : guestList.filter((g) => g.rsvp_status === f.value).length
            const active = activeFilter === f.value
            return (
              <button
                key={f.value}
                onClick={() => setActiveFilter(f.value)}
                className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap font-medium transition-all ${
                  active
                    ? 'bg-[#AD5138] text-white shadow-sm'
                    : 'bg-white border border-[#ece8e0] text-[#7A4A3A] hover:border-[#AD5138]/40'
                }`}
              >
                {f.label}{' '}
                {count > 0 && (
                  <span className={active ? 'opacity-80' : 'text-[#78695F]'}>({count})</span>
                )}
              </button>
            )
          })}
        </div>

        {/* Results count */}
        {search && (
          <p className="text-xs text-[#78695F] mb-3">
            {filtered.length} risultat{filtered.length === 1 ? 'o' : 'i'} per &ldquo;{search}&rdquo;
          </p>
        )}

        {/* List */}
        {loading && guestList.length === 0 ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-16 rounded-2xl" />
            ))}
          </div>
        ) : (
          <GuestTable
            filtered={!!search || activeFilter !== 'tutti'}
            guests={filtered}
            tavoli={tavoli ?? []}
            isRsvpUrgent={isRsvpUrgent}
            onEdit={(g) => { setEditingGuest(g); setFormOpen(true) }}
            onDelete={handleDelete}
            onToggleRsvp={handleToggleRsvp}
            onUpdateTavolo={handleUpdateTavolo}
          />
        )}

        <GuestForm
          guest={editingGuest}
          open={formOpen}
          onClose={() => setFormOpen(false)}
          onSaved={refresh}
          nuclei={nuclei ?? []}
          tavoli={tavoli ?? []}
        />
      </div>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </AppShell>
  )
}
