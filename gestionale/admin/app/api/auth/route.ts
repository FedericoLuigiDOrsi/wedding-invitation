import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createSession, SESSION_SECONDS } from '@/lib/session'

function samePassword(a: string, b: string) {
  const digest = (v: string) => createHash('sha256').update(v).digest()
  return timingSafeEqual(digest(a), digest(b))
}

export async function POST(request: Request) {
  let password: unknown
  try {
    ;({ password } = await request.json())
  } catch {
    return NextResponse.json({ error: 'Richiesta non valida' }, { status: 400 })
  }
  const secret = process.env.ADMIN_PASSWORD
  if (!secret) return NextResponse.json({ error: 'Accesso non configurato' }, { status: 503 })
  if (typeof password !== 'string' || !password || !samePassword(password, secret)) {
    return NextResponse.json({ error: 'Password errata' }, { status: 401 })
  }
  const response = NextResponse.json({ ok: true })
  response.cookies.set('admin_token', await createSession(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: SESSION_SECONDS,
    path: '/',
  })
  return response
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.delete('admin_token')
  return response
}
