import { maskSecrets } from '../../shared/secrets'
import { personOfCardId } from '../../shared/scraper-control'
import { runFeed, workJournal } from '../report-centre'
import { workspace } from '../workspace'
import { desk, deskLearner } from '../knowledge-desk'
import { mirror } from '../mirror'
import { applyScope, scraperControl, viewOf } from '../scraper-control'
import { githubSync, syncViewOf } from '../github-sync'
import { profileHomeCardId } from '../../shared/profile-home'
import { resolvePersonSlug } from '../../shared/person-cards'
import { laptopControlDeps } from '../laptop'
import { log } from '../logging'
import { getMyGoalsStore, getPeopleStore, getPersonBrief, getPersonDataStore } from '../people'
import { cardActivity, readCombined } from '../card-activity'
import { getAppVaultService } from '../data-vault'
import { buildCardControl } from './build'
import type { ToolContext } from './types'
import { appSchedules, appSystemJobs } from '../schedules'
import { appKeys } from '../keys'
import { app } from 'electron'
import { appToolbox } from '../toolbox'
import { appResearch } from '../research'
import { appAiPool } from '../ai-pool'
import { appKnowledge, tools as kTools, type Scope as KScope, type ToolName as KTool } from '../knowledge'
import { appMemPalace, initMemPalaceBridge } from '../mempalace-bridge/ipc'

/** Plan v4 §J: the knowledge store for MCP agents (looked up per call: it starts with the scrapers). */
function knowledgeDeps(): NonNullable<CardControlDeps['knowledge']> {
  const k = (): NonNullable<ReturnType<typeof appKnowledge>> => { const x = appKnowledge(); if (!x) throw new Error('The knowledge store is not ready yet.'); return x }
  const keyOf = (n: { scope: string; id: string }): string => (n.scope === 'void' ? 'void' : `${n.scope}:${n.id}`)
  return {
    search: async (node, text, o) => k().hybrid(node, text, o),
    summary: async (node, kind, period) => {
      const x = k(); const scope = await x.scopeOf(node)
      if (kind === 'numbers') return x.summaries.numbers(keyOf(node), scope, period)
      if (kind === 'story') return x.summaries.story(keyOf(node), node.name ?? keyOf(node), scope, period, x.chat())
      return x.summaries.forYou(keyOf(node), node.name ?? keyOf(node), scope, await x.goals(personOfCardId(node.id)), period, x.chat())
    },
    tool: async (node, name, args) => { const t = kTools[name as KTool] as ((db: unknown, s: KScope, a: unknown) => unknown) | undefined; if (!t) throw new Error('Unknown knowledge tool.'); return t(k().store.db, await k().scopeOf(node), args) },
    feedback: (id, by, signal) => k().store.feedback(id, by, signal),
    ask: (node, q, opts) => k().ask(node, q, opts)
  }
}
import type { CardControlDeps } from './deps'
import { CardProcessRegistry } from './process-registry'
import { traceHub } from '../trace'
import type { SyncService } from '../github-sync'
const needSync = (): SyncService => { const s = githubSync(); if (!s) throw new Error('The GitHub sync is not ready yet.'); return s }
import type { AuditEntry, CardControl } from './registry'

/** The person store is made after the laptop starts, so it is looked up on each call. */
function people(): NonNullable<ReturnType<typeof getPersonDataStore>> {
  const store = getPersonDataStore()
  if (!store) throw new Error('The card data is not ready yet; try again in a few seconds.')
  return store
}

const schedules = (): NonNullable<ReturnType<typeof appSchedules>> => { const s = appSchedules(); if (!s) throw new Error('Schedules are not ready yet; try again in a few seconds.'); return s }
const keys = (): NonNullable<ReturnType<typeof appKeys>> => { const k = appKeys(); if (!k) throw new Error('Keys are not ready yet; try again in a few seconds.'); return k }
const systemJobs = (): ReturnType<typeof appSystemJobs> => appSystemJobs()

/** Every agent call lands in the log of the person's Profile Home card, so the card's Activity shows it. */
function auditToCardLog(e: AuditEntry): void {
  const level = e.status === 'error' ? 'warn' : 'info'
  log.project(e.cardId ?? profileHomeCardId(resolvePersonSlug(e.personId)), level, 'a2a', `agent ${e.caller} · ${e.tool} · ${e.status}${e.error ? ` · ${maskSecrets(e.error).replace(/\s+/g, ' ').slice(0, 140)}` : ''}`, { tier: e.tier, args: e.argKeys, ...(e.error ? { error: e.error } : {}) })
}

