'use client'
import { Suspense, useEffect, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

function Watcher({ path, onOpen }: { path: string; onOpen: () => void }) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const callback = useRef(onOpen)
  callback.current = onOpen
  const handled = useRef(false)
  const isNew = searchParams.get('new') === '1'
  useEffect(() => {
    if (!isNew) { handled.current = false; return }
    if (handled.current) return
    handled.current = true
    callback.current()
    const next = new URLSearchParams(searchParams.toString())
    next.delete('new')
    router.replace(`${path}${next.size ? `?${next}` : ''}`, { scroll: false })
  }, [isNew, searchParams, router, path])
  return null
}

export function OpenOnNewParam(props: { path: string; onOpen: () => void }) {
  return <Suspense fallback={null}><Watcher {...props} /></Suspense>
}
