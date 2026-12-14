'use client'
import { Suspense, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'

function Sync({ onQuery }: { onQuery: (query: string) => void }) {
  const params = useSearchParams()
  const query = params.get('q') ?? ''
  useEffect(() => { onQuery(query) }, [query, onQuery])
  return null
}

export function SearchParamSync({ onQuery }: { onQuery: (query: string) => void }) {
  return <Suspense fallback={null}><Sync onQuery={onQuery} /></Suspense>
}