const appProcesses = new CardProcessRegistry()

/** The real card control of the app: card data, project cards, logs and every laptop module. */
export function createAppCardControl(projects: CardControlDeps['projects'], extra?: Pick<CardControlDeps, 'cardAgents' | 'contentStudio' | 'processes'>): CardControl {
  return buildCardControl({
    people: {
      get: (id) => people().get(id),
      setValue: (id, k, v) => people().setValue(id, k, v),
      addEntry: (id, e) => people().addEntry(id, e),
      updateEntry: (id, eid, p) => people().updateEntry(id, eid, p),
      removeEntry: (id, eid) => people().removeEntry(id, eid)
    },
    brief: (id) => getPersonBrief(id),
    projects,
    logs: { recent: (f) => log.getRecent(f) },
    activity: {
      read: (q) => cardActivity()?.read(q) ?? [],
      cards: () => cardActivity()?.cards() ?? [],
      readCombined: (q) => (cardActivity() ? readCombined(cardActivity()!.dir, q) : []),
      savePath: (cardId, path) => cardActivity()?.savePath(cardId, path),
      dir: cardActivity()?.dir
    },
    listPeople: async () => (await getPeopleStore()?.listAll()) ?? [],
    vault: {
      status: () => { const v = getAppVaultService(); if (!v) throw new Error('Data vault not initialized.'); return v.status() },
      listSnapshots: () => { const v = getAppVaultService(); if (!v) throw new Error('Data vault not initialized.'); return v.listSnapshots() },
      backup: (label) => { const v = getAppVaultService(); if (!v) throw new Error('Data vault not initialized.'); return v.backup(label) },
      verify: (id) => { const v = getAppVaultService(); if (!v) throw new Error('Data vault not initialized.'); return v.verify(id) }
    },
    keys: {
      listFor: (path) => keys().listFor(path),
      approveAgent: (id, agent) => keys().approveAgent(id, agent),
      useFor: (id, path, agent, cardId, purpose) => {
        const r = keys().useFor(id, path, agent)
        log.project(cardId, 'info', 'a2a', `key use ${r.key.label} by ${agent}`, { purpose: purpose.slice(0, 200) })
        return r
      }
    },
    report: { record: (e, src) => workJournal().record(e, src), day: (d) => workJournal().readDay(d), days: () => workJournal().listDays(), recent: (n) => workJournal().recent(n), feed: (q) => runFeed(q) },
    workspace: { list: () => workspace().list(), get: (i) => workspace().get(i), save: (r, by) => workspace().save(r, by), remove: (i) => workspace().remove(i) },
    desk: { list: (p, o) => desk().list(p, o), history: (p) => desk().history(p), add: (p, r, by) => desk().add(p, r, by), learnNow: async (p) => { const l = deskLearner(); if (!l) throw new Error('Learning is not ready yet.'); return l.learnNow(p) } },
    mirror: { state: (p, day) => { const m = mirror(); if (!m) throw new Error('The Mirror is not ready yet.'); const days = m.days(p); const d = day && days.includes(day) ? day : days[0] ?? null; return { day: d, days, analysis: d ? m.analysis(p, d) : null, improvements: m.improvements(p) } }, run: (p, day, agent) => { const m = mirror(); if (!m) throw new Error('The Mirror is not ready yet.'); return m.run(p, day, { agent }) }, mark: (p, id, st, note, by) => { const m = mirror(); if (!m) throw new Error('The Mirror is not ready yet.'); return m.mark(p, id, st, note, by) } },
    scraperControl: { view: (p) => viewOf(p), get: (p) => scraperControl().get(p), set: (p, patch) => { const n = scraperControl().set(p, patch); void applyScope().catch(() => undefined); return n } },
    sync: { state: () => syncViewOf(needSync()), run: () => needSync().run(), setSettings: (p) => needSync().setSettings(p) },
    knowledge: knowledgeDeps(),
    get research(): CardControlDeps['research'] { const r = appResearch(); return r ? { start: (q, m, b, c) => r.start(q, m, b, c), get: (id) => r.jobs.get(id), cancel: (id) => r.cancel(id), aiMode: () => appAiPool()?.mode() ?? 'cloud' } : undefined },
    get toolbox() { return appToolbox(app.getPath('userData')) },
    cards: {
      pathOf: (id) => cardActivity()?.pathOf(id) ?? null,
      schedules: (q) => schedules().list(q),
      addSchedule: (q) => schedules().add(q),
      systemJobs: () => systemJobs(),
      setScheduleEnabled: (c, i, e) => schedules().setEnabled(c, i, e)
    },
    processes: extra?.processes ?? appProcesses,
    traces: { recent: (cardId, limit = 40) => traceHub.read(undefined, 'global').filter((e) => !cardId || e.cardId === cardId).slice(-limit) },
    myGoals: {
      get: (id) => { const s = getMyGoalsStore(); if (!s) throw new Error('MyGoals store is not ready.'); return s.get(id) },
      savePlan: (id, plan, author, note) => { const s = getMyGoalsStore(); if (!s) throw new Error('MyGoals store is not ready.'); return s.savePlan(id, plan, author, note) },
      upsertDayResult: (id, date, patch, actor) => { const s = getMyGoalsStore(); if (!s) throw new Error('MyGoals store is not ready.'); return s.upsertDayResult(id, date, patch, actor) }
    },
    get memory() { return appMemPalace() ?? initMemPalaceBridge(app.getPath('userData')) },
    ...(extra ?? {}),
    ...laptopControlDeps()
  }, auditToCardLog)
}

