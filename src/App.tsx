import { useState, useRef, useEffect, useCallback } from 'react'
import type { Conversation, Message } from '@/types/chat'
import { loadState, saveState, generateId, createConversation } from '@/lib/storage'
import { sendMessageStream, getApiKey, setApiKey } from '@/lib/api'
import { ChatMessage, TypingIndicator } from '@/components/ChatMessage'
import { ChatInput } from '@/components/ChatInput'
import { Sidebar } from '@/components/Sidebar'
import { EmptyState } from '@/components/EmptyState'
import { ApiKeyDialog } from '@/components/ApiKeyDialog'
import { Toast } from '@/components/Toast'
import { Button } from '@/components/ui/button'
import { Menu, Plus, Square, Settings, Sun, Moon } from 'lucide-react'
import { useTheme } from '@/lib/theme'

const MAX_CONTEXT_MESSAGES = 20

function App() {
  const { theme, toggleTheme } = useTheme()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [apiKeyDialogOpen, setApiKeyDialogOpen] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Load state on mount
  useEffect(() => {
    const state = loadState()
    setConversations(state.conversations)
    setActiveId(state.activeConversationId)
  }, [])

  // Save state on change
  useEffect(() => {
    saveState({ conversations, activeConversationId: activeId })
  }, [conversations, activeId])

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [conversations, streamingContent, scrollToBottom])

  const activeConversation = conversations.find((c) => c.id === activeId) || null

  const updateConversation = (id: string, updater: (conv: Conversation) => Conversation) => {
    setConversations((prev) => prev.map((c) => (c.id === id ? updater(c) : c)))
  }

  // Create new conversation (reuse existing empty one if available)
  const handleNewConversation = () => {
    const emptyConv = conversations.find((c) => c.messages.length === 0)
    if (emptyConv) {
      setActiveId(emptyConv.id)
      return
    }
    const conv = createConversation()
    setConversations((prev) => [...prev, conv])
    setActiveId(conv.id)
  }

  // Delete conversation
  const handleDelete = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id))
    if (activeId === id) {
      setActiveId(null)
    }
  }

  // Rename conversation
  const handleRename = (id: string, title: string) => {
    updateConversation(id, (c) => ({ ...c, title }))
  }

  // Stop streaming
  const handleStop = () => {
    abortRef.current?.abort()
  }

  // Send message
  const handleSend = async (content: string) => {
    let currentId = activeId
    let currentConversations = conversations

    // Create new conversation if none active
    if (!currentId) {
      const conv = createConversation(content.slice(0, 30))
      currentConversations = [...conversations, conv]
      setConversations(currentConversations)
      currentId = conv.id
      setActiveId(conv.id)
    }

    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      content,
      timestamp: Date.now(),
    }

    // Add user message
    const updatedConversations = currentConversations.map((c) => {
      if (c.id !== currentId) return c
      const isDefault = c.title === '新的对话'
      return {
        ...c,
        messages: [...c.messages, userMessage],
        updatedAt: Date.now(),
        title: isDefault ? content.slice(0, 30) : c.title,
      }
    })
    setConversations(updatedConversations)

    // Prepare context (last 20 messages + new user msg)
    const conv = updatedConversations.find((c) => c.id === currentId)!
    const contextMessages = conv.messages.slice(-MAX_CONTEXT_MESSAGES)

    // Start streaming
    setIsStreaming(true)
    setStreamingContent('')

    const abortController = new AbortController()
    abortRef.current = abortController

    let fullContent = ''

    await sendMessageStream(
      contextMessages,
      {
        onChunk: (text) => {
          fullContent += text
          setStreamingContent(fullContent)
        },
        onDone: () => {
          // Add assistant message
          const assistantMessage: Message = {
            id: generateId(),
            role: 'assistant',
            content: fullContent,
            timestamp: Date.now(),
          }
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== currentId) return c
              return {
                ...c,
                messages: [...c.messages, assistantMessage],
                updatedAt: Date.now(),
              }
            })
          )
          setIsStreaming(false)
          setStreamingContent('')
        },
        onError: (error) => {
          setIsStreaming(false)
          setStreamingContent('')
          setToast({ message: error, type: 'error' })
        },
      },
      abortController.signal,
    )
  }

  // Regenerate: re-send the same user message to get a new response
  const handleRegenerate = async (messageId: string) => {
    if (isStreaming || !activeId) return
    const conv = conversations.find((c) => c.id === activeId)
    if (!conv) return

    const msgIndex = conv.messages.findIndex((m) => m.id === messageId)
    if (msgIndex === -1) return

    const userMessage = conv.messages[msgIndex]
    if (userMessage.role !== 'user') return

    // Remove all messages after this user message (the assistant response and anything following)
    const trimmedMessages = conv.messages.slice(0, msgIndex + 1)
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeId) return c
        return { ...c, messages: trimmedMessages, updatedAt: Date.now() }
      })
    )

    // Re-send to get a new response
    const contextMessages = trimmedMessages.slice(-MAX_CONTEXT_MESSAGES)
    setIsStreaming(true)
    setStreamingContent('')

    const abortController = new AbortController()
    abortRef.current = abortController

    let fullContent = ''

    await sendMessageStream(
      contextMessages,
      {
        onChunk: (text) => {
          fullContent += text
          setStreamingContent(fullContent)
        },
        onDone: () => {
          const assistantMessage: Message = {
            id: generateId(),
            role: 'assistant',
            content: fullContent,
            timestamp: Date.now(),
          }
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== activeId) return c
              return {
                ...c,
                messages: [...c.messages, assistantMessage],
                updatedAt: Date.now(),
              }
            })
          )
          setIsStreaming(false)
          setStreamingContent('')
        },
        onError: (error) => {
          setIsStreaming(false)
          setStreamingContent('')
          setToast({ message: error, type: 'error' })
        },
      },
      abortController.signal,
    )
  }

  // Edit user message and regenerate response
  const handleEditMessage = async (messageId: string, newContent: string) => {
    if (isStreaming || !activeId) return
    const conv = conversations.find((c) => c.id === activeId)
    if (!conv) return

    const msgIndex = conv.messages.findIndex((m) => m.id === messageId)
    if (msgIndex === -1) return

    // Update the user message content and remove everything after it
    const updatedMessage: Message = { ...conv.messages[msgIndex], content: newContent, timestamp: Date.now() }
    const trimmedMessages = [...conv.messages.slice(0, msgIndex), updatedMessage]
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeId) return c
        return { ...c, messages: trimmedMessages, updatedAt: Date.now() }
      })
    )

    // Re-send to get a new response
    const contextMessages = trimmedMessages.slice(-MAX_CONTEXT_MESSAGES)
    setIsStreaming(true)
    setStreamingContent('')

    const abortController = new AbortController()
    abortRef.current = abortController

    let fullContent = ''

    await sendMessageStream(
      contextMessages,
      {
        onChunk: (text) => {
          fullContent += text
          setStreamingContent(fullContent)
        },
        onDone: () => {
          const assistantMessage: Message = {
            id: generateId(),
            role: 'assistant',
            content: fullContent,
            timestamp: Date.now(),
          }
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== activeId) return c
              return {
                ...c,
                messages: [...c.messages, assistantMessage],
                updatedAt: Date.now(),
              }
            })
          )
          setIsStreaming(false)
          setStreamingContent('')
        },
        onError: (error) => {
          setIsStreaming(false)
          setStreamingContent('')
          setToast({ message: error, type: 'error' })
        },
      },
      abortController.signal,
    )
  }

  // Handle suggestion clicks
  const handleContainerClick = (e: React.MouseEvent) => {
    const target = (e.target as HTMLElement).closest('[data-suggestion]')
    if (target) {
      const suggestion = target.getAttribute('data-suggestion')
      if (suggestion) handleSend(suggestion)
    }
  }

  const messages = activeConversation?.messages || []
  const hasMessages = messages.length > 0

  return (
    <div className="h-dvh flex flex-col bg-background" onClick={handleContainerClick}>
      {/* Header */}
      <header className="flex items-center justify-between px-4 h-14 border-b border-border flex-shrink-0 bg-background/80 backdrop-blur-md">
        <Button variant="ghost" size="icon-sm" onClick={() => setSidebarOpen(true)}>
          <Menu className="w-5 h-5" />
        </Button>
        <h1 className="text-sm font-medium text-foreground">
          {activeConversation?.title || 'DeepSeek Chat'}
        </h1>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => setApiKeyDialogOpen(true)}>
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Messages area */}
      <main className="flex-1 overflow-y-auto scrollbar-thin">
        {!hasMessages && !isStreaming ? (
          <EmptyState />
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                isGlobalStreaming={isStreaming}
                onRegenerate={handleRegenerate}
                onEdit={handleEditMessage}
              />
            ))}
            {isStreaming && streamingContent && (
              <ChatMessage
                message={{
                  id: 'streaming',
                  role: 'assistant',
                  content: streamingContent,
                  timestamp: Date.now(),
                }}
                isStreaming
              />
            )}
            {isStreaming && !streamingContent && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </main>

      {/* Stop button */}
      {isStreaming && (
        <div className="flex justify-center pb-2 animate-fade-in">
          <Button
            variant="outline"
            size="sm"
            onClick={handleStop}
            className="gap-1.5"
          >
            <Square className="w-3 h-3 fill-current" />
            停止生成
          </Button>
        </div>
      )}

      {/* Input */}
      <ChatInput onSend={handleSend} disabled={isStreaming} />

      {/* FAB - New conversation */}
      {!isStreaming && hasMessages && (
        <Button
          variant="fab"
          size="fab"
          className="fixed bottom-24 right-6 z-30 animate-scale-in"
          onClick={handleNewConversation}
        >
          <Plus className="w-6 h-6" />
        </Button>
      )}

      {/* Sidebar */}
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={handleNewConversation}
        onDelete={handleDelete}
        onRename={handleRename}
      />

      {/* API Key Dialog */}
      <ApiKeyDialog
        open={apiKeyDialogOpen}
        onClose={() => setApiKeyDialogOpen(false)}
        apiKey={getApiKey()}
        onSave={(key) => {
          setApiKey(key)
          setToast({ message: 'API Key 已保存', type: 'success' })
        }}
      />

      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

export default App