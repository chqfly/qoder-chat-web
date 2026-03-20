import type { Message } from '@/types/chat'

const API_URL = 'https://api.deepseek.com/chat/completions'
const MODEL = 'deepseek-chat'
const STORAGE_API_KEY = 'deepseek-api-key'

export function getApiKey(): string {
  return localStorage.getItem(STORAGE_API_KEY) || ''
}

export function setApiKey(key: string): void {
  localStorage.setItem(STORAGE_API_KEY, key)
}

interface StreamCallbacks {
  onChunk: (text: string) => void
  onDone: () => void
  onError: (error: string) => void
}

export async function sendMessageStream(
  messages: Message[],
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<void> {
  const apiKey = getApiKey()
  if (!apiKey) {
    callbacks.onError('请先设置 API Key')
    return
  }

  const apiMessages = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }))

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: apiMessages,
        stream: true,
      }),
      signal,
    })

    if (!response.ok) {
      const errorText = await response.text()
      callbacks.onError(`API 请求失败 (${response.status}): ${errorText}`)
      return
    }

    const reader = response.body?.getReader()
    if (!reader) {
      callbacks.onError('无法读取响应流')
      return
    }

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data: ')) continue
        const data = trimmed.slice(6)
        if (data === '[DONE]') {
          callbacks.onDone()
          return
        }
        try {
          const parsed = JSON.parse(data)
          const content = parsed.choices?.[0]?.delta?.content
          if (content) {
            callbacks.onChunk(content)
          }
        } catch {
          // skip malformed JSON
        }
      }
    }

    callbacks.onDone()
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      callbacks.onDone()
      return
    }
    callbacks.onError(err instanceof Error ? err.message : '未知错误')
  }
}