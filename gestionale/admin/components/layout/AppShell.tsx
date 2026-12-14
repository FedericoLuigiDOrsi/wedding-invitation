// admin/components/layout/AppShell.tsx
'use client'
import { useState, useEffect, useCallback } from 'react'
import { differenceInDays, parseISO } from 'date-fns'
import { Sidebar } from './Sidebar'
import { MobileNav } from './MobileNav'
import { CommandPalette } from '@/components/ui/CommandPalette'
import { PageTransition } from '@/components/ui/PageTransition'
import { weddingConfig } from '@/config/wedding.config'
import type { Guest } from '@/types'

export function AppShell({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)

  // Fetch guest count only when deadline is within 30 days
  const fetchPending = useCallback(async () => {
    const days = differenceInDays(parseISO(weddingConfig.rsvpDeadline), new Date())
    if (days > 30) return
    fetch('/api/guests')
      .then(r => r.json())
      .then((guests: Guest[]) => {
        setPendingCount(guests.filter(g => g.rsvp_status === 'in_attesa').length)
      })
      .catch(() => {})
  }, [])

  useEffect(() => { fetchPending() }, [fetchPending])

  // Global Cmd+K / Ctrl+K listener
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setPaletteOpen(v => !v)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const daysToDeadline = differenceInDays(parseISO(weddingConfig.rsvpDeadline), new Date())
  const showBadge = daysToDeadline <= 30 && pendingCount > 0

  return (
    <div className="app-shell">
      <Sidebar onSearchOpen={() => setPaletteOpen(true)} pendingRsvpCount={showBadge ? pendingCount : 0} />
      <a href="#main-content" className="skip-link">Vai al contenuto</a>
      <main id="main-content" tabIndex={-1} className="app-main">
        <header className="app-topbar"><span>Arturo & Kira <span className="text-[#78695F] hidden sm:inline"> / Il nostro matrimonio</span></span><button onClick={() => setPaletteOpen(true)} aria-label="Apri ricerca" className="topbar-search">Cerca <span aria-hidden="true">⌘ K</span></button></header>
        <PageTransition>{children}</PageTransition>
      </main>
      <MobileNav
        onSearchOpen={() => setPaletteOpen(true)}
        pendingRsvpCount={showBadge ? pendingCount : 0}
      />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
