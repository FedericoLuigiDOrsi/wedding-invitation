import Link from 'next/link'
export default function NotFound() {
  return <main className="min-h-[100dvh] grid place-items-center p-8"><div className="max-w-md"><p className="eyebrow">Wedding Manager · 404</p><h1 className="page-title mt-4">Qui manca un tassello.</h1><p className="text-[#78695F] mb-6">Questa pagina non esiste. Riparti dalla panoramica del matrimonio.</p><Link href="/dashboard" className="text-[#AD5138] underline">Torna alla panoramica →</Link></div></main>
}
