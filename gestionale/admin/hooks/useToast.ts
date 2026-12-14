'use client'
import { useState, useCallback, useRef, useEffect } from 'react'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
  duration: number
  action?: ToastAction
}

interface ToastOptions {
  duration?: number
  action?: ToastAction
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const removeToast = useCallback((id: string) => {
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const addToast = useCallback((
    message: string,
    type: Toast['type'] = 'info',
    options?: ToastOptions,
  ): string => {
    const id = Math.random().toString(36).slice(2)
    const duration = options?.duration ?? 4000
    setToasts(prev => [...prev, { id, message, type, duration, action: options?.action }])
    const timer = setTimeout(() => removeToast(id), duration)
    timers.current.set(id, timer)
    return id
  }, [removeToast])

  useEffect(() => {
    const timersRef = timers.current
    return () => timersRef.forEach(clearTimeout)
  }, [])

  return { toasts, addToast, removeToast }
}
