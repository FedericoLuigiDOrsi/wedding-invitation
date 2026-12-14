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
import type { ShoppingItem, ShoppingStato } from '@/types'
import { PlusIcon as Plus, CaretRightIcon as ChevronRight, MagnifyingGlassIcon as Search, XIcon as X } from '@phosphor-icons/react'
import { cn, formatCurrency } from '@/lib/utils'

const STATO_SEQUENCE: ShoppingStato[] = [
  'da_ordinare', 'ordinato', 'in_lavorazione', 'pronto', 'consegnato'
]
const STATO_CONFIG: Record<ShoppingStato, { label: string; color: string; bg: string }> = {
  da_ordinare: { label: 'Da ordinare', color: 'text-[#78695F]', bg: 'bg-[#f5f0e8]' },
  ordinato: { label: 'Ordinato', color: 'text-[#78695F]', bg: 'bg-[#F2EEE8]' },
  in_lavorazione: { label: 'In lavorazione', color: 'text-[#806330]', bg: 'bg-[#F8F3E9]' },
  pronto: { label: 'Pronto', color: 'text-[#78695F]', bg: 'bg-[#F2EEE8]' },
  consegnato: { label: 'Consegnato', color: 'text-[#496248]', bg: 'bg-[#F0F3ED]' },
}
const CATEGORIE = ['Stampa & Design', 'Fiori & Decorazioni', 'Abbigliamento', 'Catering', 'Musica', 'Altro']

const inputClass = 'w-full h-11 px-3 rounded-xl border border-[#ece8e0] bg-[#F8F6F1] text-sm text-[#2a1f1a] focus:outline-none focus:ring-2 focus:ring-[#AD5138]/30 focus:border-[#AD5138] transition-all'
const labelClass = 'block text-xs font-medium text-[#7A4A3A] mb-1.5 uppercase tracking-wide'

interface ItemForm {
  nome: string
  categoria: string
  quantita: number
  prezzo_unitario: string
  da_personalizzare: boolean
  note: string
  stato: ShoppingStato
}

