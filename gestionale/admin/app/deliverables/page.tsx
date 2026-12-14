'use client'
import { PencilSimpleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { OpenOnNewParam } from '@/components/ui/OpenOnNewParam'
import { SearchParamSync } from '@/components/ui/SearchParamSync'
import { ResourceUnavailablePage } from '@/components/ui/ResourceUnavailablePage'
import { AppShell } from '@/components/layout/AppShell'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Deliverable, DeliverableStatus } from '@/types'
import { cn, formatDate } from '@/lib/utils'
import { PlusIcon as Plus, MagnifyingGlassIcon as Search, XIcon as X } from '@phosphor-icons/react'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { DataFreshness } from '@/components/ui/DataFreshness'
import { ToastContainer } from '@/components/ui/Toast'
import { useToast } from '@/hooks/useToast'

const STATUS_ORDER: DeliverableStatus[] = ['ideazione', 'design', 'sviluppo', 'produzione', 'completato']
const STATUS_CONFIG: Record<DeliverableStatus, { label: string; color: string; bg: string }> = {
  ideazione: { label: 'Ideazione', color: 'text-[#78695F]', bg: 'bg-[#f5f0e8]' },
  design: { label: 'Design', color: 'text-[#78695F]', bg: 'bg-[#F2EEE8]' },
  sviluppo: { label: 'Sviluppo', color: 'text-[#78695F]', bg: 'bg-[#F2EEE8]' },
  produzione: { label: 'Produzione', color: 'text-[#806330]', bg: 'bg-[#F8F3E9]' },
  completato: { label: 'Completato', color: 'text-[#496248]', bg: 'bg-[#F0F3ED]' },
}
const STATUS_PROGRESS: Record<DeliverableStatus, number> = {
  ideazione: 10,
  design: 30,
  sviluppo: 60,
  produzione: 85,
  completato: 100,
}
const CATEGORIE = ['digitale', 'stampa', 'decor', 'admin']

function getProgress(status: DeliverableStatus): number {
  return STATUS_PROGRESS[status] ?? 0
}

function getScadenzaClass(dataScadenza: string | undefined): string {
  if (!dataScadenza) return 'text-gray-400'
  const giorni = Math.ceil((new Date(dataScadenza).getTime() - Date.now()) / 86400000)
  if (giorni < 0) return 'text-[#994C42] font-semibold'
  if (giorni <= 7) return 'text-[#806330] font-medium'
  return 'text-gray-500'
}

const inputClass = 'w-full h-11 px-3 rounded-xl border border-[#ece8e0] bg-[#F8F6F1] text-sm text-[#2a1f1a] focus:outline-none focus:ring-2 focus:ring-[#AD5138]/30 focus:border-[#AD5138] transition-all'
const labelClass = 'block text-xs font-medium text-[#7A4A3A] mb-1.5 uppercase tracking-wide'

interface DelivForm {
  nome: string
  categoria: string
  status: DeliverableStatus
  priorita: number
  descrizione: string
  data_scadenza: string
  note: string
}

