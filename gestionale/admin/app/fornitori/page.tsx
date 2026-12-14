'use client'
import { PencilSimpleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { SearchParamSync } from '@/components/ui/SearchParamSync'
import { ResourceUnavailablePage } from '@/components/ui/ResourceUnavailablePage'
import { AppShell } from '@/components/layout/AppShell'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataFreshness } from '@/components/ui/DataFreshness'
import { ToastContainer } from '@/components/ui/Toast'
import { OpenOnNewParam } from '@/components/ui/OpenOnNewParam'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { useToast } from '@/hooks/useToast'
import type { Fornitore, StatoPagamento, Spesa, SpesaStato } from '@/types'
import { formatCurrency, saldoFornitore, cn, formatDate } from '@/lib/utils'
import { PlusIcon as Plus, PhoneIcon as Phone, ReceiptIcon as Receipt, MagnifyingGlassIcon as Search, XIcon as X } from '@phosphor-icons/react'
import { InlineEdit } from '@/components/ui/InlineEdit'

const CATEGORIE_FORN = ['Location & Catering','Fiori & Decorazioni','Fotografia & Video','Abbigliamento','Stampa & Design','Musica & Intrattenimento','Altro']
const CATEGORIE_SPESA = ['Location & Catering','Fiori & Decorazioni','Fotografia & Video','Abbigliamento','Stampa & Design','Musica & Intrattenimento','Altro']

const STATO_CONFIG: Record<StatoPagamento, { label: string; classes: string; next: string }> = {
  da_pagare: { label: 'Da pagare', classes: 'bg-[#F8EFED] text-[#994C42] border border-red-100', next: 'Versa acconto →' },
  acconto_versato: { label: 'Acconto versato', classes: 'bg-[#F8F3E9] text-[#806330] border border-amber-100', next: 'Salda →' },
  saldato: { label: 'Saldato', classes: 'bg-[#F0F3ED] text-[#496248] border border-green-100', next: '' },
}

const inputClass = 'w-full h-11 px-3 rounded-xl border border-[#ece8e0] bg-[#F8F6F1] text-sm text-[#2a1f1a] focus:outline-none focus:ring-2 focus:ring-[#AD5138]/30 focus:border-[#AD5138] transition-all'
const labelClass = 'block text-xs font-medium text-[#7A4A3A] mb-1.5 uppercase tracking-wide'

interface FornForm {
  nome: string
  categoria: string
  contatto: string
  servizio: string
  preventivo: number
  acconto_pagato: number
  data_acconto: string
  data_scadenza_saldo: string
  stato_pagamento: StatoPagamento
  note: string
}

interface SpesaForm {
  descrizione: string
  importo: string
  quantita: number
  prezzo_unitario: string
  data: string
  stato: SpesaStato
  categoria: string
  note: string
  fornitore_id: string
}

function getTotaleSpese(fornitoreId: string, spese: Spesa[]): number {
  return spese
    .filter(s => s.fornitore_ids && s.fornitore_ids.includes(fornitoreId))
    .reduce((sum, s) => sum + ((s.prezzo_unitario ?? 0) * (s.quantita ?? 1)), 0)
}

