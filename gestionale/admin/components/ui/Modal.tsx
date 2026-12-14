'use client'
import { Dialog } from '@base-ui/react/dialog'
import { XIcon as X } from '@phosphor-icons/react'
import { cn } from '@/lib/utils'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg'
}

export function Modal({ open, onClose, title, children, size = 'md' }: ModalProps) {
  return <Dialog.Root open={open} onOpenChange={value => { if (!value) onClose() }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="dialog-backdrop" />
      <Dialog.Popup className={cn('dialog-panel', { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }[size])}>
        <div className="dialog-header"><Dialog.Title className="font-serif text-2xl">{title}</Dialog.Title><Dialog.Close aria-label="Chiudi" className="icon-button"><X aria-hidden="true" size={20} /></Dialog.Close></div>
        <div className="dialog-body">{children}</div>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>
}
