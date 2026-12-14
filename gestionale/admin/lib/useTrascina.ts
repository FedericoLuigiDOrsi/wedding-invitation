'use client'
import { useCallback, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

export type Presa = { tipo: 'persona' | 'tavolo'; id: string }

interface Opzioni {
  /** destinazione = valore `data-drop` dell'elemento sotto il puntatore, null se nessuno */
  suRilascio: (p: Presa, destinazione: string | null) => void
  suMovimento?: (p: Presa, x: number, y: number) => void
}

const SOGLIA_PX = 5
/** col dito la presa parte solo dopo una pressione ferma: prima il gesto resta uno scorrimento */
const PRESSIONE_MS = 300

/**
 * Trascinamento con pointer events (mouse, dito, penna).
 * Sotto la soglia non parte niente: il click nativo del bottone resta il tocco (e la tastiera).
 * Col dito serve una pressione ferma di PRESSIONE_MS; un movimento prima lascia scorrere la pagina.
 * Gli elementi trascinabili tengono `touch-action: manipulation`, le destinazioni hanno `data-drop`.
 */
export function useTrascina(opz: Opzioni) {
  const opzRef = useRef(opz)
  opzRef.current = opz
  const [attiva, setAttiva] = useState<Presa | null>(null)
  const [sopra, setSopra] = useState<string | null>(null)
  const [punto, setPunto] = useState<{ x: number; y: number } | null>(null)

  const inizia = useCallback((e: ReactPointerEvent, p: Presa) => {
    if (e.button !== 0) return
    const x0 = e.clientX
    const y0 = e.clientY
    const id = e.pointerId
    const dito = e.pointerType === 'touch'
    let pronto = !dito
    const timer = dito ? window.setTimeout(() => { pronto = true }, PRESSIONE_MS) : 0
    let mosso = false
    let dest: string | null = null

    const muovi = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      if (!dito && ev.buttons === 0) return fine(true) // tasto lasciato fuori dalla finestra
      if (!mosso) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < SOGLIA_PX) return
        if (!pronto) return fine(true) // il dito si è mosso subito: è uno scorrimento
        mosso = true
        setAttiva(p)
      }
      ev.preventDefault()
      setPunto({ x: ev.clientX, y: ev.clientY })
      opzRef.current.suMovimento?.(p, ev.clientX, ev.clientY)
      // la destinazione sotto il puntatore; solo i toast sono trasparenti (la barra mobile no: rilasciarci sopra rinuncia)
      const el = document.elementsFromPoint(ev.clientX, ev.clientY)
        .find(x => !x.closest('[data-toast]'))?.closest<HTMLElement>('[data-drop]')
      const d = el?.dataset.drop ?? null
      if (d !== dest) { dest = d; setSopra(d) }
    }
    // dopo la pressione ferma il dito non deve più far scorrere la pagina
    const bloccaScorrimento = (ev: TouchEvent) => { if (pronto && ev.cancelable) ev.preventDefault() }
    function fine(annulla: boolean) {
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', muovi)
      window.removeEventListener('pointerup', rilascia)
      window.removeEventListener('pointercancel', interrompi)
      window.removeEventListener('touchmove', bloccaScorrimento)
      setAttiva(null); setSopra(null); setPunto(null)
      if (mosso && !annulla) opzRef.current.suRilascio(p, dest)
    }
    const rilascia = (ev: PointerEvent) => { if (ev.pointerId === id) fine(false) }
    const interrompi = (ev: PointerEvent) => { if (ev.pointerId === id) fine(true) }
    window.addEventListener('pointermove', muovi, { passive: false })
    window.addEventListener('touchmove', bloccaScorrimento, { passive: false })
    window.addEventListener('pointerup', rilascia)
    window.addEventListener('pointercancel', interrompi)
  }, [])

  return { inizia, attiva, sopra, punto }
}
