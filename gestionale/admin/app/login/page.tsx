'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (res.ok) {
        router.push('/dashboard')
      } else {
        setError('Password errata')
        setLoading(false)
      }
    } catch {
      setError('Connessione assente — riprova')
      setLoading(false)
    }
  }

  return (
    <main className="login-layout">
      <section className="login-story"><span className="brand-monogram">a<span>&</span>k</span><div><p className="eyebrow mb-5">22 maggio 2027 · Valleverde</p><h1>Un giorno speciale.<br />Tutto da costruire, insieme.</h1><p className="text-sm text-[#66594f] mt-7 max-w-sm leading-relaxed">Ogni ospite, ogni dettaglio, ogni piccolo passo verso il vostro sì.</p></div><p className="font-serif text-xl">Arturo & Kira</p></section>
      <section className="login-form" aria-label="Accesso al Wedding Manager"><div>
        <p className="eyebrow mb-4">Wedding Manager</p><h2 className="font-serif text-3xl tracking-tight">Bentornati.</h2><p className="text-sm text-[#78695F] mt-3 mb-8">Il vostro matrimonio vi aspetta. Accedete per continuare i preparativi.</p>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div><label htmlFor="password" className="block text-sm font-medium mb-2">Password di accesso</label><input id="password" name="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} aria-invalid={!!error} aria-describedby={error ? 'login-error' : undefined} placeholder="Inserisci la password" className="w-full h-12 px-4 rounded-lg border border-[#d8cfc1] bg-white text-base" /></div>
          {error && <p id="login-error" role="alert" className="text-sm text-red-700">{error}</p>}
          <button disabled={loading} type="submit" className="w-full h-12 bg-[#AD5138] hover:bg-[#903F2B] text-white font-medium rounded-lg disabled:opacity-60">{loading ? 'Accesso in corso…' : 'Entriamo nei preparativi →'}</button>
        </form><p className="text-xs text-[#78695F] mt-7">Uno spazio riservato a chi organizza il matrimonio.</p>
      </div></section>
    </main>
  )
}
