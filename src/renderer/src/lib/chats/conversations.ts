import { mirrorChats } from './mirror'
/**
 * Conversations of one card's Xomni, kept in this app's browser storage: one conversation holds many messages
 * (like Claude), has a title the person can rename, and survives restarts. The list on the left shows these,
 * never one row per question.
 */
export interface StoredMsg { id: number; mine: boolean; text: string; ai?: boolean | string; answer?: unknown; ms?: number; job?: { mode: 'goals' | 'system'; status: 'working' | 'done' | 'error'; plan?: Array<{ title: string; minutes: number; priority: 1 | 2 | 3; reason?: string; goal?: string; fixedAt?: string }> } }
export type ConvMode = 'normal' | 'goals' | 'system'
export interface Conv { id: string; title: string; mode?: ConvMode; /** One line about how the chat went (System days). */ summary?: string; renamed?: boolean; createdAt: number; updatedAt: number; msgs: StoredMsg[] }

const KEY = (k: string): string => `cosmic:convs:${k}`
const SINCE = (k: string): string => `cosmic:convs-since:${k}`
export const convKey = (scope: string, id: string): string => `${scope}|${id}`
export const newConvId = (): string => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function read(k: string): Conv[] { try { const v = JSON.parse(localStorage.getItem(KEY(k)) ?? '[]') as unknown; return Array.isArray(v) ? (v as Conv[]) : [] } catch { return [] } }
function write(k: string, list: Conv[]): void {
  const attempt = (l: Conv[]): boolean => { try { localStorage.setItem(KEY(k), JSON.stringify(l)); return true } catch { return false } }
  if (attempt(list)) { mirrorChats(k, list); return }
  // Storage full: drop the heavy source details of older chats first, then the oldest chats.
  const light = list.map((c, i) => (i === 0 ? c : { ...c, msgs: c.msgs.map(({ answer: _a, ...m }) => m) }))
  if (attempt(light)) return
  let rest = light
  while (rest.length > 1) { rest = rest.slice(0, -1); if (attempt(rest)) return }
}

export const titleOf = (msgs: readonly StoredMsg[]): string => { const t = (msgs.find((m) => m.mine)?.text ?? 'New chat').replace(/\s+/g, ' ').trim(); return t.length > 48 ? `${t.slice(0, 47)}…` : t || 'New chat' }

/** Newest first. */
export const listConvs = (k: string, mode?: ConvMode): Conv[] => read(k).filter((c) => !mode || (c.mode ?? 'normal') === mode).sort((a, b) => b.updatedAt - a.updatedAt)
export const getConv = (k: string, id: string): Conv | undefined => read(k).find((c) => c.id === id)
export const latestConvId = (k: string, mode?: ConvMode): string | null => listConvs(k, mode).find((c) => c.msgs.length)?.id ?? null

/** The System chat of one day: `sys-YYYY-MM-DD` (local date). */
export const sysDayId = (d = new Date()): string => `sys-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** First line of the last answer, as the one-line summary of a day. */
export function summaryOf(msgs: readonly StoredMsg[]): string {
  const last = [...msgs].reverse().find((m) => !m.mine && m.job?.status !== 'working')?.text ?? ''
  const line = last.replace(/[*#`>]/g, '').split('\n').map((l) => l.trim()).find(Boolean) ?? ''
  return line.length > 90 ? `${line.slice(0, 89)}…` : line
}

/** Saves the messages of one conversation (created on its first message); a renamed title is kept. */
export function saveConv(k: string, id: string, msgs: readonly StoredMsg[], now = Date.now(), mode: ConvMode = 'normal'): void {
  const list = read(k)
  const at = list.findIndex((c) => c.id === id)
  const prev = at >= 0 ? list[at] : undefined
  const sys = mode === 'system'
  const conv: Conv = { id, mode, summary: sys ? summaryOf(msgs) : undefined, title: prev?.renamed ? prev.title : sys ? `System · ${id.replace(/^sys-/, '')}` : titleOf(msgs), renamed: prev?.renamed, createdAt: prev?.createdAt ?? now, updatedAt: now, msgs: [...msgs] }
  if (at >= 0) list[at] = conv; else list.push(conv)
  try { if (!localStorage.getItem(SINCE(k))) localStorage.setItem(SINCE(k), String(prev?.createdAt ?? now)) } catch { /* only a convenience */ }
  write(k, list.sort((a, b) => b.updatedAt - a.updatedAt))
}

export function renameConv(k: string, id: string, title: string): void {
  const t = title.replace(/\s+/g, ' ').trim()
  if (!t) return
  write(k, read(k).map((c) => (c.id === id ? { ...c, title: t.slice(0, 80), renamed: true } : c)))
}
export const removeConv = (k: string, id: string): void => write(k, read(k).filter((c) => c.id !== id))

/** When the conversation list started for this card: earlier single questions (the old list) are shown below it, newer ones are inside the conversations. */
export function convsSince(k: string, now = Date.now()): number {
  try { const v = Number(localStorage.getItem(SINCE(k))); if (v > 0) return v; localStorage.setItem(SINCE(k), String(now)) } catch { /* only a convenience */ }
  return now
}
