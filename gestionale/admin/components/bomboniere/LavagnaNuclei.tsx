'use client'
import { useCallback, useRef, useState } from 'react'
import type { Guest, Nucleo } from '@/types'
import type { useToast } from '@/hooks/useToast'
import { useDatiLocali } from '@/lib/useDatiLocali'
import { useTrascina } from '@/lib/useTrascina'
import { eliminabile, membri, nomeNuovoNucleo, nucleoDi, personeNucleo, senzaNucleo, testoSpostamentoNucleo } from '@/lib/nuclei'
import { CardPersona } from '@/components/tavoli/DaSistemare'
import { NuovoNucleo, RiquadroNucleo, SenzaNucleo } from './RiquadroNucleo'
import { SpostaInNucleo } from './SpostaInNucleo'

const JSON_H = { 'Content-Type': 'application/json' }

interface Props {
  guests: Guest[] | null
  nuclei: Nucleo[] | null
  refreshGuests: () => void
  refreshNuclei: () => void
  addToast: ReturnType<typeof useToast>['addToast']
  removeToast: (id: string) => void
  /** DELETE con il suo toast e «Annulla»; true se il nucleo è stato eliminato */
  onElimina: (id: string) => Promise<boolean>
}

export function LavagnaNuclei({ guests, nuclei, refreshGuests, refreshNuclei, addToast, removeToast, onElimina }: Props) {
  const [inVolo, setInVolo] = useState(0)
  const [daSpostare, setDaSpostare] = useState<string | null>(null)
  const { inizia, attiva, sopra, punto } = useTrascina({
    suRilascio: (p, dest) => {
      if (dest === 'nuovo') void creaNucleo(p.id)
      else if (dest?.startsWith('nucleo:')) void spostaPersona(p.id, dest.slice('nucleo:'.length) || null)
    },
  })
  const inPausa = attiva !== null || inVolo > 0
  const [ospiti, setOspiti] = useDatiLocali(guests, inPausa, refreshGuests)
  const [elenco, setNuclei] = useDatiLocali(nuclei, inPausa, refreshNuclei)
  // gli handler asincroni (e l'Annulla del toast) leggono sempre lo stato attuale, non quello del loro render
  const stato = useRef({ ospiti, nuclei: elenco })
  stato.current = { ospiti, nuclei: elenco }

  /** Conta i salvataggi in volo: finché ce n'è uno il polling non tocca i dati locali. */
  const salva = useCallback(async (richiesta: () => Promise<Response>) => {
    setInVolo(n => n + 1)
    try { const r = await richiesta(); return r.ok ? r : null } catch { return null } finally { setInVolo(n => n - 1) }
  }, [])

  /** Un solo «Annulla» vivo: un nuovo esito toglie il toast annullabile di prima. */
  const ultimo = useRef<string | null>(null)
  function esito(testo: string, avviso: boolean, annulla?: () => void) {
    if (ultimo.current) removeToast(ultimo.current)
    const id = addToast(testo, avviso ? 'error' : 'info', { duration: 6000, action: annulla ? { label: 'Annulla', onClick: annulla } : undefined })
    ultimo.current = annulla ? id : null
  }

  const trova = (id: string | null) => (id ? stato.current.nuclei.find(n => n.id === id) ?? null : null)
  const metti = (id: string, nucleo_ids: string[]) => setOspiti(cur => cur.map(g => (g.id === id ? { ...g, nucleo_ids } : g)))

  async function spostaPersona(id: string, nucleoId: string | null, annullabile = true): Promise<boolean> {
    const prima = stato.current.ospiti.find(g => g.id === id)
    if (!prima) return false
    const precedente = nucleoDi(prima)
    if (precedente === nucleoId && prima.nucleo_ids.length <= 1) return true
    const nucleo_ids = nucleoId ? [nucleoId] : []
    metti(id, nucleo_ids)
    const ok = await salva(() => fetch('/api/guests', { method: 'PATCH', headers: JSON_H, body: JSON.stringify({ id, nucleo_ids }) }))
    if (!ok) {
      metti(id, prima.nucleo_ids)
      addToast('Spostamento non salvato, riprova', 'error')
      return false
    }
    const { testo, avviso } = testoSpostamentoNucleo(prima, trova(precedente), trova(nucleoId))
    esito(testo, avviso, annullabile ? () => { void spostaPersona(id, precedente, false) } : undefined)
    return true
  }

  /** Riquadro provvisorio subito, poi un solo POST: l'API sposta la persona e genera il link. */
  async function creaNucleo(id: string) {
    const g = stato.current.ospiti.find(x => x.id === id)
    if (!g) return
    const precedente = nucleoDi(g)
    const corpo = { cognome_riferimento: nomeNuovoNucleo(g), invitati_ids: [id], n_componenti: Math.max(1, g.n_persone || 1), n_bomboniere: 1 }
    const tmp: Nucleo = { ...corpo, id: `nuovo-${Date.now()}`, tipo_bomboniera: null, note: null, persone: 0, token: null, invitato: false }
    setNuclei(cur => [...cur, tmp])
    metti(id, [tmp.id])
    const r = await salva(() => fetch('/api/nuclei', { method: 'POST', headers: JSON_H, body: JSON.stringify(corpo) }))
    const nuovo = r ? ((await r.json().catch(() => null)) as Nucleo | null) : null
    if (!nuovo?.id) {
      setNuclei(cur => cur.filter(n => n.id !== tmp.id))
      metti(id, g.nucleo_ids)
      addToast('Nucleo non creato, riprova', 'error')
      return
    }
    setNuclei(cur => cur.map(n => (n.id === tmp.id ? nuovo : n)))
    metti(id, [nuovo.id])
    const { testo, avviso } = testoSpostamentoNucleo(g, trova(precedente), { ...nuovo, cognome_riferimento: `nuovo nucleo ${nuovo.cognome_riferimento}` })
    esito(testo, avviso, async () => {
      if (!(await spostaPersona(id, precedente, false))) return
      const n = trova(nuovo.id)
      if (!n || !eliminabile(n, stato.current.ospiti)) return
      const ok = await salva(() => fetch('/api/nuclei', { method: 'DELETE', headers: JSON_H, body: JSON.stringify({ id: n.id }) }))
      if (ok) setNuclei(cur => cur.filter(x => x.id !== n.id))
      else addToast(`Nucleo ${n.cognome_riferimento} non eliminato, eliminalo a mano`, 'error')
    })
  }

  async function rinomina(id: string, nome: string) {
    const prima = trova(id)
    if (!prima) return
    setNuclei(cur => cur.map(n => (n.id === id ? { ...n, cognome_riferimento: nome } : n)))
    const ok = await salva(() => fetch('/api/nuclei', { method: 'PATCH', headers: JSON_H, body: JSON.stringify({ id, cognome_riferimento: nome }) }))
    if (ok) return
    setNuclei(cur => cur.map(n => (n.id === id ? { ...n, cognome_riferimento: prima.cognome_riferimento } : n)))
    addToast('Nome non salvato, riprova', 'error')
  }

  async function elimina(id: string) {
    if (await onElimina(id)) setNuclei(cur => cur.filter(n => n.id !== id))
  }

  const presa = attiva?.tipo === 'persona' ? ospiti.find(g => g.id === attiva.id) : undefined

  return (
    <>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[270px_minmax(0,1fr)] items-start">
        <aside className="md:sticky md:top-4">
          <SenzaNucleo ospiti={senzaNucleo(ospiti, elenco)} sopra={sopra} inizia={inizia} onPersona={setDaSpostare} />
        </aside>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 items-start">
          {elenco.map(n => (
            <RiquadroNucleo
              key={n.id}
              nucleo={n}
              membri={membri(n.id, ospiti)}
              persone={personeNucleo(n.id, ospiti)}
              sopra={sopra}
              eliminabile={!n.id.startsWith('nuovo-') && eliminabile(n, ospiti)}
              inizia={inizia}
              onPersona={setDaSpostare}
              onRinomina={nome => void rinomina(n.id, nome)}
              onElimina={() => void elimina(n.id)}
            />
          ))}
          <NuovoNucleo sopra={sopra} />
        </div>
      </div>

      {presa && punto && (
        <div aria-hidden="true" className="fixed left-0 top-0 z-[80] w-[230px] pointer-events-none shadow-[0_8px_24px_rgba(42,31,26,.18)] rounded-lg"
          style={{ transform: `translate(${punto.x + 8}px, ${punto.y + 8}px)` }}>
          <CardPersona g={presa} />
        </div>
      )}
      <SpostaInNucleo
        ospite={ospiti.find(g => g.id === daSpostare) ?? null}
        nuclei={elenco}
        ospiti={ospiti}
        onClose={() => setDaSpostare(null)}
        onScegli={dest => {
          const id = daSpostare
          setDaSpostare(null)
          if (!id) return
          if (dest === 'nuovo') { void creaNucleo(id); return }
          void spostaPersona(id, dest)
          // la card ha cambiato riquadro: il fuoco la segue invece di cadere sulla pagina
          setTimeout(() => document.querySelector<HTMLElement>(`[data-ospite="${id}"]`)?.focus(), 0)
        }}
      />
    </>
  )
}
