'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRightIcon, CheckIcon, CopyIcon, MagnifyingGlassIcon, XIcon, EnvelopeSimpleIcon } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { NucleoInvitoCard } from '@/components/inviti/NucleoInvitoCard'
import { DataFreshness } from '@/components/ui/DataFreshness'
import { Modal } from '@/components/ui/Modal'
import { SearchParamSync } from '@/components/ui/SearchParamSync'
import { ToastContainer } from '@/components/ui/Toast'
import { useToast } from '@/hooks/useToast'
import { useAirtablePolling } from '@/lib/useAirtablePolling'
import { MITTENTI, MESSAGGIO_INVITO_DEFAULT, filtraNuclei, linkInvito, riepilogo, testoMessaggio, whatsappUrl, type FiltroInviti } from '@/lib/inviti'
import type { InvitiResponse, NucleoInvito } from '@/types'

const filters: { value: FiltroInviti; label: string }[] = [
  { value: 'tutti', label: 'Tutti' }, { value: 'da_invitare', label: 'Da inviare' },
  { value: 'inviato', label: 'Inviati' }, { value: 'in_attesa', label: 'Senza risposta' },
  { value: 'risposto', label: 'Con risposta' },
]
const SENDER_KEY = 'inviti_chi_sei'
type DeliveryState = Pick<NucleoInvito, 'inviato_il' | 'inviato_da'>

