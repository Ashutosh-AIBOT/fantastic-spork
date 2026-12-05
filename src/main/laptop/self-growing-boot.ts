import { homedir } from 'node:os'
import { join } from 'node:path'
import { OWNER_ID, personOfCardId } from '../../shared/scraper-control'
import { cardActivity } from '../card-activity'
import type { CardControl } from '../card-control'
import { GoalSubscriptions } from '../card-runtime/goal-subscriptions'
import { HardwareGuard } from '../hardware-guard'
import { appKnowledge } from '../knowledge'
import { desk } from '../knowledge-desk'
import { log } from '../logging'
import { appMemPalace, initMemPalaceBridge } from '../mempalace-bridge/ipc'
import { CardEveningResearch, type EveningCardTarget, type MirrorService } from '../mirror'
import { getMyGoalsStore, getPeopleStore } from '../people'
import { scraperControl } from '../scraper-control'
import { traceHub } from '../trace'
import { websiteScrapers } from '../website-scrapers'
import { askAgentEngine } from './agent-bridge'

export interface SelfGrowingBootOptions {
  mirrorDir?: string
  userData?: string
  cardControl?: Pick<CardControl, 'propose'>
  guard?: Pick<HardwareGuard, 'backgroundOk'>
}

export interface SelfGrowingBootHandle {
  goalSubscriptions: GoalSubscriptions
  cardEveningResearch: CardEveningResearch
  stop: () => void
}

const levelOfCardId = (id: string): EveningCardTarget['level'] | null => {
  const m = /^(L(?:[2-9]|1[0-2])):/.exec(id)
  if (m) return m[1] as EveningCardTarget['level']
  if (/card-profilehome$|^profile-home/.test(id)) return 'L11'
  if (id === 'void-01') return 'L2'
  if (id === 'milky-way') return 'L3'
  if (id === 'orion-spur') return 'L4'
  if (id === 'solar-system') return 'L5'
  if (id === 'earth') return 'L6'
  if (id === 'world-jobs' || id === 'world-news') return 'L7'
  if (id === 'earthly-identity') return 'L8'
  if (id === 'workspace') return 'L9'
  if (id.startsWith('profile:')) return 'L10'
  return 'L12'
}

const listPersonIds = async (): Promise<string[]> => {
  const ids = new Set<string>([OWNER_ID, ...Object.keys(scraperControl().everyone())])
  try {
    const people = await getPeopleStore()?.listAll()
    if (people) for (const p of people) if (p.id) ids.add(p.id)
  } catch { /* fallback to owner + scraperControl people */ }
  return [...ids]
}

export const eveningCards = (): EveningCardTarget[] => {
  const store = cardActivity()
  if (!store) return []
  const out: EveningCardTarget[] = []
  const seen = new Set<string>()
  for (const c of store.cards()) {
    if (!c.cardId || c.cardId === 'app' || c.cardId === '-' || seen.has(c.cardId)) continue
    const lastDay = c.days[c.days.length - 1]
    const recordedLevel = lastDay ? store.read({ cardId: c.cardId, day: lastDay, limit: 1 })[0]?.level : undefined
    const level = (recordedLevel && recordedLevel !== 'L1' ? recordedLevel : levelOfCardId(c.cardId)) as EveningCardTarget['level'] | null
    if (!level) continue
    seen.add(c.cardId)
    const personId = personOfCardId(c.cardId)
    out.push({ cardId: c.cardId, personId, level, isOwnerCard: personId === OWNER_ID })
  }
  return out
}

const readDayScrapeRuns = (day: string): Array<{ at: number; outcome: string; items?: number; reason?: string }> => {
  const db = appKnowledge()?.store.db
  if (!db) return []
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)
  if (!m) return []
  const from = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime()
  const to = from + 86_400_000
  try {
    const rows = db.prepare('SELECT at, outcome, items, reason FROM runs WHERE at >= ? AND at < ? ORDER BY at DESC LIMIT 200').all(from, to) as Array<{ at: number; outcome: string; items: number; reason: string | null }>
    return rows.map((r) => ({ at: r.at, outcome: r.outcome, items: r.items, ...(r.reason ? { reason: r.reason } : {}) }))
  } catch {
    return []
  }
}

const resolveMemPalace = async (userData?: string) => {
  const existing = appMemPalace()
  if (existing) return existing
  if (userData) return initMemPalaceBridge(userData)
  try {
    const { app } = await import('electron')
    const dir = app?.getPath?.('userData')
    if (dir) return initMemPalaceBridge(dir)
  } catch { /* not in Electron main process */ }
  return null
}

