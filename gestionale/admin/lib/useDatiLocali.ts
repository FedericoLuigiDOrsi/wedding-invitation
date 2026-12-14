'use client'
import { useEffect, useRef, useState } from 'react'

/**
 * Copia locale dei dati del polling, da modificare subito a ogni gesto.
 * In pausa (gesto in corso o salvataggio in volo) il polling non la sovrascrive.
 * A fine pausa il dato remoto già arrivato può essere più vecchio del salvataggio:
 * lo si scarta e si chiede un aggiornamento fresco.
 */
export function useDatiLocali<T>(remoti: T[] | null, inPausa: boolean, aggiorna: () => void) {
  const [locali, setLocali] = useState<T[]>(remoti ?? [])
  const aggiornaRef = useRef(aggiorna)
  aggiornaRef.current = aggiorna
  const eraInPausa = useRef(inPausa)
  const scarta = useRef<T[] | null>(null)

  useEffect(() => {
    if (eraInPausa.current && !inPausa) {
      scarta.current = remoti
      aggiornaRef.current()
    }
    eraInPausa.current = inPausa
    if (!inPausa && remoti && remoti !== scarta.current) setLocali(remoti)
  }, [remoti, inPausa])

  return [locali, setLocali] as const
}
