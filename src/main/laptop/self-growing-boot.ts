import { homedir } from 'node:os'
import { join } from 'node:path'
import { OWNER_ID, personOfCardId } from '../../shared/scraper-control'
import { cardActivity } from '../card-activity'
import { GoalSubscriptions } from '../card-runtime/goal-subscriptions'
import { HardwareGuard } from '../hardware-guard'
import { appKnowledge } from '../knowledge'
import { desk } from '../knowledge-desk'
import { log } from '../logging'
import { appMemPalace } from '../mempalace-bridge/ipc'
import { CardEveningResearch, type EveningCardTarget, type MirrorService } from '../mirror'
import { getMyGoalsStore, getPeopleStore } from '../people'
import { scraperControl } from '../scraper-control'
import { traceHub } from '../trace'
import { websiteScrapers } from '../website-scrapers'
import { askAgentEngine } from './agent-bridge'

export interface SelfGrowingBootHandle {
  goalSubscriptions: GoalSubscriptions
  cardEveningResearch: CardEveningResearch
  stop: () => void
}

const levelOfCardId = (id: string): 'L11' | 'L12' | null => {
  const m = /^(L(?:[1-9]|1[0-2])):/.exec(id)
  if (m) return m[1] === 'L11' || m[1] === 'L12' ? m[1] : null
  if (/card-profilehome$|^profile-home-/.test(id)) return 'L11'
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

const eveningCards = (): EveningCardTarget[] => {
  const store = cardActivity()
  if (!store) return []
  const out: EveningCardTarget[] = []
  const seen = new Set<string>()
  for (const c of store.cards()) {
    if (!c.cardId || c.cardId === 'app' || seen.has(c.cardId)) continue
    const level = levelOfCardId(c.cardId)
    if (!level) continue
    seen.add(c.cardId)
    const personId = personOfCardId(c.cardId)
    out.push({ cardId: c.cardId, personId, level, isOwnerCard: personId === OWNER_ID })
  }
  return out
}

/**
 * Boots Phase 4 (`GoalSubscriptions`) and Phase 5 (`CardEveningResearch`) background loops,
 * both gated by `HardwareGuard` and stopped cleanly on `before-quit`.
 */
export function startSelfGrowingBoot(
  mirrorSvc: MirrorService,
  mirrorDir = join(homedir(), '.cosmic', 'mirror')
): SelfGrowingBootHandle {
  const guard = new HardwareGuard(homedir(), undefined, undefined, (msg) => log.info(msg))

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
      scrapeRuns: [],
      appLogs: log.getRecent({ projectId: card.cardId }).slice(-200).map((e) => ({ t: Date.parse(e.ts) || Date.now(), level: e.level, detail: e.message })),
      traces: traceHub.read(undefined, `card:${card.cardId}`).map((t) => ({ t: Date.parse(t.ts) || Date.now(), name: t.event, ok: t.outcome === 'ok', ms: t.durationMs })),
      laptopLogs: card.isOwnerCard
        ? log.getRecent().filter((e) => !e.projectId).slice(-100).map((e) => ({ t: Date.parse(e.ts) || Date.now(), detail: `[${e.level}] ${e.message}` }))
        : undefined
    }),
    desk: {
      add: (personId, item, by) => desk().add(personId, item, by)
    },
    mempalace: {
      remember: async (input) => {
        const mp = appMemPalace()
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
    await goalSubscriptions.syncAll(await listPersonIds())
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
