'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ListIcon as Menu, MagnifyingGlassIcon as Search, SignOutIcon as LogOut } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'
import { Modal } from '@/components/ui/Modal'
import { navItems } from './navigation'

export function MobileNav({ onSearchOpen, pendingRsvpCount = 0 }: { onSearchOpen: () => void; pendingRsvpCount?: number }) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const primary = ['/dashboard', '/inviti', '/invitati']
  const secondaryActive = !primary.includes(pathname)
  return <>
    <nav aria-label="Navigazione mobile" className="mobile-nav">
      {primary.map(href => {
        const item = navItems.find(n => n.href === href)!
        const Icon = item.icon
        return <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} className={cn('mobile-nav-item', pathname === href && 'is-active')}>
          <Icon size={20} strokeWidth={1.7} /><span>{href === '/dashboard' ? 'Home' : item.label}{href === '/invitati' && pendingRsvpCount > 0 ? ` · ${pendingRsvpCount}` : ''}</span>
        </Link>
      })}
      <button onClick={onSearchOpen} className="mobile-nav-item"><Search aria-hidden="true" size={20} strokeWidth={1.7} /><span>Cerca</span></button>
      <button onClick={() => setOpen(true)} aria-expanded={open} className={cn('mobile-nav-item', secondaryActive && 'is-active')}><Menu aria-hidden="true" size={20} strokeWidth={1.7} /><span>Altro</span></button>
    </nav>
    <Modal open={open} onClose={() => setOpen(false)} title="Il tuo matrimonio">
      <nav aria-label="Tutte le sezioni" className="space-y-1">{navItems.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={pathname === href ? 'page' : undefined} className={cn('sidebar-link', pathname === href && 'is-active')}><Icon size={20} />{label}</Link>)}</nav>
      <button className="sidebar-link mt-5" onClick={async () => { const res = await fetch('/api/auth', { method: 'DELETE' }); if (res.ok) router.push('/login') }}><LogOut aria-hidden="true" size={18} />Esci dall’account</button>
    </Modal>
  </>
}
