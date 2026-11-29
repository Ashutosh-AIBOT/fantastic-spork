import type { CardActivityStore } from './store'

/** Something started a run: the owner or an agent pressed Read now, or a schedule fired. `name` says what (it ends up in the digest's `triggers`). */
export function logTrigger(x: { name: string; detail?: string; outcome?: 'ok' | 'warn' | 'error' }, store: CardActivityStore | null, t = Date.now()): void {
  try { store?.append([{ t, kind: 'log', cardId: 'app', level: 'app', source: { layer: 'main', method: `trigger:${x.name}`.slice(0, 60) }, outcome: x.outcome ?? 'ok', ...(x.detail ? { detail: x.detail.slice(0, 200) } : {}) }]) } catch { /* only a log line */ }
}
