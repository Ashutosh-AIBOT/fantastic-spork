import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import { broadcastWebCompanionEvent } from '../web-companion/server'

const MAX = 8_000_000
export const safeKey = (k: string): string => k.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120) || 'chat'

/** Writes a COPY of a card's chats (`<dir>/<key>.json`) so work done in the main process (analysis, daily archive) can read them. The app's chats stay where they are and are never deleted or changed from here. */
export function mirrorChats(key: string, convs: unknown, dir = join(homedir(), '.cosmic', 'chats'), now = Date.now()): { ok: true } | { ok: false; error: string } {
  if (!Array.isArray(convs)) return { ok: false, error: 'convs must be a list.' }
  const text = JSON.stringify({ key, savedAt: now, convs })
  if (text.length > MAX) return { ok: false, error: 'Too large to mirror.' }
  mkdirSync(dir, { recursive: true, mode: 0o700 }); atomicWriteFileSync(join(dir, `${safeKey(key)}.json`), text, { mode: 0o600 })
  return { ok: true }
}
export function registerChatMirror(): void {
  handleInvoke(IpcChannels.ChatMirror, async (q: { key: string; convs: unknown }) => { try { const key = String(q?.key ?? ''); const r = mirrorChats(key, q?.convs); if (r.ok) broadcastWebCompanionEvent(key); return r.ok ? { ok: true as const, value: true } : r } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
}
