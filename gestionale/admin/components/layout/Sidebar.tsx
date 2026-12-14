'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { MagnifyingGlassIcon as Search, SignOutIcon as LogOut, ArrowUpRightIcon as ArrowUpRight } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { navItems } from './navigation'

export function Sidebar({ pendingRsvpCount = 0, onSearchOpen }: { pendingRsvpCount?: number; onSearchOpen: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  async function handleLogout() {
    const res = await fetch('/api/auth', { method: 'DELETE' })
    if (res.ok) router.push('/login')
  }
  return (
    <aside className="app-sidebar">
      <Link href="/dashboard" className="brand-lockup" aria-label="Wedding Manager, panoramica">
        <span className="brand-monogram">a<span>&</span>k</span>
        <span className="text-xs tracking-[.14em] uppercase text-[#78695F]">Wedding Manager</span>
      </Link>
      <button onClick={onSearchOpen} className="sidebar-search"><Search aria-hidden="true" size={16} /> Cerca nel matrimonio <kbd>⌘ K</kbd></button>
      <nav aria-label="Navigazione principale" className="flex-1">
        {['Il matrimonio', 'Organizzazione'].map(group => (
          <div key={group} className="mb-7">
            <p className="nav-group">{group}</p>
            {navItems.filter(item => item.group === group).map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}
                className={cn('sidebar-link', pathname === href && 'is-active')}>
                <Icon size={18} strokeWidth={1.6} /><span className="flex-1">{label}</span>
                {href === '/invitati' && pendingRsvpCount > 0 && <span className="nav-count">{pendingRsvpCount}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-wedding"><p className="font-serif text-xl">Arturo & Kira</p><p className="text-xs mt-1 text-[#78695F]">22 maggio 2027</p><Link href="/deliverables" className="inline-flex gap-2 items-center text-xs mt-4 text-[#AD5138] font-medium">Un passo alla volta <ArrowUpRight aria-hidden="true" size={14} /></Link></div>
      <button onClick={handleLogout} className="sidebar-link mt-3"><LogOut aria-hidden="true" size={16} /> Esci dall’account</button>
    </aside>
  )
}
