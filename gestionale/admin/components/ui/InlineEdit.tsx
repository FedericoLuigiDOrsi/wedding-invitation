// admin/components/ui/InlineEdit.tsx
'use client'
import { useState, useRef, useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface SelectOption { value: string; label: string }

interface InlineEditProps {
  value: string
  onSave: (value: string) => Promise<void>
  type?: 'text' | 'textarea' | 'select'
  options?: SelectOption[]
  placeholder?: string
  displayValue?: string
  className?: string
}

export function InlineEdit({
  value,
  onSave,
  type = 'text',
  options = [],
  placeholder = '—',
  displayValue,
  className,
}: InlineEditProps) {
  const reduced = useReducedMotion()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [saving, setSaving] = useState(false)
  const [flashGreen, setFlashGreen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement>(null)

  useEffect(() => {
    if (editing) {
      setDraft(value)
      setTimeout(() => ref.current?.focus(), 10)
    }
  }, [editing, value])

  async function handleSave() {
    if (draft === value) { setEditing(false); return }
    setSaving(true)
    setError(null)
    try {
      await onSave(draft)
      setEditing(false)
      setFlashGreen(true)
      setTimeout(() => setFlashGreen(false), 400)
    } catch {
      setError('Errore nel salvataggio')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setEditing(false)
    setError(null)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && type !== 'textarea') handleSave()
    if (e.key === 'Escape') handleCancel()
  }

  const fieldClass = 'border-[1.5px] border-[#AD5138] rounded-lg outline-none bg-[#F8F6F1] text-sm text-[#2a1f1a] px-2 py-1 transition-all focus:ring-2 focus:ring-[#AD5138]/20'

  if (!editing) {
    return (
      <motion.span
        animate={!reduced && flashGreen ? { backgroundColor: ['rgba(139,158,106,0.15)', 'rgba(139,158,106,0)'] } : {}}
        transition={{ duration: 0.4 }}
        onClick={() => setEditing(true)}
        className={cn(
          'cursor-pointer rounded px-1 -mx-1 hover:bg-[#f5f0e8] transition-colors text-sm',
          value ? 'text-[#2a1f1a]' : 'text-[#78695F] italic',
          className,
        )}
      >
        {(displayValue ?? value) || placeholder}
      </motion.span>
    )
  }

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <motion.div
        initial={reduced ? false : { scale: 1 }}
        animate={{ scale: 1.01 }}
        transition={{ duration: 0.1 }}
        className="flex items-start gap-1.5 flex-wrap"
      >
        {type === 'textarea' ? (
          <textarea
            ref={ref as React.RefObject<HTMLTextAreaElement>}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={3}
            className={cn(fieldClass, 'resize-none w-full')}
          />
        ) : type === 'select' ? (
          <select
            ref={ref as React.RefObject<HTMLSelectElement>}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            className={fieldClass}
          >
            {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ) : (
          <input
            ref={ref as React.RefObject<HTMLInputElement>}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className={cn(fieldClass, 'w-40')}
          />
        )}
        <div className="flex gap-1">
          <button
            onClick={handleCancel}
            className="text-xs text-[#78695F] hover:text-[#7A4A3A] px-1.5 py-1 rounded hover:bg-[#f5f0e8] transition-colors"
          >✕</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="text-xs font-medium bg-[#AD5138] text-white px-2.5 py-1 rounded-lg hover:bg-[#903F2B] transition-colors disabled:opacity-50 flex items-center gap-1"
          >
            {saving
              ? <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeOpacity="0.25"/><path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="4"/></svg>
              : 'Salva'
            }
          </button>
        </div>
      </motion.div>
      {error && <p className="text-xs text-[#994C42] animate-wiggle">{error}</p>}
    </div>
  )
}
