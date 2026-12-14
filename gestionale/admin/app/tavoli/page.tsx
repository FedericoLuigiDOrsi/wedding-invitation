'use client'
import { useCallback, useMemo, useRef, useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { ResourceUnavailablePage } from '@/components/ui/ResourceUnavailablePage'
import { DataFreshness } from '@/components/ui/DataFreshness'
import { ToastContainer } from '@/components/ui/Toast'
import { useToast } from '@/hooks/useToast'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { useDatiLocali } from '@/lib/useDatiLocali'
import { useTrascina } from '@/lib/useTrascina'
import { avvisi as calcolaAvvisi, daSistemare, posizioneNuovo, seduti, tavoloDi, testoSpostamento } from '@/lib/tavoli'
import { Pianta } from '@/components/tavoli/Pianta'
import { CardPersona, DaSistemare } from '@/components/tavoli/DaSistemare'
import { SpostaIn } from '@/components/tavoli/SpostaIn'
import { DettaglioTavolo } from '@/components/tavoli/DettaglioTavolo'
import { PlusIcon as Plus } from '@phosphor-icons/react'
import type { Guest, Nucleo, Tavolo } from '@/types'

const leggi = <T,>(url: string) => () => fetch(url).then(r => r.json() as Promise<T>)
const JSON_H = { 'Content-Type': 'application/json' }
const limita = (v: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, v)) * 10) / 10