/**
 * P15: a card for a `--card` session. Its level and path come from what the app recorded when the card was on screen
 * (the activity log's path.json); The Void is always known. Never guessed: an unseen card is refused.
 */
export function resolveAppCard(cardId: string, cardType?: string): NonNullable<ToolContext['card']> | null {
  if (cardId === 'L1:the-void') return { id: cardId, level: 'L1', path: [{ level: 'L1', id: cardId, name: 'The Void' }] }
  const path = cardActivity()?.pathOf(cardId)
  const me = path?.at(-1)
  if (!path || !me || me.id !== cardId) return null
  return { id: cardId, level: me.level, path: path.map((p) => ({ level: p.level, id: p.id, name: p.name })), ...(cardType ? { cardType } : {}) }
}

const KNOWN_SYSTEM_CARDS: Record<string, { level: NonNullable<ToolContext['card']>['level']; name: string }> = {
  'void-01': { level: 'L2', name: 'Void 01' },
  'milky-way': { level: 'L3', name: 'Milky Way' },
  'orion-spur': { level: 'L4', name: 'Orion Spur' },
  'solar-system': { level: 'L5', name: 'Solar System' },
  earth: { level: 'L6', name: 'Earth' },
  'world-jobs': { level: 'L7', name: 'WorldEScrapers · Jobs' },
  'world-news': { level: 'L7', name: 'WorldEScrapers · News/Domains' },
  'earthly-identity': { level: 'L8', name: 'Earthly Identity' },
  workspace: { level: 'L9', name: 'Workspace' },
  'profile-home': { level: 'L11', name: 'Profile Home' }
}

/** Enriches `resolveAppCard` with `cardType` from the project store (and resolves unseen L2–L12 cards directly). */
export async function resolveAppCardWithProjects(
  cardId: string,
  listProjects: () => Promise<Array<{ id: string; name?: string; level?: string; cardType?: string }>>
): Promise<NonNullable<ToolContext['card']> | null> {
  const base = resolveAppCard(cardId)
  if (base && base.level !== 'L12') return base
  try {
    const found = (await listProjects()).find((p) => p.id === cardId)
    if (!base) {
      if (found) {
        const lvl = (found.level ?? 'L12') as NonNullable<ToolContext['card']>['level']
        return { id: cardId, level: lvl, path: [{ level: lvl, id: cardId, name: found.name }], ...(found.cardType ? { cardType: found.cardType } : {}) }
      }
      const known = KNOWN_SYSTEM_CARDS[cardId]
      if (known) return { id: cardId, level: known.level, path: [{ level: known.level, id: cardId, name: known.name }] }
      const prefix = /^(L(?:[2-9]|1[0-2])):/i.exec(cardId)
      if (prefix) {
        const lvl = prefix[1].toUpperCase() as NonNullable<ToolContext['card']>['level']
        return { id: cardId, level: lvl, path: [{ level: lvl, id: cardId, name: cardId }] }
      }
      if (cardId.startsWith('profile:')) {
        return { id: cardId, level: 'L10', path: [{ level: 'L10', id: cardId, name: 'Profile Account' }] }
      }
      return null
    }
    return found?.cardType ? { ...base, cardType: found.cardType } : base
  } catch {
    return base
  }
}
