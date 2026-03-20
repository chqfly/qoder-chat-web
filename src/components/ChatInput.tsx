import { useState, useRef, useEffect } from 'react'
import { SendHorizonal } from 'lucide-react'
import { Button } from './ui/button'

interface ChatInputProps {
  onSend: (content: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = () => {
    const trimmed = value.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setValue('')
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = Math.min(textarea.scrollHeight, 160) + 'px'
    }
  }, [value])

  return (
    <div className="border-t border-border bg-background">
      <div className="max-w-3xl mx-auto p-4">
        <div className="flex items-end gap-2 bg-secondary rounded-2xl border border-border focus-within:border-primary/50 focus-within:shadow-[var(--shadow-glow)] transition-all duration-200 p-2">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入消息..."
            disabled={disabled}
            rows={1}
            className="flex-1 bg-transparent text-foreground placeholder:text-muted-foreground text-[0.9375rem] leading-relaxed resize-none outline-none px-2 py-1.5 max-h-40 scrollbar-thin"
          />
          <Button
            variant="fab"
            size="icon-sm"
            onClick={handleSubmit}
            disabled={!value.trim() || disabled}
            className="flex-shrink-0 rounded-xl"
          >
            <SendHorizonal className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-center text-xs text-muted-foreground mt-2">
          基于 DeepSeek 大模型 · 按 Enter 发送，Shift + Enter 换行
        </p>
      </div>
    </div>
  )
}