/**
 * Boots Phase 4 (`GoalSubscriptions`) and Phase 5 (`CardEveningResearch`) background loops,
 * both gated by `HardwareGuard` and stopped cleanly on `before-quit`.
 */
export function startSelfGrowingBoot(
  mirrorSvc: MirrorService,
  optionsOrDir: string | SelfGrowingBootOptions = {}
): SelfGrowingBootHandle {
  const opts: SelfGrowingBootOptions = typeof optionsOrDir === 'string' ? { mirrorDir: optionsOrDir } : optionsOrDir
  const mirrorDir = opts.mirrorDir ?? join(homedir(), '.cosmic', 'mirror')
  const guard = opts.guard ?? new HardwareGuard(homedir(), undefined, undefined, (msg) => log.info(msg))

  const goalSubscriptions = new GoalSubscriptions({
    goalsStore: {
      get: async (personId) => {
        const s = getMyGoalsStore()
        if (!s) throw new Error('MyGoals store not ready')
        return s.get(personId)
      }
    },
    knowledgeStore: {
      ingest: (sourceId, items) => appKnowledge()?.store.ingest(sourceId, items) ?? { added: 0, changed: 0, same: 0, dropped: 0, stories: 0 }
    },
    deskStore: {
      add: (personId, item, by) => desk().add(personId, item, by)
    },
    registerChildJob: (spec) => {
      websiteScrapers()?.registerGoalJob(spec)
    }
  })

  const cardEveningResearch = new CardEveningResearch({
    dir: mirrorDir,
    mirror: mirrorSvc,
    cards: eveningCards,
    readLogs: (card, day) => ({
      cardActivity: cardActivity()?.read({ cardId: card.cardId, day, limit: 5000 }) ?? [],
      scrapeRuns: card.isOwnerCard ? readDayScrapeRuns(day) : [],
      appLogs: log.getRecent({ projectId: card.cardId }).slice(-200).map((e) => ({ t: Date.parse(e.ts) || Date.now(), level: e.level, detail: e.message })),
      traces: traceHub.read(undefined, `card:${card.cardId}`).map((t) => ({ t: Date.parse(t.ts) || Date.now(), name: t.event, ok: t.outcome === 'ok', ms: t.durationMs })),
      laptopLogs: card.isOwnerCard
        ? log.getRecent().filter((e) => !e.projectId).slice(-100).map((e) => ({ t: Date.parse(e.ts) || Date.now(), detail: `[${e.level}] ${e.message}` }))
        : undefined
    }),
    approvals: opts.cardControl?.propose ? { propose: opts.cardControl.propose } : null,
    desk: {
      add: (personId, item, by) => desk().add(personId, item, by)
    },
    mempalace: {
      remember: async (input) => {
        const mp = await resolveMemPalace(opts.userData)
        if (!mp) throw new Error('MemPalace not ready')
        return mp.remember(input)
      }
    },
    ask: (prompt) => {
      const s = mirrorSvc.settings()
      if (!s.agent) return Promise.resolve('')
      return askAgentEngine(s.engine, prompt)
    }
  })

  const runGoalSync = async (): Promise<void> => {
    if (!getMyGoalsStore() || !guard.backgroundOk()) return
    for (const id of await listPersonIds()) {
      try { await goalSubscriptions.syncPerson(id) } catch (e) { log.warn('goal subscription sync failed for person', { personId: id, error: String(e) }) }
    }
  }

  const runEveningTick = async (): Promise<void> => {
    if (!guard.backgroundOk()) return
    await cardEveningResearch.tick()
  }

  const goalDelay = setTimeout(() => { void runGoalSync().catch((e) => log.warn('goal subscriptions sync failed', { error: String(e) })) }, 15_000)
  goalDelay.unref?.()
  const goalTimer = setInterval(() => { void runGoalSync().catch((e) => log.warn('goal subscriptions sync failed', { error: String(e) })) }, 5 * 60_000)
  goalTimer.unref?.()

  const eveningFirst = setTimeout(() => { void runEveningTick().catch((e) => log.warn('card evening research failed', { error: String(e) })) }, 90_000)
  eveningFirst.unref?.()
  const eveningTimer = setInterval(() => { void runEveningTick().catch((e) => log.warn('card evening research failed', { error: String(e) })) }, 10 * 60_000)
  eveningTimer.unref?.()

  const stop = (): void => {
    clearTimeout(goalDelay)
    clearInterval(goalTimer)
    clearTimeout(eveningFirst)
    clearInterval(eveningTimer)
    goalSubscriptions.stop()
  }

  return { goalSubscriptions, cardEveningResearch, stop }
}
