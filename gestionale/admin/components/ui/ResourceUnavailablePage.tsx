'use client'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'

export function ResourceUnavailablePage({ title, onRetry }: { title: string; onRetry: () => void }) {
  return <AppShell><div className="page-content"><h1 className="page-title">{title}</h1><div className="empty-state" role="alert"><WarningCircleIcon aria-hidden="true" size={32} /><h2>I dati non sono disponibili</h2><p>Non siamo riusciti a caricare questa sezione. Riprova per vedere le informazioni aggiornate.</p><button className="button-primary" onClick={onRetry}>Riprova</button></div></div></AppShell>
}
