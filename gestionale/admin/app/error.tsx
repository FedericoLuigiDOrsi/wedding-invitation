'use client'
import Link from 'next/link'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="min-h-[100dvh] grid place-items-center p-8"><div className="max-w-md" role="alert"><p className="eyebrow">Wedding Manager</p><h1 className="page-title mt-4">Qualcosa si è fermato.</h1><p className="text-[#78695F] mb-6">Non siamo riusciti a caricare questa schermata. Prova a riaprirla.</p><button onClick={reset} className="bg-[#AD5138] text-white rounded-lg px-5 py-3 mr-4">Riprova</button><Link href="/dashboard" className="text-[#AD5138] underline">Torna alla panoramica</Link></div></main>
}
