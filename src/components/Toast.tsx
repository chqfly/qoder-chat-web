import { cn } from '@/lib/utils'
import { AlertCircle, X } from 'lucide-react'
import { useEffect, useState } from 'react'

interface ToastProps {
  message: string
  type?: 'error' | 'success' | 'info'
  duration?: number
  onClose: () => void
}

export function Toast({ message, type = 'info', duration = 4000, onClose }: ToastProps) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false)
      setTimeout(onClose, 200)
    }, duration)
    return () => clearTimeout(timer)
  }, [duration, onClose])

  return (
    <div
      className={cn(
        'fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 px-4 py-3 rounded-xl border shadow-[var(--shadow-elevated)] text-sm transition-all duration-200',
        visible ? 'animate-scale-in' : 'opacity-0 scale-95',
        type === 'error' && 'bg-destructive/10 border-destructive/30 text-destructive',
        type === 'success' && 'bg-primary/10 border-primary/30 text-primary',
        type === 'info' && 'bg-card border-border text-foreground',
      )}
    >
      {type === 'error' && <AlertCircle className="w-4 h-4 flex-shrink-0" />}
      <span>{message}</span>
      <button onClick={onClose} className="ml-1 opacity-60 hover:opacity-100">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}