export default function DeliverablesPage() {
  const { data: deliverables, loading, error, lastUpdated, refresh } =
    useAirtablePolling<Deliverable[]>(() => fetch('/api/deliverables').then(r => r.json()))

  const deliverableList = deliverables ?? []
  const { toasts, addToast, removeToast } = useToast()

  const [search, setSearch] = useState('')
  const [activeStatus, setActiveStatus] = useState<DeliverableStatus | 'tutti'>('tutti')

  const filteredDeliverables = deliverableList.filter(d => {
    const matchSearch = d.nome.toLowerCase().includes(search.toLowerCase())
    const matchStatus = activeStatus === 'tutti' || d.status === activeStatus
    return matchSearch && matchStatus
  })

  const [modalOpen, setModalOpen] = useState(false)
  const [editItem, setEditItem] = useState<Deliverable | null>(null)

  const defaultForm = (): DelivForm => ({
    nome: '', categoria: 'digitale', status: 'ideazione',
    priorita: 3, descrizione: '', data_scadenza: '', note: '',
  })
  const [form, setForm] = useState<DelivForm>(defaultForm())

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const body: Partial<Deliverable> = {
      nome: form.nome,
      categoria: form.categoria,
      status: form.status,
      priorita: form.priorita,
      descrizione: form.descrizione || null,
      data_scadenza: form.data_scadenza || null,
      note: form.note || null,
    }
    try {
      if (editItem) {
        const res = await fetch('/api/deliverables', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editItem.id, ...body }),
        })
        if (!res.ok) {
          const body2 = await res.json().catch(() => ({}))
          throw new Error(body2?.error ?? 'Errore durante l\'operazione')
        }
        addToast('Attività aggiornata', 'success')
      } else {
        const res = await fetch('/api/deliverables', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) {
          const body2 = await res.json().catch(() => ({}))
          throw new Error(body2?.error ?? 'Errore durante l\'operazione')
        }
        addToast('Attività creata', 'success')
      }
      setModalOpen(false)
      setEditItem(null)
      setForm(defaultForm())
      refresh()
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Operazione fallita', 'error')
    }
  }

  async function advanceStatus(item: Deliverable) {
    const idx = STATUS_ORDER.indexOf(item.status)
    if (idx >= STATUS_ORDER.length - 1) return
    const next = STATUS_ORDER[idx + 1]
    try {
      const res = await fetch('/api/deliverables', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, status: next }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error ?? 'Errore durante l\'operazione')
      }
      addToast(`${item.nome} → ${STATUS_CONFIG[next].label}`, 'success')
      refresh()
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Errore avanzamento status', 'error')
    }
  }

  async function deleteItem(id: string) {
    const item = deliverableList.find((d) => d.id === id)
    const res = await fetch('/api/deliverables', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (!res.ok) { addToast('Eliminazione fallita', 'error'); return }
    setModalOpen(false)
    setEditItem(null)
    refresh()
    addToast(`${item?.nome ?? 'Attività'} eliminato`, 'success', {
      duration: 6000,
      action: {
        label: 'Annulla',
        onClick: async () => {
          if (!item) return
          const { id: _dId, ...data } = item
          const res = await fetch('/api/deliverables', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
          refresh()
          addToast(res.ok ? 'Attività ripristinata' : 'Ripristino fallito, riprova', res.ok ? 'success' : 'error')
        },
      },
    })
  }

  function openEdit(d: Deliverable) {
    setEditItem(d)
    setForm({
      nome: d.nome,
      categoria: d.categoria,
      status: d.status,
      priorita: d.priorita,
      descrizione: d.descrizione ?? '',
      data_scadenza: d.data_scadenza ?? '',
      note: d.note ?? '',
    })
    setModalOpen(true)
  }

  const completati = deliverableList.filter(d => d.status === 'completato').length
  const pctCompleto = deliverableList.length > 0 ? Math.round((completati / deliverableList.length) * 100) : 0

  // Sort: by priorita first, then by data_scadenza
  const sorted = [...filteredDeliverables].sort((a, b) => {
    if (a.priorita !== b.priorita) return (a.priorita ?? 99) - (b.priorita ?? 99)
    if (!a.data_scadenza) return 1
    if (!b.data_scadenza) return -1
    return new Date(a.data_scadenza).getTime() - new Date(b.data_scadenza).getTime()
  })

  const grouped = sorted.reduce((acc, d) => {
    if (!acc[d.categoria]) acc[d.categoria] = []
    acc[d.categoria].push(d)
    return acc
  }, {} as Record<string, Deliverable[]>)

  if (error && !deliverables) return <ResourceUnavailablePage title="Attività" onRetry={refresh} />

  return (
    <AppShell>
      <SearchParamSync onQuery={setSearch} />
      <OpenOnNewParam path="/deliverables" onOpen={() => { setEditItem(null); setForm(defaultForm()); setModalOpen(true) }} />
      <div className="page-content">
        <div className="flex items-center justify-between mb-5 pt-2">
          <div>
            <h1 className="page-title">Attività</h1>
            <p className="text-xs text-[#78695F] mt-0.5">{completati}/{deliverableList.length} completati</p>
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
            onClick={() => { setEditItem(null); setForm(defaultForm()); setModalOpen(true) }}
            className="flex items-center gap-1.5 bg-[#AD5138] hover:bg-[#903F2B] text-white text-sm font-semibold px-4 h-9 rounded-xl  transition-all tap-target"
          >
            <Plus aria-hidden="true" size={15} /> Aggiungi
          </button>
        </div>

        {/* Overall progress */}
        {deliverableList.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#ece8e0] p-4  mb-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs uppercase tracking-wide font-medium text-[#78695F]">Progresso totale</p>
              <p className="text-sm font-bold text-[#AD5138]">{pctCompleto}%</p>
            </div>
            <div className="h-3 bg-[#f5f0e8] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#AD5138] rounded-full animate-progress"
                style={{ width: `${pctCompleto}%` }}
              />
            </div>
          </div>
        )}

        {loading && deliverableList.length === 0 ? (
          <div className="space-y-2">{[0,1,2,3].map(i => <div key={i} className="skeleton h-20 rounded-2xl" />)}</div>
        ) : (
          <>
            <div className="space-y-2 mb-4">
              <div className="flex items-center gap-2 bg-white border border-[#ece8e0] rounded-xl px-3 py-2.5">
                <Search aria-hidden="true" size={15} className="text-[#78695F] flex-shrink-0" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  aria-label="Cerca nella sezione"
                placeholder="Cerca attività…"
                  className="flex-1 text-sm bg-transparent outline-none text-[#2a1f1a] placeholder:text-[#78695F]"
                />
                {search && <button aria-label="Cancella ricerca" onClick={() => setSearch('')}><X aria-hidden="true" size={13} className="text-[#78695F]" /></button>}
              </div>
              <div className="flex gap-2 flex-wrap">
                {(['tutti', ...STATUS_ORDER] as const).map(s => {
                  const count = s === 'tutti' ? deliverableList.length : deliverableList.filter(d => d.status === s).length
                  const label = s === 'tutti' ? `Tutti (${count})` : `${STATUS_CONFIG[s].label} (${count})`
                  return (
                    <button
                      key={s}
                      onClick={() => setActiveStatus(s)}
                      className={cn(
                        'text-xs px-3 py-1.5 rounded-full border transition-all',
                        activeStatus === s
                          ? 'bg-[#AD5138] text-white border-[#AD5138]'
                          : 'bg-white text-[#7A4A3A] border-[#ece8e0] hover:border-[#AD5138]',
                      )}
                    >{label}</button>
                  )
                })}
              </div>
            </div>
          <div className="space-y-5">
            {Object.entries(grouped).filter(([, catItems]) => catItems.length > 0).map(([cat, catItems]) => (
              <div key={cat}>
                <div className="flex items-center gap-2 mb-2 px-1">
                  <p className="text-xs uppercase tracking-[0.15em] font-semibold text-[#78695F]">{cat}</p>
                </div>
                <div className="space-y-2">
                  {catItems.map(item => {
                    const cfg = STATUS_CONFIG[item.status]
                    const done = item.status === 'completato'
                    const progress = getProgress(item.status)
                    return (
                      <div key={item.id} className={cn('bg-white rounded-2xl border border-[#ece8e0] p-4 ', done && 'opacity-70')}>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex-1 min-w-0">
                            <p className={cn('text-sm font-semibold text-[#2a1f1a]', done && 'line-through text-[#78695F]')}>
                              {item.nome}
                            </p>
                            {item.descrizione && (
                              <p className="text-xs text-[#78695F] mt-0.5 truncate">{item.descrizione}</p>
                            )}
                            {item.data_scadenza && (
                              <p className={cn('text-xs mt-0.5', getScadenzaClass(item.data_scadenza))}>
                                {formatDate(item.data_scadenza)}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              onClick={() => advanceStatus(item)}
                              disabled={done}
                              className={cn(
                                'text-[11px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap transition-all',
                                cfg.bg, cfg.color,
                                !done && 'hover:opacity-80 tap-target',
                              )}
                            >
                              {done ? '✓ ' : ''}{cfg.label}
                            </button>
                            <button
                              aria-label="Modifica"
                              onClick={() => openEdit(item)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#78695F] hover:bg-[#f5f0e8] text-xs"
                            ><PencilSimpleIcon aria-hidden="true" size={17} /></button>
                          </div>
                        </div>
                        {/* Progress bar from status percentage */}
                        <div className="h-1.5 bg-[#f5f0e8] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#AD5138] rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        {!done && (
                          <p className="text-xs text-[#78695F] mt-1.5">
                            Prossimo: {STATUS_CONFIG[STATUS_ORDER[STATUS_ORDER.indexOf(item.status) + 1]]?.label}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
            {filteredDeliverables.length === 0 && deliverableList.length > 0 && (
              <div className="flex flex-col items-center py-8 text-center">
                <p className="text-sm font-medium text-[#7A4A3A]">Nessuna attività corrisponde ai filtri</p>
              </div>
            )}
            {deliverableList.length === 0 && (
              <div className="flex flex-col items-center py-16 text-center">

                <p className="text-sm font-medium text-[#7A4A3A]">Nessuna attività</p>
                <p className="text-xs text-[#78695F] mt-1">Aggiungi il prima attività</p>
              </div>
            )}
          </div>
          </>
        )}

        <Modal
          open={modalOpen}
          onClose={() => { setModalOpen(false); setEditItem(null); setForm(defaultForm()) }}
          title={editItem ? 'Modifica attività' : 'Nuova attività'}
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="deliverables-field-1" className={labelClass}>Nome</label>
              <input id="deliverables-field-1"
                value={form.nome}
                required
                onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="deliverables-field-6" className={labelClass}>Categoria</label>
                <Select value={form.categoria} onValueChange={v => setForm(f => ({ ...f, categoria: v ?? 'admin' }))}>
                  <SelectTrigger id="deliverables-field-6" className={inputClass}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIE.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label htmlFor="deliverables-field-7" className={labelClass}>Stato</label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: (v ?? 'ideazione') as DeliverableStatus }))}>
                  <SelectTrigger id="deliverables-field-7" className={inputClass}><SelectValue>{STATUS_CONFIG[form.status].label}</SelectValue></SelectTrigger>
                  <SelectContent>
                    {STATUS_ORDER.map(s => (
                      <SelectItem key={s} value={s}>{STATUS_CONFIG[s].label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="deliverables-field-2" className={labelClass}>Priorità (1=alta)</label>
                <input id="deliverables-field-2"
                  type="number" min={1} max={5} value={form.priorita}
                  onChange={e => setForm(f => ({ ...f, priorita: parseInt(e.target.value, 10) || 3 }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="deliverables-field-3" className={labelClass}>Scadenza</label>
                <input id="deliverables-field-3"
                  type="date" value={form.data_scadenza}
                  onChange={e => setForm(f => ({ ...f, data_scadenza: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="deliverables-field-4" className={labelClass}>Descrizione</label>
              <textarea id="deliverables-field-4"
                value={form.descrizione}
                onChange={e => setForm(f => ({ ...f, descrizione: e.target.value }))}
                rows={3}
                className={inputClass + ' h-auto py-2 resize-none'}
                placeholder="Dettagli, brief, link..."
              />
            </div>
            <div>
              <label htmlFor="deliverables-field-5" className={labelClass}>Note</label>
              <input id="deliverables-field-5"
                value={form.note}
                onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div className="pt-2">
              <Button type="submit" className="w-full h-11 bg-[#AD5138] hover:bg-[#903F2B] text-white font-semibold rounded-xl ">
                {editItem ? 'Salva modifiche' : 'Aggiungi attività'}
              </Button>
              {editItem && (
                <button
                  type="button"
                  onClick={() => deleteItem(editItem.id)}
                  className="w-full mt-2 h-9 text-[#994C42] text-sm hover:bg-[#F8EFED] rounded-xl transition-colors"
                >
                  Elimina
                </button>
              )}
            </div>
          </form>
        </Modal>
      </div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </AppShell>
  )
}
