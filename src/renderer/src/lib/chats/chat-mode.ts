/**
 * The three modes of the Xomni chat (docs/superpowers/specs/2026-11-29-xomni-daily-brain-design.md): Chat answers at once;
 * Goals turns what the owner wants into a plan; System answers about the laptop's own routines. Goals and System run as
 * background jobs, so the chat stays free for other questions while they work.
 */
import type { ChatMode } from '../../../../shared/chat-prompts'
export type { ChatMode } from '../../../../shared/chat-prompts'
export { QUICK, goalCardFacts, modePrompt, systemFacts } from '../../../../shared/chat-prompts'
export const CHAT_MODES: ReadonlyArray<{ id: ChatMode; label: string; hint: string }> = [
  { id: 'normal', label: 'Chat', hint: 'Ask anything, get an answer now' },
  { id: 'goals', label: 'Goals', hint: 'Say what you want to reach; Xomni drafts the plan' },
  { id: 'system', label: 'System', hint: 'Ask about the laptop\'s own routines and today\'s checks' }
]

const KEY = (id: string): string => `cosmic:chat-mode:${id}`
export function readMode(id: string): ChatMode {
  try { const v = localStorage.getItem(KEY(id)); return v === 'goals' || v === 'system' ? v : 'normal' } catch { return 'normal' }
}
export function saveMode(id: string, mode: ChatMode): void { try { localStorage.setItem(KEY(id), mode) } catch { /* only a convenience */ } }

