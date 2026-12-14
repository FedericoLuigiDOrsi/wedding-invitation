'use client'
import { useState, useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { MagnifyingGlassIcon as Search, ArrowUpRightIcon as ArrowUpRight, UsersIcon as Users, ReceiptIcon as Receipt, BagIcon as ShoppingBag } from '@phosphor-icons/react'
import { Modal } from './Modal'
import { navItems } from '@/components/layout/navigation'
import { cn } from '@/lib/utils'
import type { Guest, Fornitore, ShoppingItem, Deliverable, InvitiResponse } from '@/types'

interface PaletteItem { id: string; title: string; subtitle: string; href: string }
const quickActions = [
  { id: 'invitations', title: 'Prepara un invito', subtitle: 'Inviti personali', icon: Users, href: '/inviti' },
  { id: 'new-guest', title: 'Aggiungi un invitato', subtitle: 'Azione rapida', icon: Users, href: '/invitati?new=1' },
  { id: 'new-forn', title: 'Aggiungi un fornitore', subtitle: 'Azione rapida', icon: Receipt, href: '/fornitori?new=1' },
  { id: 'new-shop', title: 'Aggiungi un acquisto', subtitle: 'Azione rapida', icon: ShoppingBag, href: '/shopping?new=1' },
]

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [records, setRecords] = useState<PaletteItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [cursor, setCursor] = useState(0)
  const resultsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) { setQuery(''); setCursor(0); setRecords([]); return }
    const controller = new AbortController()
    setLoading(true); setError(false)
    async function getList<T>(endpoint: string): Promise<T[]> {
      const response = await fetch(endpoint, { signal: controller.signal })
      if (!response.ok) throw new Error('Dati non disponibili')
      const data = await response.json()
      if (!Array.isArray(data)) throw new Error('Formato non valido')
      return data
    }
    async function getInvitations(): Promise<PaletteItem[]> {
      const response = await fetch('/api/inviti', { signal: controller.signal })
      const value: InvitiResponse = await response.json()
      if (!response.ok || !Array.isArray(value.nuclei)) throw new Error('Inviti non disponibili')
      return value.nuclei.map(n => ({ id: `inv-${n.id}`, title: n.cognome_riferimento, subtitle: 'Invito personale', href: `/inviti?q=${encodeURIComponent(n.cognome_riferimento)}` }))
    }
    Promise.allSettled([
      getInvitations(),
      getList<Guest>('/api/guests').then(list => list.map(g => ({ id: `g-${g.id}`, title: `${g.nome} ${g.cognome}`, subtitle: 'Invitato', href: `/invitati?q=${encodeURIComponent(`${g.nome} ${g.cognome}`)}` }))),
      getList<Fornitore>('/api/fornitori').then(list => list.map(f => ({ id: `f-${f.id}`, title: f.nome, subtitle: 'Fornitore', href: `/fornitori?q=${encodeURIComponent(f.nome)}` }))),
      getList<ShoppingItem>('/api/shopping').then(list => list.map(s => ({ id: `s-${s.id}`, title: s.nome, subtitle: 'Acquisto', href: `/shopping?q=${encodeURIComponent(s.nome)}` }))),
      getList<Deliverable>('/api/deliverables').then(list => list.map(d => ({ id: `d-${d.id}`, title: d.nome, subtitle: 'Attività', href: `/deliverables?q=${encodeURIComponent(d.nome)}` }))),
    ]).then(results => {
      if (controller.signal.aborted) return
      setRecords(results.flatMap(r => r.status === 'fulfilled' ? r.value : []))
      setError(results.some(r => r.status === 'rejected'))
      setLoading(false)
    })
    return () => controller.abort()
  }, [open, retry])

  const items = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('it')
    const pages = navItems.map(n => ({ id: n.href, title: n.label, subtitle: 'Sezione', href: n.href }))
    return q ? [...pages, ...records].filter(item => item.title.toLocaleLowerCase('it').includes(q)).slice(0, 12) : [...quickActions, ...pages]
  }, [query, records])

  useEffect(() => { setCursor(0) }, [query])
  useEffect(() => { resultsRef.current?.querySelector(`[data-index="${cursor}"]`)?.scrollIntoView({ block: 'nearest' }) }, [cursor])
  function go(href: string) { onClose(); router.push(href) }

  return <Modal open={open} onClose={onClose} title="Cerca nel matrimonio" size="lg">
    <div className="flex items-center gap-3 border border-[#d8cfc1] rounded-lg px-3 bg-white mb-4"><Search aria-hidden="true" size={18} className="text-[#78695F]" /><input autoFocus aria-label="Cerca inviti, invitati, fornitori, acquisti e attività" value={query} onChange={e => setQuery(e.target.value)} placeholder="Un nome, un acquisto, una sezione…" className="w-full bg-transparent py-3 text-base outline-none" onKeyDown={e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setCursor(c => items.length ? (c + 1) % items.length : 0) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setCursor(c => items.length ? (c - 1 + items.length) % items.length : 0) }
      if (e.key === 'Enter' && items[cursor]) { e.preventDefault(); go(items[cursor].href) }
    }} /></div>
    {loading && <p role="status" className="text-sm text-[#78695F] mb-3">Cerco tra i tuoi dati…</p>}
    {error && <p role="status" className="text-sm text-red-700 mb-3">Alcuni dati non sono disponibili. <button className="underline" onClick={() => setRetry(n => n + 1)}>Riprova</button></p>}
    <div ref={resultsRef} className="max-h-[45dvh] overflow-y-auto space-y-1" aria-label="Risultati della ricerca">
      {items.map((item, index) => <button key={item.id} data-index={index} onClick={() => go(item.href)} className={cn('w-full text-left flex items-center gap-3 p-3 rounded-lg', cursor === index ? 'bg-[#F7EBE4]' : 'hover:bg-white')}><div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{item.title}</p><p className="text-xs text-[#78695F] mt-1">{item.subtitle}</p></div><ArrowUpRight aria-hidden="true" size={16} className="text-[#AD5138]" /></button>)}
      {!loading && query.trim() && items.length === 0 && <p className="text-sm text-[#78695F] py-6 text-center">Nessun risultato per “{query}”. Prova un altro nome.</p>}
    </div>
    <p className="text-xs text-[#78695F] mt-4">↑ ↓ per scegliere · Invio per aprire · Esc per chiudere</p>
  </Modal>
}
