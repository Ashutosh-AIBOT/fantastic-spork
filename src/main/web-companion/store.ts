import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import type { AllowedWebCard } from '../../shared/web-companion'
import { safeKey } from '../chat-mirror'
import { atomicWriteFileSync } from '../storage/atomic-write'

export interface StoredWebConv {
  id: string
  title: string
  mode?: 'normal' | 'goals' | 'system'
  summary?: string
  renamed?: boolean
  createdAt: number
  updatedAt: number
  msgs: Array<{ id: number; mine: boolean; text: string; ai?: boolean | string; ms?: number }>
}

interface PersistedConfig {
  port: number
  allowedCards: AllowedWebCard[]
}

const DEFAULT_PORT = 47322

export class WebCompanionStore {
  private readonly cfgFile: string
  private readonly chatsDir: string

  constructor(
    cfgFile = join(homedir(), '.cosmic', 'web-companion.json'),
    chatsDir = join(homedir(), '.cosmic', 'chats')
  ) {
    this.cfgFile = cfgFile
    this.chatsDir = chatsDir
  }

  private readCfg(): PersistedConfig {
    try {
      if (!existsSync(this.cfgFile)) return { port: DEFAULT_PORT, allowedCards: [] }
      const raw = JSON.parse(readFileSync(this.cfgFile, 'utf8')) as Partial<PersistedConfig>
      const port = typeof raw.port === 'number' && raw.port >= 1024 && raw.port <= 65535 ? raw.port : DEFAULT_PORT
      const allowedCards = Array.isArray(raw.allowedCards) ? raw.allowedCards : []
      return { port, allowedCards }
    } catch {
      return { port: DEFAULT_PORT, allowedCards: [] }
    }
  }

  private writeCfg(cfg: PersistedConfig): void {
    mkdirSync(dirname(this.cfgFile), { recursive: true, mode: 0o700 })
    atomicWriteFileSync(this.cfgFile, JSON.stringify(cfg, null, 2), { mode: 0o600 })
  }

  getPort(): number {
    return this.readCfg().port
  }

  setPort(port: number): number {
    const valid = Math.trunc(port)
    if (!Number.isFinite(valid) || valid < 1024 || valid > 65535) {
      throw new Error('Port must be between 1024 and 65535.')
    }
    const cfg = this.readCfg()
    cfg.port = valid
    this.writeCfg(cfg)
    return valid
  }

  listAllowedCards(): AllowedWebCard[] {
    return this.readCfg().allowedCards
  }

  isAllowed(key: string): boolean {
    return this.readCfg().allowedCards.some((c) => c.key === key)
  }

  toggleCard(card: Omit<AllowedWebCard, 'addedAt'> & { updateOnly?: boolean }): { allowed: boolean; cards: AllowedWebCard[] } {
    const cfg = this.readCfg()
    const idx = cfg.allowedCards.findIndex((c) => c.key === card.key)
    let allowed = false
    if (card.updateOnly) {
      if (idx >= 0) {
        cfg.allowedCards[idx] = { ...cfg.allowedCards[idx], label: card.label, cardId: card.cardId ?? cfg.allowedCards[idx].cardId }
        this.writeCfg(cfg)
        return { allowed: true, cards: cfg.allowedCards }
      }
      return { allowed: false, cards: cfg.allowedCards }
    }
    if (idx >= 0) {
      cfg.allowedCards.splice(idx, 1)
      allowed = false
    } else {
      cfg.allowedCards.push({ key: card.key, scope: card.scope, id: card.id, label: card.label, cardId: card.cardId, addedAt: Date.now() })
      allowed = true
    }
    this.writeCfg(cfg)
    return { allowed, cards: cfg.allowedCards }
  }

  readCardConvs(key: string): StoredWebConv[] {
    const file = join(this.chatsDir, `${safeKey(key)}.json`)
    try {
      if (!existsSync(file)) return []
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as { convs?: StoredWebConv[] }
      return Array.isArray(parsed.convs) ? parsed.convs : []
    } catch {
      return []
    }
  }

  saveCardConvs(key: string, convs: StoredWebConv[]): void {
    mkdirSync(this.chatsDir, { recursive: true, mode: 0o700 })
    const file = join(this.chatsDir, `${safeKey(key)}.json`)
    atomicWriteFileSync(file, JSON.stringify({ key, savedAt: Date.now(), convs }), { mode: 0o600 })
  }
}
