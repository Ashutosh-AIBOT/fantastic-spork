import { existsSync, readFileSync } from 'node:fs'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { DUPLICATE_PORTALS, allowedSites, familyOf, type FamilyId, type ProfileControl } from '../../shared/scraper-control'

/** Families whose readable sites the controller switches on in the scrapers' global scope when a profile needs them. `news` (about 18,000 sites) and the 1,925 job sites stay under the Scraping page / the "other job sites" switch: far too many to start by one click. */
export const AUTO_FAMILIES: readonly FamilyId[] = ['leads', 'events', 'companies']
export interface ReadableSite { id: string; kind?: 'job' | 'source'; status?: string }
export interface ScopePlan { enable: string[]; disable: string[]; owned: string[]; pending: number; needed: number }

/** What the controller should switch, from what every profile wants. Pure. Only sites the controller itself switched on (`owned`) are ever switched off, so a site the owner switched on by hand stays on. At most `batch` sites are enabled per call, so a big family rolls out slowly and the scrapers' own per-minute cap is never fought. */
export function planScope(o: { controls: Readonly<Record<string, ProfileControl>>; readable: readonly ReadableSite[]; isOn: (id: string) => boolean; owned: readonly string[]; batch?: number }): ScopePlan {
  const kindOf = new Map(o.readable.map((s) => [s.id, s.kind])); const ids = o.readable.filter((s) => s.status === 'pending' || s.status === 'custom' || s.status === 'done').map((s) => s.id)
  const needed = new Set<string>()
  const more = Object.values(o.controls).some((c) => c.families.jobs && c.moreJobSites) // the owner chose to read the never-run job sites too
  for (const p of Object.keys(o.controls)) for (const id of allowedSites(p, o.controls, ids, (i) => kindOf.get(i))) { const f = familyOf(id, kindOf.get(id)); if ((AUTO_FAMILIES.includes(f) || (more && f === 'jobs')) && !DUPLICATE_PORTALS.includes(id)) needed.add(id) }
  const todo = [...needed].filter((id) => !o.isOn(id)); const enable = todo.slice(0, o.batch ?? 50)
  const disable = o.owned.filter((id) => !needed.has(id) && o.isOn(id))
  const owned = [...new Set([...o.owned.filter((id) => !disable.includes(id)), ...enable])]
  return { enable, disable, owned, pending: todo.length - enable.length, needed: needed.size }
}

export const readOwned = (file: string): string[] => { try { const v = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { owned?: unknown }).owned : []; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]+$/.test(x)) : [] } catch { return [] } }
export const writeOwned = (file: string, owned: readonly string[]): void => atomicWriteFileSync(file, JSON.stringify({ owned }), { mode: 0o600 })

export interface ScopeAccess { isOn: (id: string) => boolean; toggleMany: (ids: string[], on: boolean) => Promise<unknown> }
/** Runs one plan against the real scope (chunks of 500 for the scope's own limit) and remembers what it switched on. */
export async function runScopePlan(o: { controls: Readonly<Record<string, ProfileControl>>; readable: readonly ReadableSite[]; access: ScopeAccess; ownedFile: string; batch?: number }): Promise<ScopePlan> {
  const plan = planScope({ controls: o.controls, readable: o.readable, isOn: o.access.isOn, owned: readOwned(o.ownedFile), batch: o.batch })
  for (let i = 0; i < plan.enable.length; i += 500) await o.access.toggleMany(plan.enable.slice(i, i + 500), true)
  for (let i = 0; i < plan.disable.length; i += 500) await o.access.toggleMany(plan.disable.slice(i, i + 500), false)
  if (plan.enable.length || plan.disable.length) writeOwned(o.ownedFile, plan.owned)
  return plan
}

/** Reads each duplicate portal once: switches the generic copy off, one time (remembered), so the owner can still switch it back on later and it stays. Returns the ids switched off. */
export async function dedupePortals(access: ScopeAccess, file: string): Promise<string[]> {
  if (existsSync(file)) return []
  const off = DUPLICATE_PORTALS.filter((id) => access.isOn(id))
  if (off.length) await access.toggleMany([...off], false)
  atomicWriteFileSync(file, JSON.stringify({ switchedOff: off, at: Date.now() }), { mode: 0o600 })
  return off
}