export default function FornitoriSpesePage() {
  const { toasts, addToast, removeToast } = useToast()

  const { data: fornitori, loading, error, lastUpdated, refresh } =
    useAirtablePolling<Fornitore[]>(() => fetch('/api/fornitori').then(r => r.json()))

  const { data: spese, refresh: refreshSpese } =
    useAirtablePolling<Spesa[]>(() => fetch('/api/spese').then(r => r.json()))

  const fornitoriList = fornitori ?? []
  const speseList = spese ?? []

  const [searchFornitori, setSearchFornitori] = useState('')
  const filteredFornitori = fornitoriList.filter(f =>
    f.nome.toLowerCase().includes(searchFornitori.toLowerCase())
  )

  const [fornModal, setFornModal] = useState(false)
  const [spesaModal, setSpesaModal] = useState(false)
  const [editForn, setEditForn] = useState<Fornitore | null>(null)

  // Filtri log spese
  const [filtroCategoria, setFiltroCategoria] = useState<string>('tutte')
  const [filtroDataDa, setFiltroDataDa] = useState<string>('')

  const categorieSpeseUniche = Array.from(new Set(speseList.map(s => s.categoria).filter(Boolean)))

  const speseFiltrate = speseList.filter(s => {
    const matchCat = filtroCategoria === 'tutte' || s.categoria === filtroCategoria
    const matchData = !filtroDataDa || (s.data && s.data >= filtroDataDa)
    return matchCat && matchData
  })

  const defaultFornForm = (): FornForm => ({
    nome: '',
    categoria: 'Altro',
    contatto: '',
    servizio: '',
    preventivo: 0,
    acconto_pagato: 0,
    data_acconto: '',
    data_scadenza_saldo: '',
    stato_pagamento: 'da_pagare',
    note: '',
  })

  const defaultSpesaForm = (): SpesaForm => ({
    descrizione: '',
    importo: '',
    quantita: 1,
    prezzo_unitario: '',
    data: new Date().toISOString().split('T')[0],
    stato: 'pagato',
    categoria: 'Altro',
    note: '',
    fornitore_id: '',
  })

  const [fornForm, setFornForm] = useState<FornForm>(defaultFornForm())
  const [spesaForm, setSpesaForm] = useState<SpesaForm>(defaultSpesaForm())

  const refreshAll = () => {
    refresh()
    refreshSpese()
  }

  async function handleFornSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      if (editForn) {
        const res = await fetch('/api/fornitori', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editForn.id, ...fornForm }),
        })
        if (!res.ok) throw new Error('Errore durante la modifica')
        addToast('Fornitore aggiornato', 'success')
      } else {
        const res = await fetch('/api/fornitori', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(fornForm),
        })
        if (!res.ok) throw new Error('Errore durante la creazione')
        addToast('Fornitore aggiunto', 'success')
      }
      setFornModal(false)
      setEditForn(null)
      setFornForm(defaultFornForm())
      refreshAll()
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Errore sconosciuto', 'error')
    }
  }

  async function handleSpesaSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const importoNum = parseFloat(spesaForm.importo) || 0
      const prezzoNum = parseFloat(spesaForm.prezzo_unitario) || null
      const body: Partial<Spesa> = {
        descrizione: spesaForm.descrizione,
        importo: prezzoNum ? prezzoNum * spesaForm.quantita : importoNum,
        quantita: spesaForm.quantita,
        prezzo_unitario: prezzoNum,
        data: spesaForm.data || null,
        stato: spesaForm.stato,
        categoria: spesaForm.categoria,
        note: spesaForm.note || null,
        fornitore_ids: spesaForm.fornitore_id ? [spesaForm.fornitore_id] : [],
      }
      const res = await fetch('/api/spese', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('Errore durante la creazione della spesa')
      addToast('Spesa registrata', 'success')
      setSpesaModal(false)
      setSpesaForm(defaultSpesaForm())
      refreshAll()
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Errore sconosciuto', 'error')
    }
  }

  async function toggleSpesaStato(spesa: Spesa) {
    try {
      const next: SpesaStato = spesa.stato === 'da_pagare' ? 'pagato' : 'da_pagare'
      const res = await fetch('/api/spese', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: spesa.id, stato: next }),
      })
      if (!res.ok) throw new Error('Errore aggiornamento stato')
      refreshAll()
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Errore sconosciuto', 'error')
    }
  }

  async function deleteForn(id: string) {
    const forn = fornitoriList.find((f) => f.id === id)
    const res = await fetch('/api/fornitori', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (!res.ok) { addToast('Errore durante eliminazione', 'error'); return }
    setFornModal(false)
    setEditForn(null)
    refreshAll()
    addToast(`${forn?.nome ?? 'Fornitore'} eliminato`, 'success', {
      duration: 6000,
      action: {
        label: 'Annulla',
        onClick: async () => {
          if (!forn) return
          const { id: _fId, ...data } = forn
          const res = await fetch('/api/fornitori', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
          refreshAll()
          addToast(res.ok ? 'Fornitore ripristinato' : 'Ripristino fallito, riprova', res.ok ? 'success' : 'error')
        },
      },
    })
  }

  async function deleteSpesa(id: string) {
    const spesa = speseList.find((s) => s.id === id)
    const res = await fetch('/api/spese', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (!res.ok) { addToast('Errore durante eliminazione', 'error'); return }
    refreshAll()
    addToast(`${spesa?.descrizione ?? 'Spesa'} eliminata`, 'success', {
      duration: 6000,
      action: {
        label: 'Annulla',
        onClick: async () => {
          if (!spesa) return
          const { id: _sId, ...data } = spesa
          const res = await fetch('/api/spese', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
          refreshAll()
          addToast(res.ok ? 'Spesa ripristinata' : 'Ripristino fallito, riprova', res.ok ? 'success' : 'error')
        },
      },
    })
  }

  async function advancePagamento(f: Fornitore) {
    try {
      const next: StatoPagamento =
        f.stato_pagamento === 'da_pagare'
          ? 'acconto_versato'
          : f.stato_pagamento === 'acconto_versato'
          ? 'saldato'
          : 'da_pagare'
      const res = await fetch('/api/fornitori', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: f.id, stato_pagamento: next }),
      })
      if (!res.ok) throw new Error('Errore aggiornamento pagamento')
      refreshAll()
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Errore sconosciuto', 'error')
    }
  }

  function openEditForn(f: Fornitore) {
    setEditForn(f)
    setFornForm({
      nome: f.nome,
      categoria: f.categoria,
      contatto: f.contatto ?? '',
      servizio: f.servizio ?? '',
      preventivo: f.preventivo,
      acconto_pagato: f.acconto_pagato,
      data_acconto: f.data_acconto ?? '',
      data_scadenza_saldo: f.data_scadenza_saldo ?? '',
      stato_pagamento: f.stato_pagamento,
      note: f.note ?? '',
    })
    setFornModal(true)
  }

  const totalSpeso =
    fornitoriList.reduce((s, f) => s + f.acconto_pagato, 0) +
    speseList
      .filter(s => s.stato === 'pagato' && (!s.fornitore_ids || s.fornitore_ids.length === 0))
      .reduce((s, sp) => s + sp.importo, 0)
  const totalDaPagare =
    fornitoriList.reduce((s, f) => s + saldoFornitore(f), 0) +
    speseList
      .filter(s => s.stato === 'da_pagare' && (!s.fornitore_ids || s.fornitore_ids.length === 0))
      .reduce((s, sp) => s + sp.importo, 0)

  if (error && !fornitori) return <ResourceUnavailablePage title="Fornitori e spese" onRetry={refreshAll} />

  return (
    <AppShell>
      <SearchParamSync onQuery={setSearchFornitori} />
      <OpenOnNewParam path="/fornitori" onOpen={() => { setEditForn(null); setFornForm(defaultFornForm()); setFornModal(true) }} />
      <div className="page-content">

        {/* Header */}
        <div className="flex items-center justify-between mb-5 pt-2">
          <div>
            <h1 className="page-title">Fornitori & Spese</h1>
            <div className="flex items-center gap-3 mt-0.5">
              <p className="text-xs text-[#78695F]">{fornitoriList.length} fornitori · {speseList.length} spese</p>
              <DataFreshness lastUpdated={lastUpdated} loading={loading} error={error} onRefresh={refreshAll} />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { setSpesaForm(defaultSpesaForm()); setSpesaModal(true) }}
              className="flex items-center gap-1 bg-white border border-[#ece8e0] text-[#7A4A3A] text-xs font-semibold px-3 h-9 rounded-xl hover:border-[#AD5138]/40 transition-all tap-target"
            >
              <Receipt aria-hidden="true" size={13} /> Spesa
            </button>
            <button
              onClick={() => { setEditForn(null); setFornForm(defaultFornForm()); setFornModal(true) }}
              className="flex items-center gap-1.5 bg-[#AD5138] hover:bg-[#903F2B] text-white text-sm font-semibold px-4 h-9 rounded-xl  transition-all tap-target"
            >
              <Plus aria-hidden="true" size={15} /> Fornitore
            </button>
          </div>
        </div>

        {/* Summary */}
        {(fornitoriList.length > 0 || speseList.length > 0) && (
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="bg-[#f0f4ea] rounded-2xl p-4 border border-[#dde8d0]">
              <p className="text-2xl font-bold text-[#5F704F] tabular-nums">{formatCurrency(totalSpeso)}</p>
              <p className="text-xs text-[#6b8a50] font-medium mt-1 uppercase tracking-wide">Già pagato</p>
            </div>
            <div className="bg-[#F7EBE4] rounded-2xl p-4 border border-[#ece8e0]">
              <p className="text-2xl font-bold text-[#AD5138] tabular-nums">{formatCurrency(totalDaPagare)}</p>
              <p className="text-xs text-[#97513D] font-medium mt-1 uppercase tracking-wide">Da pagare</p>
            </div>
          </div>
        )}

        {/* Fornitori section */}
        {loading && !fornitori ? (
          <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="skeleton h-24 rounded-2xl" />)}</div>
        ) : (
          <>
            <p className="text-xs uppercase tracking-[0.15em] font-semibold text-[#78695F] mb-3 px-1">
              Fornitori ({fornitoriList.length})
            </p>
            <div className="flex items-center gap-2 bg-white border border-[#ece8e0] rounded-xl px-3 py-2.5 mb-3">
              <Search aria-hidden="true" size={15} className="text-[#78695F] flex-shrink-0" />
              <input
                value={searchFornitori}
                onChange={e => setSearchFornitori(e.target.value)}
                aria-label="Cerca nella sezione"
                placeholder="Cerca fornitore…"
                className="flex-1 text-sm bg-transparent outline-none text-[#2a1f1a] placeholder:text-[#78695F]"
              />
              {searchFornitori && <button aria-label="Cancella ricerca" onClick={() => setSearchFornitori('')}><X aria-hidden="true" size={13} className="text-[#78695F]" /></button>}
            </div>
            <div className="space-y-3 mb-8">
              {fornitoriList.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center bg-white rounded-2xl border border-[#ece8e0]">

                  <p className="text-sm font-medium text-[#7A4A3A]">Nessun fornitore</p>
                </div>
              ) : filteredFornitori.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center bg-white rounded-2xl border border-[#ece8e0]">
                  <span className="text-3xl mb-2">🔍</span>
                  <p className="text-sm font-medium text-[#7A4A3A]">Nessun fornitore corrisponde alla ricerca</p>
                </div>
              ) : filteredFornitori.map(f => {
                const cfg = STATO_CONFIG[f.stato_pagamento]
                const saldo = saldoFornitore(f)
                const totaleSpese = getTotaleSpese(f.id, speseList)
                return (
                  <div key={f.id} className="bg-white rounded-2xl border border-[#ece8e0] p-4 ">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[#2a1f1a] text-sm">{f.nome}</p>
                        <p className="text-xs text-[#78695F] mt-0.5">{f.categoria}{f.servizio && ` · ${f.servizio}`}</p>
                        {totaleSpese > 0 && (
                          <span className="text-xs text-gray-500">Spese: €{totaleSpese.toFixed(2)}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-medium', cfg.classes)}>{cfg.label}</span>
                        <button aria-label="Modifica fornitore" onClick={() => openEditForn(f)} className="w-7 h-7 rounded-lg flex items-center justify-center text-[#78695F] hover:bg-[#f5f0e8] text-xs"><PencilSimpleIcon aria-hidden="true" size={17} /></button>
                      </div>
                    </div>
                    <div className="flex gap-4 text-xs mb-2">
                      <div><p className="text-[#78695F]">Totale</p><p className="font-semibold text-[#2a1f1a] tabular-nums">{formatCurrency(f.preventivo)}</p></div>
                      <div><p className="text-[#78695F]">Pagato</p><p className="font-semibold text-[#5F704F] tabular-nums">{formatCurrency(f.acconto_pagato)}</p></div>
                      <div><p className="text-[#78695F]">Saldo</p><p className={cn('font-semibold tabular-nums', saldo > 0 ? 'text-[#AD5138]' : 'text-[#5F704F]')}>{formatCurrency(saldo)}</p></div>
                    </div>
                    {f.preventivo > 0 && (
                      <div className="h-1.5 bg-[#f5f0e8] rounded-full overflow-hidden mb-2">
                        <div className="h-full bg-[#5F704F] rounded-full" style={{ width: `${Math.min(100, (f.acconto_pagato / f.preventivo) * 100)}%` }} />
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      {f.contatto && (
                        <a href={`tel:${f.contatto}`} className="flex items-center gap-1 text-xs text-[#78695F] hover:text-[#AD5138]">
                          <Phone aria-hidden="true" size={11} />{f.contatto}
                        </a>
                      )}
                      {f.data_scadenza_saldo && (
                        <span className="text-xs text-[#78695F]">Scad. {formatDate(f.data_scadenza_saldo)}</span>
                      )}
                      {f.stato_pagamento !== 'saldato' && (
                        <button onClick={() => advancePagamento(f)} className="ml-auto text-xs text-[#AD5138] font-medium hover:underline">
                          {cfg.next}
                        </button>
                      )}
                    </div>
                    <div className="mt-2 text-xs text-[#78695F]">
                      <span className="font-medium">Note: </span>
                      <InlineEdit
                        value={f.note ?? ''}
                        placeholder="Aggiungi nota…"
                        type="textarea"
                        onSave={async (val) => {
                          const res = await fetch('/api/fornitori', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: f.id, note: val }),
                          })
                          refresh()
                          if (!res.ok) throw new Error('Salvataggio nota fallito')
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Spese log section */}
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="text-xs uppercase tracking-[0.15em] font-semibold text-[#78695F]">
                Log spese ({speseFiltrate.length}{speseFiltrate.length !== speseList.length ? `/${speseList.length}` : ''})
              </p>
              <button
                onClick={() => { setSpesaForm(defaultSpesaForm()); setSpesaModal(true) }}
                className="text-[11px] text-[#AD5138] font-medium hover:underline flex items-center gap-1"
              >
                <Plus aria-hidden="true" size={11} /> Aggiungi
              </button>
            </div>

            {/* Filtri log spese */}
            <div className="flex gap-2 mb-3">
              <select
                value={filtroCategoria}
                onChange={e => setFiltroCategoria(e.target.value)}
                className="flex-1 h-9 px-3 rounded-xl border border-[#ece8e0] bg-[#F8F6F1] text-xs text-[#2a1f1a] focus:outline-none focus:ring-2 focus:ring-[#AD5138]/30 focus:border-[#AD5138] transition-all"
              >
                <option value="tutte">Tutte le categorie</option>
                {categorieSpeseUniche.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="date"
                value={filtroDataDa}
                onChange={e => setFiltroDataDa(e.target.value)}
                placeholder="Da data"
                className="h-9 px-3 rounded-xl border border-[#ece8e0] bg-[#F8F6F1] text-xs text-[#2a1f1a] focus:outline-none focus:ring-2 focus:ring-[#AD5138]/30 focus:border-[#AD5138] transition-all"
              />
              {(filtroCategoria !== 'tutte' || filtroDataDa) && (
                <button
                  onClick={() => { setFiltroCategoria('tutte'); setFiltroDataDa('') }}
                  className="h-9 px-3 rounded-xl border border-[#ece8e0] text-xs text-[#78695F] hover:text-[#AD5138] hover:border-[#AD5138]/40 transition-all"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="space-y-2">
              {speseFiltrate.length === 0 ? (
                <div className="flex flex-col items-center py-8 text-center bg-white rounded-2xl border border-[#ece8e0]">
                  <span className="text-3xl mb-2">🧾</span>
                  <p className="text-sm font-medium text-[#7A4A3A]">
                    {speseList.length === 0 ? 'Nessuna spesa registrata' : 'Nessuna spesa corrisponde ai filtri'}
                  </p>
                  {speseList.length === 0 && <p className="text-xs text-[#78695F] mt-1">Aggiungi la prima spesa</p>}
                </div>
              ) : speseFiltrate.map(s => {
                const isPaid = s.stato === 'pagato'
                return (
                  <div key={s.id} className="bg-white rounded-2xl border border-[#ece8e0] p-4  flex items-center gap-3">
                    <button
                      onClick={() => toggleSpesaStato(s)}
                      className={cn('w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold transition-all',
                        isPaid ? 'bg-[#F0F3ED] text-[#496248]' : 'bg-[#f5f0e8] text-[#78695F] hover:bg-[#F7EBE4]')}
                    >
                      {isPaid ? '✓' : '○'}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#2a1f1a] truncate">{s.descrizione}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-xs text-[#78695F]">{s.categoria}</span>
                        {s.data && <span className="text-xs text-[#78695F]">· {formatDate(s.data)}</span>}
                        {s.quantita > 1 && s.prezzo_unitario && (
                          <span className="text-xs text-[#78695F]">· {s.quantita}× {formatCurrency(s.prezzo_unitario)}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={cn('text-sm font-bold tabular-nums', isPaid ? 'text-[#5F704F]' : 'text-[#AD5138]')}>
                        {formatCurrency(s.importo)}
                      </p>
                      <button onClick={() => deleteSpesa(s.id)} className="text-xs text-[#78695F] hover:text-red-400 mt-0.5">
                        elimina
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* Modal Fornitore */}
        <Modal
          open={fornModal}
          onClose={() => { setFornModal(false); setEditForn(null); setFornForm(defaultFornForm()) }}
          title={editForn ? 'Modifica fornitore' : 'Nuovo fornitore'}
          size="md"
        >
          <form onSubmit={handleFornSubmit} className="space-y-4">
            <div>
              <label htmlFor="fornitori-field-1" className={labelClass}>Nome</label>
              <input id="fornitori-field-1"
                value={fornForm.nome}
                required
                onChange={e => setFornForm(p => ({ ...p, nome: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fornitori-field-15" className={labelClass}>Categoria</label>
              <Select value={fornForm.categoria} onValueChange={v => setFornForm(p => ({ ...p, categoria: v ?? 'Altro' }))}>
                <SelectTrigger id="fornitori-field-15" className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIE_FORN.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="fornitori-field-2" className={labelClass}>Servizio</label>
              <input id="fornitori-field-2"
                value={fornForm.servizio}
                onChange={e => setFornForm(p => ({ ...p, servizio: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fornitori-field-3" className={labelClass}>Contatto (telefono)</label>
              <input id="fornitori-field-3"
                value={fornForm.contatto}
                onChange={e => setFornForm(p => ({ ...p, contatto: e.target.value }))}
                placeholder="+39..."
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fornitori-field-4" className={labelClass}>Preventivo (€)</label>
                <input id="fornitori-field-4"
                  type="number"
                  min={0}
                  step="0.01"
                  value={fornForm.preventivo}
                  onChange={e => setFornForm(p => ({ ...p, preventivo: parseFloat(e.target.value) || 0 }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="fornitori-field-5" className={labelClass}>Acconto (€)</label>
                <input id="fornitori-field-5"
                  type="number"
                  min={0}
                  step="0.01"
                  value={fornForm.acconto_pagato}
                  onChange={e => setFornForm(p => ({ ...p, acconto_pagato: parseFloat(e.target.value) || 0 }))}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fornitori-field-6" className={labelClass}>Data acconto</label>
                <input id="fornitori-field-6"
                  type="date"
                  value={fornForm.data_acconto}
                  onChange={e => setFornForm(p => ({ ...p, data_acconto: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="fornitori-field-7" className={labelClass}>Scadenza saldo</label>
                <input id="fornitori-field-7"
                  type="date"
                  value={fornForm.data_scadenza_saldo}
                  onChange={e => setFornForm(p => ({ ...p, data_scadenza_saldo: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="fornitori-field-16" className={labelClass}>Stato pagamento</label>
              <Select
                value={fornForm.stato_pagamento}
                onValueChange={v => setFornForm(p => ({ ...p, stato_pagamento: (v ?? 'da_pagare') as StatoPagamento }))}
              >
                <SelectTrigger id="fornitori-field-16" className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="da_pagare">Da pagare</SelectItem>
                  <SelectItem value="acconto_versato">Acconto versato</SelectItem>
                  <SelectItem value="saldato">Saldato</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="fornitori-field-8" className={labelClass}>Note</label>
              <input id="fornitori-field-8"
                value={fornForm.note}
                onChange={e => setFornForm(p => ({ ...p, note: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div className="pt-2">
              <Button type="submit" className="w-full h-11 bg-[#AD5138] hover:bg-[#903F2B] text-white font-semibold rounded-xl ">
                {editForn ? 'Salva modifiche' : 'Aggiungi fornitore'}
              </Button>
              {editForn && (
                <button
                  type="button"
                  onClick={() => deleteForn(editForn.id)}
                  className="w-full mt-2 h-9 text-[#994C42] text-sm hover:bg-[#F8EFED] rounded-xl transition-colors"
                >
                  Elimina fornitore
                </button>
              )}
            </div>
          </form>
        </Modal>

        {/* Modal Spesa */}
        <Modal
          open={spesaModal}
          onClose={() => { setSpesaModal(false); setSpesaForm(defaultSpesaForm()) }}
          title="Nuova spesa"
          size="md"
        >
          <form onSubmit={handleSpesaSubmit} className="space-y-4">
            <div>
              <label htmlFor="fornitori-field-9" className={labelClass}>Descrizione</label>
              <input id="fornitori-field-9"
                value={spesaForm.descrizione}
                required
                onChange={e => setSpesaForm(p => ({ ...p, descrizione: e.target.value }))}
                placeholder="es. Bomboniere personalizzate"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fornitori-field-10" className={labelClass}>Prezzo unitario (€)</label>
                <input id="fornitori-field-10"
                  type="number"
                  min={0}
                  step="0.01"
                  value={spesaForm.prezzo_unitario}
                  onChange={e => setSpesaForm(p => ({ ...p, prezzo_unitario: e.target.value }))}
                  placeholder="0.00"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="fornitori-field-11" className={labelClass}>Quantità</label>
                <input id="fornitori-field-11"
                  type="number"
                  min={1}
                  value={spesaForm.quantita}
                  onChange={e => setSpesaForm(p => ({ ...p, quantita: parseInt(e.target.value) || 1 }))}
                  className={inputClass}
                />
              </div>
            </div>
            {spesaForm.prezzo_unitario && spesaForm.quantita > 1 && (
              <div className="bg-[#F7EBE4] rounded-xl px-3 py-2 text-sm text-[#AD5138] font-medium">
                Totale calcolato: {formatCurrency(parseFloat(spesaForm.prezzo_unitario) * spesaForm.quantita)}
              </div>
            )}
            {!spesaForm.prezzo_unitario && (
              <div>
                <label htmlFor="fornitori-field-12" className={labelClass}>Importo totale (€)</label>
                <input id="fornitori-field-12"
                  type="number"
                  min={0}
                  step="0.01"
                  value={spesaForm.importo}
                  onChange={e => setSpesaForm(p => ({ ...p, importo: e.target.value }))}
                  placeholder="0.00"
                  className={inputClass}
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fornitori-field-17" className={labelClass}>Categoria</label>
                <Select value={spesaForm.categoria} onValueChange={v => setSpesaForm(p => ({ ...p, categoria: v ?? 'Altro' }))}>
                  <SelectTrigger id="fornitori-field-17" className={inputClass}><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIE_SPESA.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <label htmlFor="fornitori-field-18" className={labelClass}>Stato</label>
                <Select value={spesaForm.stato} onValueChange={v => setSpesaForm(p => ({ ...p, stato: (v ?? 'da_pagare') as SpesaStato }))}>
                  <SelectTrigger id="fornitori-field-18" className={inputClass}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pagato">Pagato</SelectItem>
                    <SelectItem value="da_pagare">Da pagare</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label htmlFor="fornitori-field-13" className={labelClass}>Data</label>
              <input id="fornitori-field-13"
                type="date"
                value={spesaForm.data}
                onChange={e => setSpesaForm(p => ({ ...p, data: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="fornitori-field-19" className={labelClass}>Fornitore (opzionale)</label>
              <Select value={spesaForm.fornitore_id} onValueChange={v => setSpesaForm(p => ({ ...p, fornitore_id: v ?? '' }))}>
                <SelectTrigger id="fornitori-field-19" className={inputClass}><SelectValue placeholder="— nessuno —" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">— nessuno —</SelectItem>
                  {fornitoriList.map(f => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="fornitori-field-14" className={labelClass}>Note</label>
              <input id="fornitori-field-14"
                value={spesaForm.note}
                onChange={e => setSpesaForm(p => ({ ...p, note: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div className="pt-2">
              <Button type="submit" className="w-full h-11 bg-[#AD5138] hover:bg-[#903F2B] text-white font-semibold rounded-xl ">
                Registra spesa
              </Button>
            </div>
          </form>
        </Modal>

        <ToastContainer toasts={toasts} onRemove={removeToast} />
      </div>
    </AppShell>
  )
}