export default function TavoliPage() {
  const { toasts, addToast, removeToast } = useToast()
  const guestsQ = useAirtablePolling<Guest[]>(leggi('/api/guests'))
  const tavoliQ = useAirtablePolling<Tavolo[]>(leggi('/api/tavoli'))
  const { data: nuclei } = useAirtablePolling<Nucleo[]>(leggi('/api/nuclei'))

  const [inVolo, setInVolo] = useState(0)
  const salaRef = useRef<HTMLDivElement>(null)
  const [selezionato, setSelezionato] = useState<string | null>(null)
  const [daSpostare, setDaSpostare] = useState<string | null>(null)

  const partenza = useRef<Tavolo | null>(null)
  const { inizia, attiva, sopra, punto } = useTrascina({
    suRilascio: (p, dest) => {
      if (p.tipo === 'persona' && dest?.startsWith('tavolo:')) void spostaPersona(p.id, dest.slice('tavolo:'.length) || null)
      if (p.tipo === 'tavolo' && partenza.current) {
        const prima = partenza.current
        partenza.current = null
        const t = stato.current.tavoli.find(x => x.id === p.id)
        if (t) void aggiornaTavolo(p.id, { pos_x: t.pos_x, pos_y: t.pos_y }, prima)
      }
    },
    suMovimento: (p, x, y) => {
      const sala = salaRef.current?.getBoundingClientRect()
      if (p.tipo !== 'tavolo' || !sala) return
      partenza.current ??= stato.current.tavoli.find(t => t.id === p.id) ?? null
      const pos_x = limita(((x - sala.left) / sala.width) * 100, 4, 96)
      const pos_y = limita(((y - sala.top) / sala.height) * 100, 5, 95)
      setTavoli(cur => cur.map(t => (t.id === p.id ? { ...t, pos_x, pos_y } : t)))
    },
  })
  const inPausa = attiva !== null || inVolo > 0
  const [ospiti, setOspiti] = useDatiLocali(guestsQ.data, inPausa, guestsQ.refresh)
  const [tavoli, setTavoli] = useDatiLocali(tavoliQ.data, inPausa, tavoliQ.refresh)
  // gli handler asincroni (e l'Annulla del toast) leggono sempre lo stato attuale, non quello del loro render
  const stato = useRef({ ospiti, tavoli, nuclei })
  stato.current = { ospiti, tavoli, nuclei }

  /** Conta i salvataggi in volo: finché ce n'è uno il polling non tocca i dati locali. */
  const salva = useCallback(async (richiesta: () => Promise<Response>) => {
    setInVolo(n => n + 1)
    try { const r = await richiesta(); return r.ok ? r : null } catch { return null } finally { setInVolo(n => n - 1) }
  }, [])

  async function spostaPersona(id: string, tavoloId: string | null, annullabile = true) {
    const prima = stato.current.ospiti.find(g => g.id === id)
    if (!prima) return
    const precedente = tavoloDi(prima)
    if (precedente === tavoloId && prima.tavolo_ids.length <= 1) return
    const tavolo_ids = tavoloId ? [tavoloId] : []
    const dopo = stato.current.ospiti.map(g => (g.id === id ? { ...g, tavolo_ids } : g))
    setOspiti(dopo)
    const ok = await salva(() => fetch('/api/guests', { method: 'PATCH', headers: JSON_H, body: JSON.stringify({ id, tavolo_ids }) }))
    if (!ok) {
      setOspiti(cur => cur.map(g => (g.id === id ? { ...g, tavolo_ids: prima.tavolo_ids } : g)))
      addToast('Spostamento non salvato, riprova', 'error')
      return
    }
    const dest = stato.current.tavoli.find(t => t.id === tavoloId) ?? null
    const { testo, avviso } = testoSpostamento({ ...prima, tavolo_ids }, dest, dopo, stato.current.nuclei ?? [])
    addToast(testo, avviso ? 'error' : 'info', {
      duration: 6000,
      action: annullabile ? { label: 'Annulla', onClick: () => { void spostaPersona(id, precedente, false) } } : undefined,
    })
  }

  /** Modifica ottimista di un tavolo; `prima` è lo stato da ripristinare se il salvataggio fallisce. */
  async function aggiornaTavolo(id: string, modifica: Partial<Tavolo>, prima = stato.current.tavoli.find(t => t.id === id)) {
    if (!prima) return
    setTavoli(cur => cur.map(t => (t.id === id ? { ...t, ...modifica } : t)))
    const ok = await salva(() => fetch('/api/tavoli', { method: 'PATCH', headers: JSON_H, body: JSON.stringify({ id, ...modifica }) }))
    if (ok) return
    setTavoli(cur => cur.map(t => (t.id === id ? prima : t)))
    addToast('Modifica del tavolo non salvata, riprova', 'error')
  }

  async function creaTavolo() {
    const elenco = stato.current.tavoli
    const { x, y } = posizioneNuovo(elenco)
    const r = await salva(() => fetch('/api/tavoli', {
      method: 'POST', headers: JSON_H,
      body: JSON.stringify({ nome: `Tavolo ${elenco.length + 1}`, capienza: 8, forma: 'tondo', pos_x: x, pos_y: y }),
    }))
    if (!r) { addToast('Tavolo non creato, riprova', 'error'); return }
    const nuovo = (await r.json()) as Tavolo
    setTavoli(cur => [...cur, nuovo])
    setSelezionato(nuovo.id)
  }

  async function eliminaTavolo(id: string) {
    const t = stato.current.tavoli.find(x => x.id === id)
    const quanti = seduti(id, stato.current.ospiti).length
    const r = await salva(() => fetch('/api/tavoli', { method: 'DELETE', headers: JSON_H, body: JSON.stringify({ id }) }))
    if (!r) { addToast('Tavolo non eliminato, riprova', 'error'); return }
    // Airtable toglie da solo i collegamenti degli invitati al tavolo eliminato
    setTavoli(cur => cur.filter(x => x.id !== id))
    setOspiti(cur => cur.map(g => (g.tavolo_ids.includes(id) ? { ...g, tavolo_ids: g.tavolo_ids.filter(x => x !== id) } : g)))
    setSelezionato(null)
    addToast(`${t?.nome ?? 'Tavolo'} eliminato${quanti ? `: ${quanti === 1 ? '1 persona torna' : `${quanti} persone tornano`} da sistemare` : ''}`, 'success')
  }

  const avvisi = useMemo(() => calcolaAvvisi(tavoli, ospiti), [tavoli, ospiti])
  const liberi = useMemo(() => daSistemare(ospiti), [ospiti])
  const aTavola = ospiti.filter(g => g.rsvp_status !== 'declinato' && tavoloDi(g)).length
  const scelto = tavoli.find(t => t.id === selezionato) ?? null
  const presa = attiva?.tipo === 'persona' ? ospiti.find(g => g.id === attiva.id) : undefined

  if ((guestsQ.error && !guestsQ.data) || (tavoliQ.error && !tavoliQ.data)) {
    return <ResourceUnavailablePage title="Tavoli" onRetry={() => { guestsQ.refresh(); tavoliQ.refresh() }} />
  }

  return (
    <AppShell>
      <div className="page-content">
        <div className="flex items-end justify-between mb-5 pt-2">
          <div>
            <h1 className="page-title">Tavoli</h1>
            <p className="text-sm text-[#78695F] mt-0.5" aria-live="polite">
              <b className="text-[#2a1f1a] font-semibold tabular-nums">{aTavola}</b> a tavola · <b className="text-[#2a1f1a] font-semibold tabular-nums">{liberi.length}</b> da sistemare
              {avvisi.tavoliOltre.size > 0 && <> · <b className="text-[#B3261E] font-semibold tabular-nums">{avvisi.tavoliOltre.size}</b> {avvisi.tavoliOltre.size === 1 ? 'tavolo oltre i posti' : 'tavoli oltre i posti'}</>}
              {avvisi.nucleiDivisi.size > 0 && <> · <b className="text-[#B3261E] font-semibold tabular-nums">{avvisi.nucleiDivisi.size}</b> {avvisi.nucleiDivisi.size === 1 ? 'famiglia divisa' : 'famiglie divise'}</>}
            </p>
            <div className="mt-1">
              <DataFreshness lastUpdated={guestsQ.lastUpdated} loading={guestsQ.loading} error={guestsQ.error} onRefresh={() => { guestsQ.refresh(); tavoliQ.refresh() }} />
            </div>
          </div>
          <button type="button" onClick={() => void creaTavolo()}
            className="flex items-center gap-1.5 bg-[#AD5138] hover:bg-[#903F2B] text-white text-sm font-semibold px-4 h-9 rounded-xl transition-all tap-target">
            <Plus aria-hidden="true" size={15} />
            Tavolo
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-[270px_minmax(0,1fr)] items-start">
          <aside className="flex flex-col gap-3 md:sticky md:top-4">
            <DaSistemare ospiti={liberi} nuclei={nuclei ?? []} sopra={sopra} inizia={inizia} onPersona={setDaSpostare} />
            <DettaglioTavolo
              tavolo={scelto}
              seduti={scelto ? seduti(scelto.id, ospiti) : []}
              onRinomina={nome => scelto && void aggiornaTavolo(scelto.id, { nome })}
              onPosti={capienza => scelto && void aggiornaTavolo(scelto.id, { capienza: Math.max(1, capienza) })}
              onForma={forma => scelto && void aggiornaTavolo(scelto.id, { forma })}
              onTogli={id => void spostaPersona(id, null)}
              onElimina={() => scelto && void eliminaTavolo(scelto.id)}
            />
          </aside>
          <Pianta
            tavoli={tavoli}
            ospiti={ospiti}
            avvisi={avvisi}
            selezionato={selezionato}
            sopra={sopra}
            salaRef={salaRef}
            inizia={inizia}
            onPersona={setDaSpostare}
            onTavolo={setSelezionato}
          />
        </div>
      </div>

      {presa && punto && (
        <div aria-hidden="true" className="fixed left-0 top-0 z-[80] w-[230px] pointer-events-none shadow-[0_8px_24px_rgba(42,31,26,.18)] rounded-lg"
          style={{ transform: `translate(${punto.x + 8}px, ${punto.y + 8}px)` }}>
          <CardPersona g={presa} />
        </div>
      )}
      <SpostaIn
        ospite={ospiti.find(g => g.id === daSpostare) ?? null}
        tavoli={tavoli}
        ospiti={ospiti}
        onClose={() => setDaSpostare(null)}
        onScegli={t => { const id = daSpostare; setDaSpostare(null); if (id) void spostaPersona(id, t) }}
      />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </AppShell>
  )
}
