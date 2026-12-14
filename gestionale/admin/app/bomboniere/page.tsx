'use client'
import { useState } from 'react'
import { ResourceUnavailablePage } from '@/components/ui/ResourceUnavailablePage'
import { AppShell } from '@/components/layout/AppShell'
import { NucleoTable } from '@/components/bomboniere/NucleoTable'
import { NucleoForm } from '@/components/bomboniere/NucleoForm'
import { LavagnaNuclei } from '@/components/bomboniere/LavagnaNuclei'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { DataFreshness } from '@/components/ui/DataFreshness'
import { ToastContainer } from '@/components/ui/Toast'
import { useToast } from '@/hooks/useToast'
import type { Nucleo, Guest } from '@/types'
import { PlusIcon as Plus, MagnifyingGlassIcon as Search, XIcon as X } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

function getInvitatiNucleo(nucleo: Nucleo, guests: Guest[]): Guest[] {
  return guests.filter((g) => g.nucleo_ids?.includes(nucleo.id))
}

export default function BombonierePage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Nucleo | undefined>()
  const [vista, setVista] = useState<'lavagna' | 'elenco'>('lavagna')

  const { toasts, addToast, removeToast } = useToast()

  const { data: nuclei, loading, error, lastUpdated, refresh } =
    useAirtablePolling<Nucleo[]>(() => fetch('/api/nuclei').then((r) => r.json()))

  const { data: guests, error: guestsError, refresh: refreshGuests } =
    useAirtablePolling<Guest[]>(() => fetch('/api/guests').then((r) => r.json()))

  const nucleiList = nuclei ?? []
  const guestList = guests ?? []

  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<string>('tutti')

  const tipiUnique = Array.from(new Set(nucleiList.map(n => n.tipo_bomboniera).filter(Boolean))) as string[]

  const filtered = nucleiList.filter(n => {
    const matchSearch = n.cognome_riferimento.toLowerCase().includes(search.toLowerCase())
    const matchFilter = activeFilter === 'tutti' || n.tipo_bomboniera === activeFilter
    return matchSearch && matchFilter
  })

  /** `invitati_ids` sostituisce i membri da ripristinare con «Annulla» (la lavagna elimina solo nuclei vuoti). */
  async function handleDelete(id: string, invitati_ids?: string[]): Promise<boolean> {
    const nucleoToDelete = nucleiList.find((n) => n.id === id)
    const res = await fetch('/api/nuclei', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({})) as { error?: string }
      addToast(res.status === 409 && data.error ? data.error : "Errore nell'eliminazione del nucleo", 'error')
      return false
    }
    refresh()
    addToast(`Nucleo ${nucleoToDelete?.cognome_riferimento ?? ''} eliminato`, 'success', {
      duration: 6000,
      action: {
        label: 'Annulla',
        onClick: async () => {
          if (!nucleoToDelete) return
          // torna con lo stesso link personale e gli stessi invitati
          const { id: _nId, ...data } = nucleoToDelete
          const res = await fetch('/api/nuclei', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(invitati_ids ? { ...data, invitati_ids } : data),
          })
          refresh()
          refreshGuests()
          addToast(res.ok ? 'Nucleo ripristinato' : 'Ripristino fallito, riprova', res.ok ? 'success' : 'error')
        },
      },
    })
    return true
  }

  const totalBomboniere = nucleiList.reduce((s, n) => s + (n.n_bomboniere ?? 0), 0)
  const totalPersone = nucleiList.reduce((s, n) => s + (n.persone || n.n_componenti || 0), 0)

  const riepilogoPerTipo = nucleiList.reduce<Record<string, number>>((acc, n) => {
    const tipo = n.tipo_bomboniera ?? 'Non specificato'
    acc[tipo] = (acc[tipo] ?? 0) + (n.n_bomboniere ?? 0)
    return acc
  }, {})


  if (error && !nuclei) return <ResourceUnavailablePage title="Bomboniere" onRetry={refresh} />

  return (
    <AppShell>
      <div className="page-content">
        {/* Header */}
        <div className="flex items-center justify-between mb-5 pt-2">
          <div>
            <h1 className="page-title">Bomboniere</h1>
            <p className="text-xs text-[#78695F] mt-0.5">{nucleiList.length} nuclei familiari</p>
            <div className="mt-1">
              <DataFreshness
                lastUpdated={lastUpdated}
                loading={loading}
                error={error}
                onRefresh={refresh}
              />
            </div>
          </div>
          <button
            onClick={() => { setEditing(undefined); setFormOpen(true) }}
            className="flex items-center gap-1.5 bg-[#AD5138] hover:bg-[#903F2B] text-white text-sm font-semibold px-4 h-9 rounded-xl  transition-all tap-target"
          >
            <Plus aria-hidden="true" size={15} />
            Nucleo
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="bg-[#F7EBE4] rounded-2xl p-4 border border-[#ece8e0]">
            <p className="text-3xl font-bold text-[#AD5138] tabular-nums">{totalBomboniere}</p>
            <p className="text-xs text-[#97513D] font-medium mt-1 uppercase tracking-wide">
              Bomboniere totali
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-[#ece8e0] ">
            <p className="text-3xl font-bold text-[#2a1f1a] tabular-nums">{totalPersone}</p>
            <p className="text-xs text-[#78695F] font-medium mt-1 uppercase tracking-wide">
              Persone totali
            </p>
          </div>
        </div>

        <div role="group" aria-label="Vista" className="inline-flex p-1 mb-4 rounded-xl bg-[#F0EDE6]">
          {(['lavagna', 'elenco'] as const).map(v => (
            <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}
              className={cn('min-h-[36px] px-4 rounded-lg text-sm transition-colors', vista === v ? 'bg-white text-[#2a1f1a] font-semibold shadow-sm' : 'text-[#78695F]')}>
              {v === 'lavagna' ? 'Lavagna' : 'Elenco'}
            </button>
          ))}
        </div>

        {/* sempre montata: un «Annulla» dopo un giro in Elenco trova ancora la sua lavagna */}
        <div hidden={vista !== 'lavagna'}>
          {nuclei && guests ? (
            <LavagnaNuclei
              guests={guests}
              nuclei={nuclei}
              refreshGuests={refreshGuests}
              refreshNuclei={refresh}
              addToast={addToast}
              removeToast={removeToast}
              onElimina={id => handleDelete(id, [])}
            />
          ) : guestsError ? (
            <p className="text-sm text-[#78695F]">
              Invitati non caricati: la lavagna non si può usare.{' '}
              <button type="button" onClick={refreshGuests} className="underline text-[#AD5138]">Riprova</button>
            </p>
          ) : (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => <div key={i} className="skeleton h-16 rounded-2xl" />)}
            </div>
          )}
        </div>
        {vista === 'elenco' && (<>
        {/* Riepilogo per tipo */}
        {Object.keys(riepilogoPerTipo).length > 0 && (
          <div className="flex flex-wrap gap-2 items-center mb-4">
            {Object.entries(riepilogoPerTipo).map(([tipo, count]) => (
              <span
                key={tipo}
                className="text-xs px-3 py-1 rounded-full bg-linen border border-gray-200 text-moka"
              >
                {tipo}: {count}
              </span>
            ))}
            <span className="text-sm font-semibold text-moka ml-2">
              Totale: {totalBomboniere}
            </span>
          </div>
        )}

        {/* Search + filter */}
        <div className="space-y-2 mb-4">
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-2 bg-white border border-[#ece8e0] rounded-xl px-3 py-2.5">
              <Search aria-hidden="true" size={15} className="text-[#78695F] flex-shrink-0" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Cerca nella sezione"
                placeholder="Cerca famiglia…"
                className="flex-1 text-sm bg-transparent outline-none text-[#2a1f1a] placeholder:text-[#78695F]"
              />
              {search && <button aria-label="Cancella ricerca" onClick={() => setSearch('')}><X aria-hidden="true" size={13} className="text-[#78695F]" /></button>}
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {[
              { value: 'tutti', label: `Tutti (${nucleiList.length})` },
              ...tipiUnique.map(t => ({ value: t, label: `${t} (${nucleiList.filter(n => n.tipo_bomboniera === t).length})` }))
            ].map(chip => (
              <button
                key={chip.value}
                onClick={() => setActiveFilter(chip.value)}
                className={cn(
                  'text-xs px-3 py-1.5 rounded-full border transition-all',
                  activeFilter === chip.value
                    ? 'bg-[#AD5138] text-white border-[#AD5138]'
                    : 'bg-white text-[#7A4A3A] border-[#ece8e0] hover:border-[#AD5138]',
                )}
              >{chip.label}</button>
            ))}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-16 rounded-2xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <NucleoTable
            nuclei={[]}
            onEdit={(n) => { setEditing(n); setFormOpen(true) }}
            onDelete={handleDelete}
          />
        ) : (
          <div className="space-y-2">
            {filtered.map((nucleo) => {
              const invitati = getInvitatiNucleo(nucleo, guestList)
              return (
                <div key={nucleo.id}>
                  <NucleoTable
                    nuclei={[nucleo]}
                    onEdit={(n) => { setEditing(n); setFormOpen(true) }}
                    onDelete={handleDelete}
                  />
                  {invitati.length > 0 && (
                    <p className="text-xs text-gray-400 mt-1 px-1">
                      {invitati.map((g) => `${g.nome} ${g.cognome}`).join(', ')}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
        </>)}

        <NucleoForm
          nucleo={editing}
          guests={guestList}
          nuclei={nucleiList}
          open={formOpen}
          onClose={() => setFormOpen(false)}
          onSaved={() => { refresh(); refreshGuests() }}
        />

      </div>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </AppShell>
  )
}
