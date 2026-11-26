import { profileHomeCardId } from '../../shared/profile-home'
import { resolvePersonSlug } from '../../shared/person-cards'
import { laptopControlDeps } from '../laptop'
import { log } from '../logging'
import { getPersonBrief, getPersonDataStore } from '../people'
import { cardActivity, readCombined } from '../card-activity'
import { getAppVaultService } from '../data-vault'
import { buildCardControl } from './build'
import type { ToolContext } from './types'
import { appSchedules, appSystemJobs } from '../schedules'
import { appKeys } from '../keys'
import type { CardControlDeps } from './deps'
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
  log.project(e.cardId ?? profileHomeCardId(resolvePersonSlug(e.personId)), level, 'a2a', `agent ${e.caller} · ${e.tool} · ${e.status}`, { tier: e.tier, args: e.argKeys, ...(e.error ? { error: e.error } : {}) })
}

/** The real card control of the app: card data, project cards, logs and every laptop module. */
export function createAppCardControl(projects: CardControlDeps['projects']): CardControl {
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
      dir: cardActivity()?.dir
    },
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
    cards: {
      pathOf: (id) => cardActivity()?.pathOf(id) ?? null,
      schedules: (q) => schedules().list(q),
      addSchedule: (q) => schedules().add(q),
      systemJobs: () => systemJobs()
    },
    ...laptopControlDeps()
  }, auditToCardLog)
}

/**
 * P15: a card for a `--card` session. Its level and path come from what the app recorded when the card was on screen
 * (the activity log's path.json); The Void is always known. Never guessed: an unseen card is refused.
 */
export function resolveAppCard(cardId: string): NonNullable<ToolContext['card']> | null {
  if (cardId === 'L1:the-void') return { id: cardId, level: 'L1', path: [{ level: 'L1', id: cardId, name: 'The Void' }] }
  const path = cardActivity()?.pathOf(cardId)
  const me = path?.at(-1)
  if (!path || !me || me.id !== cardId) return null
  return { id: cardId, level: me.level, path: path.map((p) => ({ level: p.level, id: p.id, name: p.name })) }
}
