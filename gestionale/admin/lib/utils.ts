import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { weddingConfig } from '@/config/wedding.config'
import { format, differenceInCalendarDays } from 'date-fns'
import { it } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)
}

export function formatDate(dateString: string): string {
  return format(new Date(dateString), 'd MMMM yyyy', { locale: it })
}

export function daysToWedding(): number {
  const wedding = new Date(weddingConfig.dataMatrimonio)
  return differenceInCalendarDays(wedding, new Date())
}

export function saldoFornitore(f: { preventivo: number; acconto_pagato: number }): number {
  return f.preventivo - f.acconto_pagato
}
