import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { freemem, homedir, totalmem } from 'node:os'
import { dirname, join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'

export type CuaUrgency = 'low' | 'normal' | 'high' | 'critical'

export interface CuaSession {
  sessionId: string
  cardId: string
  cardName: string
  level: string
  agent: string
  source: 'sidebar' | 'mcp'
  status: 'active' | 'queued'
  task: string
  resource?: string
  urgency: CuaUrgency
  estimatedTimeSec: number
  ramMb: number
  startedAt: number
}

export interface CuaA2aMessage {
  id: string
  at: number
  fromCardId: string
  fromLabel: string
  toCardId: string
  toLabel: string
  resource?: string
  urgency: CuaUrgency
  estimatedTimeSec: number
  message: string
  outcome: 'granted' | 'queued' | 'yielded' | 'killed_ram' | 'info'
}

export interface CuaHubSettings {
  ramLimitPercent: number
  autoKillEnabled: boolean
}

export interface CuaRamSnapshot {
  totalGb: number
  usedGb: number
  freeGb: number
  usedPercent: number
}

const URGENCY_RANK: Record<CuaUrgency, number> = { low: 0, normal: 1, high: 2, critical: 3 }
const levelDepth = (level: string): number => {
  const m = /^L(\d+)$/i.exec(level)
  return m ? Number(m[1]) : 0
}
const isProtectedLevel = (level: string): boolean => level === 'L0' || level === 'L1' || level === 'L11'
const DEFAULT_SETTINGS: CuaHubSettings = { ramLimitPercent: 80, autoKillEnabled: true }
const DEFAULT_SETTINGS_PATH = (): string => join(homedir(), '.cosmic', 'cua-hub-settings.json')

export class CuaCoordinator {
  private sessions = new Map<string, CuaSession>()
  private a2aFeed: CuaA2aMessage[] = []
  private settings: CuaHubSettings
  private settingsPath: string
  private ramOverride?: () => CuaRamSnapshot

  constructor(opts?: { settingsPath?: string; ramOverride?: () => CuaRamSnapshot }) {
    this.settingsPath = opts?.settingsPath ?? DEFAULT_SETTINGS_PATH()
    this.ramOverride = opts?.ramOverride
    this.settings = this.loadSettings()
  }

  private loadSettings(): CuaHubSettings {
    try {
      if (existsSync(this.settingsPath)) {
        const parsed = JSON.parse(readFileSync(this.settingsPath, 'utf8')) as Partial<CuaHubSettings>
        return {
          ramLimitPercent: Math.min(98, Math.max(30, Number(parsed.ramLimitPercent) || 80)),
          autoKillEnabled: parsed.autoKillEnabled !== false
        }
      }
    } catch { /* fallback */ }
    return { ...DEFAULT_SETTINGS }
  }

  updateSettings(patch: Partial<CuaHubSettings>): CuaHubSettings {
    this.settings = {
      ramLimitPercent: patch.ramLimitPercent !== undefined ? Math.min(98, Math.max(30, Math.round(patch.ramLimitPercent))) : this.settings.ramLimitPercent,
      autoKillEnabled: patch.autoKillEnabled !== undefined ? Boolean(patch.autoKillEnabled) : this.settings.autoKillEnabled
    }
    try {
      mkdirSync(dirname(this.settingsPath), { recursive: true, mode: 0o700 })
      atomicWriteFileSync(this.settingsPath, JSON.stringify(this.settings, null, 2), { mode: 0o600 })
    } catch { /* ignore in readonly test env */ }
    return this.settings
  }

  getRamSnapshot(): CuaRamSnapshot {
    if (this.ramOverride) return this.ramOverride()
    const total = totalmem()
    const free = freemem()
    const used = Math.max(0, total - free)
    const gb = (b: number) => Math.round((b / (1024 ** 3)) * 10) / 10
    return { totalGb: gb(total), usedGb: gb(used), freeGb: gb(free), usedPercent: total > 0 ? Math.round((used / total) * 100) : 0 }
  }

  private pushA2a(msg: Omit<CuaA2aMessage, 'id' | 'at'>): CuaA2aMessage {
    const full: CuaA2aMessage = { id: `a2a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, at: Date.now(), ...msg }
    this.a2aFeed = [full, ...this.a2aFeed].slice(0, 40)
    return full
  }

  private enforceRamGuard(): CuaSession | null {
    const ram = this.getRamSnapshot()
    if (!this.settings.autoKillEnabled || ram.usedPercent < this.settings.ramLimitPercent) return null
    const candidates = [...this.sessions.values()]
      .filter((s) => s.status === 'active' && !isProtectedLevel(s.level))
      .sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || levelDepth(b.level) - levelDepth(a.level))
    const victim = candidates[0]
    if (!victim) return null
    this.sessions.delete(victim.cardId)
    this.pushA2a({
      fromCardId: 'ram-guard',
      fromLabel: 'RAM Guard',
      toCardId: victim.cardId,
      toLabel: `${victim.agent} (${victim.cardName})`,
      resource: victim.resource,
      urgency: victim.urgency,
      estimatedTimeSec: 0,
      message: `RAM ${ram.usedPercent}% >= limit ${this.settings.ramLimitPercent}%. Auto-killed lowest priority task "${victim.task}".`,
      outcome: 'killed_ram'
    })
    return victim
  }

  requestStart(req: {
    cardId: string
    cardName: string
    level: string
    agent: string
    source: 'sidebar' | 'mcp'
    task: string
    resource?: string
    urgency?: CuaUrgency
    estimatedTimeSec?: number
    ramMb?: number
  }): { session: CuaSession; killedForRam?: CuaSession | null; a2a?: CuaA2aMessage } {
    const urgency: CuaUrgency = req.urgency ?? 'normal'
    const estimatedTimeSec = Math.max(5, Number(req.estimatedTimeSec) || 60)
    const killedForRam = this.enforceRamGuard()
    const resource = req.resource?.trim() || undefined

    const holder = resource
      ? [...this.sessions.values()].find((s) => s.status === 'active' && s.cardId !== req.cardId && s.resource === resource)
      : undefined

    let status: 'active' | 'queued' = 'active'
    let a2a: CuaA2aMessage | undefined

    if (holder) {
      if (URGENCY_RANK[urgency] > URGENCY_RANK[holder.urgency]) {
        this.sessions.delete(holder.cardId)
        a2a = this.pushA2a({
          fromCardId: req.cardId,
          fromLabel: `${req.agent} (${req.cardName})`,
          toCardId: holder.cardId,
          toLabel: `${holder.agent} (${holder.cardName})`,
          resource,
          urgency,
          estimatedTimeSec,
          message: `Higher-urgency (${urgency}) request for ${resource} (${estimatedTimeSec}s): "${req.task}". ${holder.agent} yielded.`,
          outcome: 'yielded'
        })
      } else {
        status = 'queued'
        a2a = this.pushA2a({
          fromCardId: req.cardId,
          fromLabel: `${req.agent} (${req.cardName})`,
          toCardId: holder.cardId,
          toLabel: `${holder.agent} (${holder.cardName})`,
          resource,
          urgency,
          estimatedTimeSec,
          message: `Requested ${resource} for "${req.task}" (~${estimatedTimeSec}s, ${urgency}). ${holder.agent} (${holder.urgency}) is busy -> queued.`,
          outcome: 'queued'
        })
      }
    }

    const session: CuaSession = {
      sessionId: `cua_${Date.now().toString(36)}`,
      cardId: req.cardId,
      cardName: req.cardName,
      level: req.level,
      agent: req.agent,
      source: req.source,
      status,
      task: req.task,
      resource,
      urgency,
      estimatedTimeSec,
      ramMb: req.ramMb ?? Math.round((process.memoryUsage().rss || 240 * 1024 * 1024) / (1024 * 1024)),
      startedAt: Date.now()
    }
    this.sessions.set(req.cardId, session)
    return { session, killedForRam, a2a }
  }

  /** Auto-OFF when task finishes, and promote next queued session waiting on the freed resource. */
  finishSession(cardId: string): { removed: CuaSession | null; promoted: CuaSession | null } {
    const existing = this.sessions.get(cardId) ?? null
    if (!existing) return { removed: null, promoted: null }
    this.sessions.delete(cardId)
    let promoted: CuaSession | null = null
    if (existing.resource) {
      const next = [...this.sessions.values()]
        .filter((s) => s.status === 'queued' && s.resource === existing.resource)
        .sort((a, b) => URGENCY_RANK[b.urgency] - URGENCY_RANK[a.urgency] || a.startedAt - b.startedAt)[0]
      if (next) {
        next.status = 'active'
        promoted = next
        this.pushA2a({
          fromCardId: existing.cardId,
          fromLabel: `${existing.agent} (${existing.cardName})`,
          toCardId: next.cardId,
          toLabel: `${next.agent} (${next.cardName})`,
          resource: existing.resource,
          urgency: next.urgency,
          estimatedTimeSec: next.estimatedTimeSec,
          message: `Released ${existing.resource}; promoted queued task "${next.task}".`,
          outcome: 'granted'
        })
      }
    }
    return { removed: existing, promoted }
  }

  forceStart(cardId: string): CuaSession | null {
    const target = this.sessions.get(cardId)
    if (!target) return null
    if (target.resource) {
      for (const s of this.sessions.values()) {
        if (s.status === 'active' && s.cardId !== cardId && s.resource === target.resource) {
          this.sessions.delete(s.cardId)
        }
      }
    }
    target.status = 'active'
    return target
  }

  sendA2aMessage(msg: Omit<CuaA2aMessage, 'id' | 'at'>): CuaA2aMessage {
    return this.pushA2a(msg)
  }

  /** Transfer active Computer Use / VS Code ownership in-place without closing VS Code. */
  handoverSession(cardId: string, nextAgent: string, cardName?: string, level = 'L12'): CuaSession {
    const existing = this.sessions.get(cardId)
    if (existing) {
      const prev = existing.agent
      existing.agent = nextAgent
      existing.source = nextAgent === 'Xomni' ? 'sidebar' : 'mcp'
      existing.status = 'active'
      this.pushA2a({
        fromCardId: cardId,
        fromLabel: `${prev} (${existing.cardName})`,
        toCardId: cardId,
        toLabel: `${nextAgent} (${existing.cardName})`,
        resource: existing.resource ?? 'vscode',
        urgency: existing.urgency,
        estimatedTimeSec: existing.estimatedTimeSec,
        message: `Seamless handover ${prev} -> ${nextAgent} (VS Code preserved alive).`,
        outcome: 'granted'
      })
      return existing
    }
    const { session } = this.requestStart({
      cardId, cardName: cardName ?? cardId, level, agent: nextAgent,
      source: nextAgent === 'Xomni' ? 'sidebar' : 'mcp', task: `Handover session (${nextAgent})`, resource: 'vscode'
    })
    return session
  }

  getState() {
    return {
      ram: this.getRamSnapshot(),
      settings: this.settings,
      sessions: [...this.sessions.values()],
      a2aFeed: this.a2aFeed
    }
  }
}

export const cuaCoordinator = new CuaCoordinator()
