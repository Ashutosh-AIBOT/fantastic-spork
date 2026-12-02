import { randomUUID } from 'node:crypto'

export type CardProcessKind =
  | 'sync'
  | 'scheduler'
  | 'ffmpeg_render'
  | 'automation_flow'
  | 'job_apply'
  | 'a2a_task'
  | 'research'

export interface CardProcessEntry {
  processId: string
  cardId: string
  kind: CardProcessKind
  label: string
  startedAt: string
  status: 'running' | 'killed' | 'completed' | 'failed'
  killedBy?: string
  endedAt?: string
}

export interface CardProcessHandle {
  processId: string
  signal: AbortSignal
  finish: (status?: 'completed' | 'failed') => void
}

/** Tracks live running processes inside each L12 card so Profile Home / MCP can inspect or abort them. */
export class CardProcessRegistry {
  private readonly active = new Map<string, { entry: CardProcessEntry; controller: AbortController; cancel?: () => Promise<void> | void }>()
  private readonly history: CardProcessEntry[] = []

  constructor(private readonly maxHistory = 100) {}

  register(opts: { cardId: string; kind: CardProcessKind; label: string; cancel?: () => Promise<void> | void }): CardProcessHandle {
    const processId = `proc_${randomUUID().slice(0, 12)}`
    const controller = new AbortController()
    const entry: CardProcessEntry = {
      processId,
      cardId: opts.cardId,
      kind: opts.kind,
      label: opts.label.slice(0, 140),
      startedAt: new Date().toISOString(),
      status: 'running'
    }
    this.active.set(processId, { entry, controller, cancel: opts.cancel })
    const finish = (status: 'completed' | 'failed' = 'completed'): void => {
      const rec = this.active.get(processId)
      if (!rec) return
      this.active.delete(processId)
      this.pushHistory({ ...rec.entry, status, endedAt: new Date().toISOString() })
    }
    return { processId, signal: controller.signal, finish }
  }

  list(cardId?: string): CardProcessEntry[] {
    const running = [...this.active.values()].map((r) => ({ ...r.entry }))
    const recent = this.history.slice(-25)
    const all = [...running, ...recent]
    return cardId ? all.filter((e) => e.cardId === cardId) : all
  }

  async kill(processId: string, actor = 'mcp'): Promise<CardProcessEntry> {
    const rec = this.active.get(processId)
    if (!rec) throw new Error(`No active process "${processId}" inside this card.`)
    this.active.delete(processId)
    rec.controller.abort(new Error(`Killed by ${actor}`))
    if (rec.cancel) await Promise.resolve(rec.cancel()).catch(() => undefined)
    const killed: CardProcessEntry = { ...rec.entry, status: 'killed', killedBy: actor, endedAt: new Date().toISOString() }
    this.pushHistory(killed)
    return killed
  }

  async killAllForCard(cardId: string, actor = 'mcp'): Promise<CardProcessEntry[]> {
    const ids = [...this.active.values()].filter((r) => r.entry.cardId === cardId).map((r) => r.entry.processId)
    const out: CardProcessEntry[] = []
    for (const id of ids) out.push(await this.kill(id, actor))
    return out
  }

  private pushHistory(entry: CardProcessEntry): void {
    this.history.push(entry)
    if (this.history.length > this.maxHistory) this.history.splice(0, this.history.length - this.maxHistory)
  }
}
