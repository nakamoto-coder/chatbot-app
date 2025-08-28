import type { ChatResponse } from './types'

const base = '' // nginx proxies /api/* to backend

export async function sendChat(sessionId: string, message: string, opts?: { temperature?: number; max_new_tokens?: number; top_p?: number }): Promise<ChatResponse> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session_id: sessionId,
      message,
      ...opts
    })
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `HTTP ${res.status}`)
  }
  return res.json()
}

export async function resetSession(sessionId: string) {
  const res = await fetch(`/api/reset/${encodeURIComponent(sessionId)}`, { method: 'POST' })
  if (!res.ok) throw new Error('Reset failed')
}