export default function ShoppingPage() {
  const { data: items, loading, error, lastUpdated, refresh } =
    useAirtablePolling<ShoppingItem[]>(() => fetch('/api/shopping').then(r => r.json()))

  const itemList = items ?? []
  const { toasts, addToast, removeToast } = useToast()

  const [search, setSearch] = useState('')
  const filteredItems = search.trim()
    ? itemList.filter(i => i.nome.toLowerCase().includes(search.toLowerCase()))
    : itemList

  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<ShoppingItem | null>(null)

  const defaultForm = (): ItemForm => ({
    nome: '', categoria: 'Stampa & Design', quantita: 1,
    prezzo_unitario: '', da_personalizzare: false, note: '', stato: 'da_ordinare',
  })
  const [form, setForm] = useState<ItemForm>(defaultForm())

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const prezzoNum = parseFloat(form.prezzo_unitario) || null
    const body: Partial<ShoppingItem> = {
      nome: form.nome,
      categoria: form.categoria,
      quantita: form.quantita,
      prezzo_unitario: prezzoNum,
      costo: prezzoNum ? prezzoNum * form.quantita : null,
      da_personalizzare: form.da_personalizzare,
      note: form.note || null,
      stato: form.stato,
    }
    try {
      if (editItem) {
        const res = await fetch('/api/shopping', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editItem.id, ...body }),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        addToast('Articolo aggiornato', 'success')
      } else {
        const res = await fetch('/api/shopping', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        addToast('Articolo aggiunto', 'success')
      }
      setFormOpen(false)
      setEditItem(null)
      setForm(defaultForm())
      refresh()
    } catch {
      addToast('Errore nel salvataggio', 'error')
    }
  }

  async function advanceStato(item: ShoppingItem) {
    const currentIndex = STATO_SEQUENCE.indexOf(item.stato)
    if (currentIndex === STATO_SEQUENCE.length - 1) return
    const nextStato = STATO_SEQUENCE[currentIndex + 1]
    try {
      const res = await fetch('/api/shopping', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, stato: nextStato }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      refresh()
    } catch {
      addToast("Errore nell'aggiornamento stato", 'error')
    }
  }

  async function deleteItem(id: string) {
    const item = itemList.find((i) => i.id === id)
    const res = await fetch('/api/shopping', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    if (!res.ok) { addToast("Errore nell'eliminazione", 'error'); return }
    setFormOpen(false)
    setEditItem(null)
    refresh()
    addToast(`${item?.nome ?? 'Articolo'} eliminato`, 'success', {
      duration: 6000,
      action: {
        label: 'Annulla',
        onClick: async () => {
          if (!item) return
          const { id: _sId, ...data } = item
          const res = await fetch('/api/shopping', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
          refresh()
          addToast(res.ok ? 'Articolo ripristinato' : 'Ripristino fallito, riprova', res.ok ? 'success' : 'error')
        },
      },
    })
  }

  function openEdit(item: ShoppingItem) {
    setEditItem(item)
    setForm({
      nome: item.nome,
      categoria: item.categoria,
      quantita: item.quantita,
      prezzo_unitario: item.prezzo_unitario ? String(item.prezzo_unitario) : '',
      da_personalizzare: item.da_personalizzare,
      note: item.note ?? '',
      stato: item.stato,
    })
    setFormOpen(true)
  }

  const grouped = filteredItems.reduce((acc, item) => {
    if (!acc[item.categoria]) acc[item.categoria] = []
    acc[item.categoria].push(item)
    return acc
  }, {} as Record<string, ShoppingItem[]>)

  const done = itemList.filter(i => i.stato === 'consegnato').length
  const totaleComplessivo = itemList.reduce(
    (sum, item) => sum + (item.prezzo_unitario ?? 0) * (item.quantita ?? 1), 0
  )

  if (error && !items) return <ResourceUnavailablePage title="Acquisti" onRetry={refresh} />

  return (
    <AppShell>
      <SearchParamSync onQuery={setSearch} />
      <OpenOnNewParam path="/shopping" onOpen={() => setFormOpen(true)} />
      <div className="page-content">
        <div className="flex items-center justify-between mb-5 pt-2">
          <div>
            <h1 className="page-title">Acquisti</h1>
            <p className="text-xs text-[#78695F] mt-0.5">
              {done}/{itemList.length} completati
              {totaleComplessivo > 0 && ` · Totale: ${formatCurrency(totaleComplessivo)}`}
            </p>
            <div className="mt-1">
              <DataFreshness lastUpdated={lastUpdated} loading={loading} error={error} onRefresh={refresh} />
            </div>
          </div>
          <button
            onClick={() => { setEditItem(null); setForm(defaultForm()); setFormOpen(true) }}
            className="flex items-center gap-1.5 bg-[#AD5138] hover:bg-[#903F2B] text-white text-sm font-semibold px-4 h-9 rounded-xl  transition-all tap-target"
          >
            <Plus aria-hidden="true" size={15} /> Aggiungi
          </button>
        </div>

        {loading && itemList.length === 0 ? (
          <div className="space-y-2">{[0,1,2].map(i => <div key={i} className="skeleton h-16 rounded-2xl" />)}</div>
        ) : itemList.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">

            <p className="text-sm font-medium text-[#7A4A3A]">Lista vuota</p>
            <p className="text-xs text-[#78695F] mt-1">Aggiungi il primo articolo</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 bg-white border border-[#ece8e0] rounded-xl px-3 py-2.5 mb-4">
              <Search aria-hidden="true" size={15} className="text-[#78695F] flex-shrink-0" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                aria-label="Cerca nella sezione"
                placeholder="Cerca articolo…"
                className="flex-1 text-sm bg-transparent outline-none text-[#2a1f1a] placeholder:text-[#78695F]"
              />
              {search && <button aria-label="Cancella ricerca" onClick={() => setSearch('')}><X aria-hidden="true" size={13} className="text-[#78695F]" /></button>}
            </div>
          <div className="space-y-5">
            {filteredItems.length === 0 && <p className="text-sm text-[#78695F] py-8 text-center">Nessun acquisto corrisponde alla ricerca. <button className="underline" onClick={() => setSearch('')}>Mostra tutti</button></p>}
            {Object.entries(grouped).filter(([, catItems]) => catItems.length > 0).map(([cat, catItems]) => (
              <div key={cat}>
                <p className="text-xs uppercase tracking-[0.15em] font-semibold text-[#78695F] mb-2 px-1">{cat}</p>
                <div className="space-y-2">
                  {catItems.map(item => {
                    const cfg = STATO_CONFIG[item.stato]
                    const isDone = item.stato === 'consegnato'
                    const costoItem = (item.prezzo_unitario ?? 0) * (item.quantita ?? 1)
                    return (
                      <div key={item.id} className={cn('bg-white rounded-2xl border border-[#ece8e0] p-4 flex items-center gap-3 ', isDone && 'opacity-60')}>
                        {/* Stato indicator (visual only — stato is advanced via badge below) */}
                        <div
                          className={cn('w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0',
                            isDone ? 'bg-green-100' : cfg.bg)}
                        >
                          {isDone
                            ? <span className="text-[#496248] text-sm">✓</span>
                            : <ChevronRight aria-hidden="true" size={14} className={cfg.color} />}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className={cn('text-sm font-semibold text-[#2a1f1a]', isDone && 'line-through text-[#78695F]')}>
                              {item.nome}
                              {item.quantita > 1 && (
                                <span className="text-[#78695F] font-normal"> ×{item.quantita}</span>
                              )}
                            </p>
                            {item.da_personalizzare && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800 border border-yellow-200">
                                Da personalizzare
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            {/* Stato badge — cliccabile se non consegnato */}
                            {isDone ? (
                              <span className={cn('text-xs font-medium px-1.5 py-0.5 rounded-full', cfg.bg, cfg.color)}>
                                {cfg.label}
                              </span>
                            ) : (
                              <button
                                onClick={() => advanceStato(item)}
                                className={cn('text-xs font-medium px-1.5 py-0.5 rounded-full cursor-pointer hover:opacity-80 transition-opacity', cfg.bg, cfg.color)}
                                title="Clicca per avanzare stato"
                              >
                                {cfg.label}
                              </button>
                            )}
                            {costoItem > 0 && (
                              <span className="text-xs text-[#78695F]">
                                {item.prezzo_unitario && item.quantita > 1
                                  ? `${formatCurrency(item.prezzo_unitario!)}/un = ${formatCurrency(costoItem)}`
                                  : formatCurrency(costoItem)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Edit */}
                        <button
                          aria-label="Modifica"
                              onClick={() => openEdit(item)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#78695F] hover:bg-[#f5f0e8] text-xs flex-shrink-0"
                        ><PencilSimpleIcon aria-hidden="true" size={17} /></button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          </>
        )}

        <Modal
          open={formOpen}
          onClose={() => { setFormOpen(false); setEditItem(null); setForm(defaultForm()) }}
          title={editItem ? 'Modifica articolo' : 'Nuovo articolo'}
          size="md"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="shopping-field-1" className={labelClass}>Nome articolo</label>
              <input id="shopping-field-1"
                value={form.nome}
                required
                onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                className={inputClass}
                placeholder="es. Bomboniere"
              />
            </div>
            <div>
              <label htmlFor="shopping-field-5" className={labelClass}>Categoria</label>
              <Select value={form.categoria} onValueChange={v => setForm(f => ({ ...f, categoria: v ?? 'Altro' }))}>
                <SelectTrigger id="shopping-field-5" className={inputClass}><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIE.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {editItem && (
              <div>
                <label htmlFor="shopping-field-6" className={labelClass}>Stato</label>
                <Select value={form.stato} onValueChange={v => setForm(f => ({ ...f, stato: (v ?? 'da_ordinare') as ShoppingStato }))}>
                  <SelectTrigger id="shopping-field-6" className={inputClass}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATO_SEQUENCE.map(s => <SelectItem key={s} value={s}>{STATO_CONFIG[s].label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="shopping-field-2" className={labelClass}>Quantità</label>
                <input id="shopping-field-2"
                  type="number" min={1} value={form.quantita}
                  onChange={e => setForm(f => ({ ...f, quantita: parseInt(e.target.value) || 1 }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="shopping-field-3" className={labelClass}>Prezzo unitario (€)</label>
                <input id="shopping-field-3"
                  type="number" min={0} step="0.01" value={form.prezzo_unitario}
                  onChange={e => setForm(f => ({ ...f, prezzo_unitario: e.target.value }))}
                  placeholder="0.00"
                  className={inputClass}
                />
              </div>
            </div>
            {form.prezzo_unitario && form.quantita > 1 && (
              <div className="bg-[#F7EBE4] rounded-xl px-3 py-2 text-sm text-[#AD5138] font-medium">
                Totale: {formatCurrency(parseFloat(form.prezzo_unitario) * form.quantita)}
              </div>
            )}
            <div className="flex items-center gap-3 bg-white border border-[#ece8e0] rounded-xl px-4 py-3">
              <input
                type="checkbox"
                id="personalizza"
                checked={form.da_personalizzare}
                onChange={e => setForm(f => ({ ...f, da_personalizzare: e.target.checked }))}
                className="w-4 h-4 accent-[#AD5138]"
              />
              <label htmlFor="personalizza" className="text-sm text-[#2a1f1a] cursor-pointer">
                Da personalizzare
              </label>
            </div>
            <div>
              <label htmlFor="shopping-field-4" className={labelClass}>Note</label>
              <input id="shopping-field-4" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} className={inputClass} />
            </div>
            <div className="pt-2">
              <Button type="submit" className="w-full h-11 bg-[#AD5138] hover:bg-[#903F2B] text-white font-semibold rounded-xl ">
                {editItem ? 'Salva modifiche' : 'Aggiungi'}
              </Button>
              {editItem && (
                <button
                  type="button"
                  onClick={() => { deleteItem(editItem.id); setFormOpen(false); setEditItem(null) }}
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
