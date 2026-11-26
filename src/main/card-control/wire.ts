import { profileHomeCardId } from '../../shared/profile-home'
import { resolvePersonSlug } from '../../shared/person-cards'
import { laptopControlDeps } from '../laptop'
import { log } from '../logging'
import { getPersonBrief, getPersonDataStore } from '../people'
import { cardActivity, readCombined } from '../card-activity'
import { getAppVaultService } from '../data-vault'
import { buildCardControl } from './build'
import type { CardControlDeps } from './deps'
import type { AuditEntry, CardControl } from './registry'

/** The person store is made after the laptop starts, so it is looked up on each call. */
function people(): NonNullable<ReturnType<typeof getPersonDataStore>> {
  const store = getPersonDataStore()
  if (!store) throw new Error('The card data is not ready yet; try again in a few seconds.')
  return store
}

/** Every agent call lands in the log of the person's Profile Home card, so the card's Activity shows it. */
function auditToCardLog(e: AuditEntry): void {
  const level = e.status === 'error' ? 'warn' : 'info'
  log.project(profileHomeCardId(resolvePersonSlug(e.personId)), level, 'a2a', `agent ${e.caller} · ${e.tool} · ${e.status}`, { tier: e.tier, args: e.argKeys, ...(e.error ? { error: e.error } : {}) })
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
    ...laptopControlDeps()
  }, auditToCardLog)
}
