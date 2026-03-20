import { useState, useRef, useEffect } from 'react'
import type { Message } from '@/types/chat'
import { MarkdownRenderer } from './MarkdownRenderer'
import { Bot, User, RefreshCw, Pencil, Check, X } from 'lucide-react'

interface ChatMessageProps {
  message: Message
  isStreaming?: boolean
  isGlobalStreaming?: boolean
  onRegenerate?: (messageId: string) => void
  onEdit?: (messageId: string, newContent: string) => void
}

export function ChatMessage({ message, isStreaming, isGlobalStreaming, onRegenerate, onEdit }: ChatMessageProps) {
  const isUser = message.role === 'user'
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(message.content)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }, [isEditing])

  const handleEditConfirm = () => {
    const trimmed = editContent.trim()
    if (!trimmed) return
    setIsEditing(false)
    onEdit?.(message.id, trimmed)
  }

  const handleEditCancel = () => {
    setIsEditing(false)
    setEditContent(message.content)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleEditConfirm()
    }
    if (e.key === 'Escape') {
      handleEditCancel()
    }
  }

  const showActions = isUser && !isGlobalStreaming && !isEditing

  return (
    <div className={`animate-slide-up ${isUser ? 'flex flex-col items-end' : ''}`}>
      <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
        {/* Avatar */}
        <div
          className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
            isUser ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
          }`}
        >
          {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
        </div>

        {/* Content */}
        <div
          className={`max-w-[75%] rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-chat-user text-foreground rounded-tr-sm'
              : 'bg-chat-assistant text-foreground rounded-tl-sm'
          }`}
        >
          {isUser ? (
            isEditing ? (
              <div className="min-w-[200px]">
                <textarea
                  ref={textareaRef}
                  value={editContent}
                  onChange={(e) => {
                    setEditContent(e.target.value)
                    e.target.style.height = 'auto'
                    e.target.style.height = e.target.scrollHeight + 'px'
                  }}
                  onKeyDown={handleKeyDown}
                  className="w-full bg-transparent border-none outline-none resize-none text-[0.9375rem] leading-relaxed text-foreground"
                  rows={1}
                />
                <div className="flex items-center justify-end gap-1.5 mt-2">
                  <button
                    onClick={handleEditCancel}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                    title="取消"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleEditConfirm}
                    className="p-1 rounded-md text-primary hover:bg-primary/10 transition-colors"
                    title="确认"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <p className="whitespace-pre-wrap leading-relaxed text-[0.9375rem]">{message.content}</p>
            )
          ) : (
            <div className="text-[0.9375rem]">
              <MarkdownRenderer content={message.content} />
              {isStreaming && (
                <span className="inline-block w-1.5 h-5 bg-primary rounded-sm animate-pulse ml-0.5 align-middle" />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Action buttons below user message */}
      {showActions && (
        <div className="flex items-center gap-1 mt-1 mr-11">
          <button
            onClick={() => onRegenerate?.(message.id)}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            title="重新生成"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setEditContent(message.content)
              setIsEditing(true)
            }}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            title="编辑消息"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}

export function TypingIndicator() {
  return (
    <div className="flex gap-3 animate-slide-up">
      <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center bg-secondary text-muted-foreground">
        <Bot className="w-4 h-4" />
      </div>
      <div className="bg-chat-assistant rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse-dot" />
          <span className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse-dot [animation-delay:0.2s]" />
          <span className="w-2 h-2 rounded-full bg-muted-foreground animate-pulse-dot [animation-delay:0.4s]" />
        </div>
      </div>
    </div>
  )
}