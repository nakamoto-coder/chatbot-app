export type Role = 'system' | 'user' | 'assistant'

export interface Message {
  role: Role
  content: string
}

export interface ChatResponse {
  session_id: string
  reply: string
  usage: Record<string, unknown>
}
