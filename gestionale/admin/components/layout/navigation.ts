import { EnvelopeSimpleIcon, SquaresFourIcon as LayoutDashboard, UsersIcon as Users, GiftIcon as Gift, BagIcon as ShoppingBag, ReceiptIcon as Receipt, CheckSquareIcon as CheckSquare, ChartPieSliceIcon as PieChart, ForkKnifeIcon as ForkKnife } from '@phosphor-icons/react'

export const navItems = [
  { href: '/dashboard', label: 'Panoramica', icon: LayoutDashboard, group: 'Il matrimonio' },
  { href: '/inviti', label: 'Inviti', icon: EnvelopeSimpleIcon, group: 'Il matrimonio' },
  { href: '/invitati', label: 'Invitati', icon: Users, group: 'Il matrimonio' },
  { href: '/tavoli', label: 'Tavoli', icon: ForkKnife, group: 'Il matrimonio' },
  { href: '/bomboniere', label: 'Bomboniere', icon: Gift, group: 'Il matrimonio' },
  { href: '/deliverables', label: 'Attività', icon: CheckSquare, group: 'Organizzazione' },
  { href: '/shopping', label: 'Acquisti', icon: ShoppingBag, group: 'Organizzazione' },
  { href: '/fornitori', label: 'Fornitori e spese', icon: Receipt, group: 'Organizzazione' },
  { href: '/budget', label: 'Budget', icon: PieChart, group: 'Organizzazione' },
]