export default function InvitiPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FiltroInviti>('tutti')
  const [sender, setSender] = useState('')
  const [overrides, setOverrides] = useState<Record<string, DeliveryState>>({})
  const [busy, setBusy] = useState<string[]>([])
  const [selected, setSelected] = useState<NucleoInvito | null>(null)
  const [senderError, setSenderError] = useState(false)
  const [deliveryError, setDeliveryError] = useState<string | null>(null)
  const inFlight = useRef(new Set<string>())
  const { toasts, addToast, removeToast } = useToast()
  const { data, loading, error, lastUpdated, refresh } = useAirtablePolling<InvitiResponse>(async () => {
    const res = await fetch('/api/inviti')
    const value = await res.json()
    if (!res.ok || !Array.isArray(value.nuclei)) throw new Error(value.error ?? 'Non riusciamo a caricare gli inviti.')
    return value
  })

  useEffect(() => {
    try { const saved = localStorage.getItem(SENDER_KEY); if (saved && (MITTENTI as readonly string[]).includes(saved)) setSender(saved) } catch {}
  }, [])
  useEffect(() => {
    if (!data) return
    setOverrides(previous => {
      const next = { ...previous }
      for (const n of data.nuclei) if (next[n.id]?.inviato_il === n.inviato_il && next[n.id]?.inviato_da === n.inviato_da) delete next[n.id]
      return next
    })
  }, [data])

  const nuclei = useMemo(() => (data?.nuclei ?? []).map(n => ({ ...n, ...overrides[n.id] })), [data, overrides])
  const visible = useMemo(() => filtraNuclei(nuclei, filter, search), [nuclei, filter, search])
  const totals = useMemo(() => riepilogo(nuclei), [nuclei])
  const template = data?.messaggio?.trim() || MESSAGGIO_INVITO_DEFAULT
  const current = selected ? nuclei.find(n => n.id === selected.id) ?? selected : null

  function chooseSender(value: string) {
    setSender(value); setSenderError(false)
    try { localStorage.setItem(SENDER_KEY, value) } catch {}
  }

  const markDelivery = useCallback(async (n: NucleoInvito, sent: boolean, by: string): Promise<boolean> => {
    if (inFlight.current.has(n.id)) return false
    inFlight.current.add(n.id)
    setDeliveryError(null)
    const previous = { inviato_il: n.inviato_il, inviato_da: n.inviato_da }
    setBusy(ids => [...ids, n.id])
    setOverrides(o => ({ ...o, [n.id]: { inviato_il: sent ? new Date().toISOString() : null, inviato_da: sent ? by : null } }))
    try {
      const res = await fetch('/api/inviti', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: n.id, inviato: sent, da: by }) })
      const result = await res.json()
      if (!res.ok || !('inviato_il' in result)) throw new Error(result.error ?? 'Salvataggio non riuscito.')
      setOverrides(o => ({ ...o, [n.id]: { inviato_il: result.inviato_il, inviato_da: result.inviato_da } }))
      addToast(`${n.cognome_riferimento}: ${sent ? 'invio registrato' : 'segnato da inviare'}`, 'success')
      return true
    } catch {
      setOverrides(o => ({ ...o, [n.id]: previous }))
      setDeliveryError('Non abbiamo potuto verificare il salvataggio. I dati mostrati restano quelli precedenti. Chiudi e aggiorna gli inviti prima di riprovare.')
      return false
    } finally {
      inFlight.current.delete(n.id); setBusy(ids => ids.filter(id => id !== n.id))
    }
  }, [addToast])

  async function copy(n: NucleoInvito) {
    try { await navigator.clipboard.writeText(linkInvito(n.token)); addToast(`Link di ${n.cognome_riferimento} copiato`, 'success') }
    catch { setSelected(n); addToast('Seleziona e copia il link dal campo nel dettaglio.', 'info') }
  }
  function openInvitation(n: NucleoInvito) { setSelected(n); setSenderError(false); setDeliveryError(null) }
  async function confirmDelivery() {
    if (!current) return
    if (!sender) { setSenderError(true); return }
    if (await markDelivery(current, true, sender)) setSelected(null)
  }

  const counts: Record<FiltroInviti, number> = { tutti: totals.totale, da_invitare: totals.daInviare, inviato: totals.inviati, in_attesa: totals.daSollecitare, risposto: totals.risposte }

  return <AppShell>
    <SearchParamSync onQuery={setSearch} />
    <div className="page-content">
      <header className="workspace-heading"><div><h1 className="page-title">Inviti</h1><p className="page-description">Un link per ogni famiglia. Invii e risposte, qui.</p></div><DataFreshness lastUpdated={lastUpdated} loading={loading} error={error} onRefresh={refresh} /></header>
      {data && <>
        <div className="summary-strip" aria-label="Riepilogo inviti">
          {[{ label: 'Da inviare', value: totals.daInviare, filter: 'da_invitare' }, { label: 'Inviati', value: totals.inviati, filter: 'inviato' }, { label: 'Senza risposta', value: totals.daSollecitare, filter: 'in_attesa' }, { label: 'Con risposta', value: totals.risposte, filter: 'risposto' }].map(item => <button key={item.label} className="summary-item" onClick={() => setFilter(item.filter as FiltroInviti)} aria-pressed={filter === item.filter}><span className="summary-number">{item.value}</span><span className="summary-label">{item.label}</span></button>)}
        </div>
        <div className="invite-context"><p><strong>{totals.personeConfermate}</strong> persone confermate <span aria-hidden="true">·</span> {totals.personeDeclinate} non partecipano</p></div>
      </>}
      <section className="invite-directory" aria-label="Elenco degli inviti">
        <div className="directory-toolbar"><div className="search-field"><MagnifyingGlassIcon size={18} aria-hidden="true" /><input aria-label="Cerca un invito per famiglia" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cerca una famiglia…" />{search && <button className="icon-button" aria-label="Cancella ricerca" onClick={() => setSearch('')}><XIcon aria-hidden="true" size={16} /></button>}</div>{data && <span className="text-xs text-[#78695F]">{visible.length} di {nuclei.length} nuclei</span>}</div>
        <div className="filter-tabs" aria-label="Filtra gli inviti">{filters.map(item => <button key={item.value} aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}>{item.label}<span>{counts[item.value]}</span></button>)}</div>
        {error && data && <div role="status" className="inline-notice">Gli ultimi dati non sono aggiornati. Puoi riprovare con il comando Aggiorna.</div>}
        {loading && !data ? <div className="p-6 space-y-4" aria-label="Caricamento inviti">{[0, 1, 2].map(i => <div key={i} className="skeleton h-20" />)}</div> : error && !data ? <div role="alert" className="empty-state"><EnvelopeSimpleIcon aria-hidden="true" size={30} /><h2>Gli inviti non sono disponibili</h2><p>{error}</p><button className="button-primary" onClick={refresh}>Riprova</button></div> : !nuclei.length ? <div className="empty-state"><EnvelopeSimpleIcon aria-hidden="true" size={30} /><h2>Qui troverai gli inviti personali</h2><p>I nuclei con un link di invito compariranno in questo elenco.</p></div> : !visible.length ? <div className="empty-state"><MagnifyingGlassIcon aria-hidden="true" size={28} /><h2>Nessun invito trovato</h2><p>Prova un altro cognome o rimuovi i filtri.</p><button className="button-secondary" onClick={() => { setSearch(''); setFilter('tutti') }}>Mostra tutti gli inviti</button></div> : <>
          <div className="invite-columns" aria-hidden="true"><span>Famiglia</span><span>Invio</span><span>Risposta</span><span>Azioni</span></div>
          {visible.map(n => <NucleoInvitoCard key={n.id} nucleo={n} busy={busy.includes(n.id)} onSend={openInvitation} onCopy={copy} />)}
        </>}
      </section>
      <p className="directory-note">Il link è personale. L’apertura di WhatsApp prepara il messaggio; l’invio si conferma al ritorno qui.</p>
    </div>
    <Modal open={!!current} onClose={() => { if (!current || !busy.includes(current.id)) setSelected(null) }} title={current ? `Invito ${current.cognome_riferimento}` : 'Invito'} size="lg">
      {current && <div className="space-y-5">
        <p className="text-sm text-[#78695F]">Scegli il destinatario e invia il messaggio in WhatsApp. Poi torna qui per registrare l’invio.</p>
        <label className="form-field">Il messaggio<textarea readOnly value={testoMessaggio(template, current.token)} rows={6} /></label>
        <label className="form-field">Link personale<input readOnly value={linkInvito(current.token)} onFocus={e => e.currentTarget.select()} /></label>
        <div className="flex gap-3 flex-wrap"><a className="button-primary" href={whatsappUrl(template, current.token)} target="_blank" rel="noopener noreferrer">Apri WhatsApp<ArrowUpRightIcon aria-hidden="true" size={17} /></a><button className="button-secondary" onClick={() => copy(current)}><CopyIcon aria-hidden="true" size={17} />Copia link</button></div>
        <div className="delivery-confirmation"><label className="form-field" htmlFor="invitation-sender">Chi ha inviato l’invito?<select id="invitation-sender" value={sender} onChange={e => chooseSender(e.target.value)} aria-invalid={senderError} aria-describedby={senderError ? 'sender-error' : undefined}><option value="">Scegli il tuo nome</option>{MITTENTI.map(name => <option key={name}>{name}</option>)}</select></label>{deliveryError && <p role="alert" className="text-sm text-red-700 mt-3">{deliveryError}</p>}{senderError && <p id="sender-error" role="alert" className="text-sm text-red-700 mt-2">Scegli il nome di chi ha inviato il messaggio.</p>}<button className="button-primary mt-4 w-full" disabled={busy.includes(current.id)} onClick={confirmDelivery}><CheckIcon aria-hidden="true" size={18} />{busy.includes(current.id) ? 'Registrazione…' : current.inviato_il ? 'Registra un nuovo invio' : 'Ho inviato l’invito'}</button><p className="text-xs text-[#78695F] mt-3">Registra l’invio solo dopo aver inviato il messaggio. La risposta verrà aggiornata separatamente.</p>{current.inviato_il && <button type="button" className="text-sm text-[#78695F] underline mt-4 min-h-11" disabled={busy.includes(current.id)} onClick={async () => { if (await markDelivery(current, false, '')) setSelected(null) }}>Correggi lo stato: segna da inviare</button>}</div>
      </div>}
    </Modal>
    <ToastContainer toasts={toasts} onRemove={removeToast} />
  </AppShell>
}
