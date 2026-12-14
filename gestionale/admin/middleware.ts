import { verifySession } from './lib/session'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const token = await verifySession(request.cookies.get('admin_token')?.value, process.env.ADMIN_PASSWORD)
  const { pathname } = request.nextUrl
  const isLoginPage = pathname === '/login'
  const isAuthRoute = pathname === '/api/auth'
  const isApiRoute = pathname.startsWith('/api/')

  if (!token && isApiRoute && !isAuthRoute) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!token && !isLoginPage && !isApiRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  if (token && isLoginPage) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|sw.js|workbox-).*)'],
}
