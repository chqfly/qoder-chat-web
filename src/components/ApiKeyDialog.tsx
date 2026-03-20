import { useState, useEffect } from 'react'
import { Button } from './ui/button'
import { X, Key, Eye, EyeOff } from 'lucide-react'

interface ApiKeyDialogProps {
  open: boolean
  onClose: () => void
  apiKey: string
  onSave: (key: string) => void
}

export function ApiKeyDialog({ open, onClose, apiKey, onSave }: ApiKeyDialogProps) {
  const [value, setValue] = useState(apiKey)
  const [showKey, setShowKey] = useState(false)

  useEffect(() => {
    if (open) {
      setValue(apiKey)
    }
  }, [open, apiKey])

  if (!open) return null

  const handleSave = () => {
    onSave(value.trim())
    onClose()
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-background/70 backdrop-blur-sm z-50 animate-fade-in"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
        <div
          className="w-full max-w-md bg-card border border-border rounded-2xl shadow-[var(--shadow-elevated)] animate-scale-in"
          onClick={(e) => e.stopPropagation()}
          onPaste={(e) => e.stopPropagation()}
          onCopy={(e) => e.stopPropagation()}
          onCut={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-6 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Key className="w-4 h-4 text-primary" />
              </div>
              <h3 className="text-base font-semibold text-foreground">API Key 设置</h3>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Body */}
          <div className="px-6 py-4">
            <p className="text-sm text-muted-foreground mb-4">
              请输入你的 DeepSeek API Key，密钥仅保存在本地浏览器中。
            </p>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="sk-..."
                className="w-full bg-secondary text-foreground placeholder:text-muted-foreground text-sm rounded-xl border border-border focus:border-primary/50 focus:shadow-[var(--shadow-glow)] outline-none px-4 py-3 pr-10 transition-all duration-200 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 px-6 pb-6">
            <Button variant="ghost" size="sm" onClick={onClose}>
              取消
            </Button>
            <Button size="sm" onClick={handleSave}>
              保存
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}