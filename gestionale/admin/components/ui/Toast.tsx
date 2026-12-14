'use client'
import { useState } from 'react'
import { CheckCircleIcon as CheckCircle2, XCircleIcon as XCircle, InfoIcon as Info, XIcon as X } from '@phosphor-icons/react'
import type { Toast } from '@/hooks/useToast'
import { cn } from '@/lib/utils'

interface ToastItemProps {
  toast: Toast
  onRemove: (id: string) => void
}

const CONFIG = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-[#5F704F]',
    barColor: 'bg-[#5F704F]',
  },
  error: {
    icon: XCircle,
    iconColor: 'text-[#994C42]',
    barColor: 'bg-[#994C42]',
  },
  info: {
    icon: Info,
    iconColor: 'text-[#AD5138]',
    barColor: 'bg-[#AD5138]',
  },
}

function ToastItem({ toast, onRemove }: ToastItemProps) {
  const [exiting, setExiting] = useState(false)
  const cfg = CONFIG[toast.type]
  const Icon = cfg.icon

  function dismiss() {
    setExiting(true)
  }

  function handleAction() {
    toast.action?.onClick()
    dismiss()
  }

  function handleAnimationEnd() {
    if (exiting) onRemove(toast.id)
  }

  return (
    <div
      className={cn(
        'relative flex items-start gap-3 px-4 py-3 rounded-2xl shadow-lg max-w-sm min-w-[240px] overflow-hidden',
        'bg-white border border-[#ece8e0]',
        exiting ? 'animate-toast-out' : 'animate-toast-in',
      )}
      onAnimationEnd={handleAnimationEnd}
    >
      {/* Countdown progress bar */}
      <div
        className={cn('absolute bottom-0 left-0 h-[2px] rounded-full origin-left', cfg.barColor)}
        style={{
          animation: `toast-countdown ${toast.duration}ms linear forwards`,
        }}
      />

      <Icon aria-hidden="true" size={18} className={cn('flex-shrink-0 mt-0.5', cfg.iconColor)} />

      <div className="flex-1 min-w-0">
        <p className="text-sm text-[#2a1f1a] font-medium leading-snug">{toast.message}</p>
        {toast.action && (
          <button
            onClick={handleAction}
            className="mt-1 text-xs font-semibold text-[#AD5138] hover:text-[#903F2B] transition-colors"
          >
            {toast.action.label}
          </button>
        )}
      </div>

      <button
        onClick={dismiss}
        className="flex-shrink-0 -my-2.5 -mr-3 inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#78695F] hover:text-[#7A4A3A] hover:bg-[#f3eee7] transition-colors"
        aria-label="Chiudi notifica"
      >
        <X aria-hidden="true" size={16} />
      </button>
    </div>
  )
}

interface ToastContainerProps {
  toasts: Toast[]
  onRemove: (id: string) => void
}

export function ToastContainer({ toasts, onRemove }: ToastContainerProps) {
  // La regione live resta sempre montata: gli screen reader annunciano solo ciò che entra in una regione già presente.
  return (
    <>
      <style>{`
        @keyframes toast-countdown {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>
      <div role="status" aria-live="polite" data-toast className="fixed bottom-24 md:bottom-6 right-4 z-50 flex flex-col gap-2 items-end">
        {toasts.map(toast => (
          <ToastItem key={toast.id} toast={toast} onRemove={onRemove} />
        ))}
      </div>
    </>
  )
}
