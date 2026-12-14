import type { Metadata, Viewport } from 'next'
import { Alex_Brush, EB_Garamond, Jost } from 'next/font/google'
import './globals.css'

const alexBrush = Alex_Brush({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-script',
  display: 'swap',
})

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-garamond',
  display: 'swap',
})

const jost = Jost({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-jost',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Arturo & Kira — 22 Maggio 2027',
  description: 'Siete invitati al nostro matrimonio · Valleverde & Valleverde',
  openGraph: {
    title: 'Arturo & Kira ♡',
    description: 'Il 22 Maggio 2027 ci sposiamo — siete invitati',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#FDFAF5',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${alexBrush.variable} ${ebGaramond.variable} ${jost.variable}`}>
      <body>{children}</body>
    </html>
  )
}
