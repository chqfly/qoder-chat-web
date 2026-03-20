import type { ChatState, Conversation } from '@/types/chat'

const STORAGE_KEY = 'deepseek-chat-state'

export function loadState(): ChatState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw) as ChatState
    }
  } catch {
    // corrupted data, reset
  }
  return { conversations: [], activeConversationId: null }
}

export function saveState(state: ChatState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // storage full or unavailable
  }
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export function createConversation(title?: string): Conversation {
  const now = Date.now()
  return {
    id: generateId(),
    title: title || '新的对话',
    messages: [],
    createdAt: now,
    updatedAt: now,
  }
}