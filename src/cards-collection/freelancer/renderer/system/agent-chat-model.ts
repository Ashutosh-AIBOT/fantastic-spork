import { create } from 'zustand'

export interface ChatMessage { id: number; role: 'user' | 'agent'; text: string; at: number }

/** The conversation of each card with its agent, kept while the app runs (switching tabs does not lose it). */
export const useAgentChats = create<{ byCard: Record<string, ChatMessage[]>; add: (card: string, role: ChatMessage['role'], text: string) => void }>((set, get) => ({
  byCard: {},
  add: (card, role, text) => { const list = get().byCard[card] ?? []; set({ byCard: { ...get().byCard, [card]: [...list, { id: (list.at(-1)?.id ?? 0) + 1, role, text, at: Date.now() }] } }) }
}))

export interface Line { kind: 'text' | 'item'; text: string; title?: string; site?: string; url?: string }

/** The agent's answer as lines: "• title (site) https://…" becomes a link with its website, anything else stays text. */
export function parseAnswer(text: string): Line[] {
  return text.split('\n').filter((l) => l.trim()).map((l) => {
    const m = /^•\s+(.*?)(?:\s+\(([^()]+)\))?\s+(https?:\/\/\S+)$/.exec(l.trim())
    return m ? { kind: 'item', text: l, title: m[1], site: m[2], url: m[3] } : { kind: 'text', text: l.replace(/^•\s*/, '• ') }
  })
}

export const SUGGESTIONS: ReadonlyArray<{ icon: string; label: string; ask: string }> = [
  { icon: '🆕', label: 'What is new today?', ask: 'what is new today' },
  { icon: '🔥', label: 'What is trending right now?', ask: 'what is trending right now' },
  { icon: '🏆', label: 'Show the top of each list', ask: 'show the top of each ranking with the numbers' },
  { icon: '⚠️', label: 'Which websites are failing or not read?', ask: 'which sites are failing' },
  { icon: '📚', label: 'How many do I follow?', ask: 'how many sites do I follow' },
  { icon: '🔄', label: 'Read them now', ask: 'read now' }
]
