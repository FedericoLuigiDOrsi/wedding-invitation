'use client'
import { useState, useEffect, useCallback, useRef } from 'react'

interface PollingState<T> {
  data: T | null
  loading: boolean
  error: string | null
  lastUpdated: Date | null
  refresh: () => void
}

export function useAirtablePolling<T>(
  fetcher: () => Promise<T>,
  options?: { interval?: number }
): PollingState<T> {
  const intervalMs = options?.interval ?? 30000
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher
  // conta le richieste: una risposta più vecchia dell'ultima partita non sovrascrive i dati
  const ultimaRef = useRef(0)

  const doFetch = useCallback(async (showLoading = false) => {
    const mia = ++ultimaRef.current
    if (showLoading) setLoading(true)
    setError(null)
    try {
      const result = await fetcherRef.current()
      if (mia !== ultimaRef.current) return
      const r = result as Record<string, unknown>
      if (
        result !== null &&
        typeof result === 'object' &&
        !Array.isArray(result) &&
        typeof r.error === 'string'
      ) {
        throw new Error(r.error)
      }
      setData(result)
      setLastUpdated(new Date())
    } catch (e) {
      if (mia !== ultimaRef.current) return
      setError(e instanceof Error ? e.message : 'Errore di connessione')
    } finally {
      if (showLoading) setLoading(false)
    }
  }, [])

  useEffect(() => {
    doFetch(true)

    const startPolling = () => {
      const id = setInterval(() => {
        if (!document.hidden) doFetch(false)
      }, intervalMs)
      return id
    }

    let intervalId = startPolling()

    const handleVisibility = () => {
      if (!document.hidden) {
        doFetch(false)
        clearInterval(intervalId)
        intervalId = startPolling()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [doFetch, intervalMs])

  return { data, loading, error, lastUpdated, refresh: () => doFetch(true) }
}
