'use client'
import { useEffect, useState } from 'react'
import { ArrowClockwiseIcon as RefreshCw } from '@phosphor-icons/react'
interface DataFreshnessProps { lastUpdated: Date | null; loading: boolean; error: string | null; onRefresh?: () => void }
export function DataFreshness({ lastUpdated, loading, error, onRefresh }: DataFreshnessProps) {
  const [minutes, setMinutes] = useState(0)
  useEffect(() => {
    if (!lastUpdated) return
    const update = () => setMinutes(Math.floor((Date.now() - lastUpdated.getTime()) / 60000))
    update(); const id = setInterval(update, 30000); return () => clearInterval(id)
  }, [lastUpdated])
  const label = loading ? 'Aggiornamento…' : error ? 'Dati non aggiornati · Riprova' : !lastUpdated ? 'Aggiorna dati' : minutes === 0 ? 'Dati aggiornati' : `Aggiornato ${minutes} min fa`
  return <button type="button" onClick={onRefresh} disabled={loading || !onRefresh} aria-label={error ? 'Errore di caricamento. Riprova ad aggiornare i dati' : 'Aggiorna i dati'} className={`inline-flex items-center gap-2 py-2 text-xs ${error ? 'text-red-700' : 'text-[#78695F]'}`}><RefreshCw aria-hidden="true" size={13} className={loading ? 'animate-spin' : ''} /><span role="status">{label}</span></button>
}
