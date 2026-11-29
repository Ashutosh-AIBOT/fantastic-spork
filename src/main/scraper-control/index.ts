import { join } from 'node:path'
import { homedir } from 'node:os'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'
import { FAMILIES, OWNER_ID, allowedSites, familyOf, personOfCardId, type ControlView, type ProfileControl } from '../../shared/scraper-control'
import { AUTO_FAMILIES, dedupePortals, runScopePlan, type ReadableSite, type ScopeAccess, type ScopePlan } from './apply-scope'
import type { FeedItem } from '../../shared/report-feed'
import { jobsReport } from './report'
import { ControlStore } from './store'
import { readSites, type FamilyStats } from './sites'

export { ControlStore } from './store'
export type { ControlView } from '../../shared/scraper-control'
let store: ControlStore | null = null
let userDataDir: string | null = null
let kindOf: (id: string) => 'job' | 'source' | undefined = () => undefined
let cache: { at: number; value: ReturnType<typeof readSites> } | null = null

export const scraperControl = (file = join(homedir(), '.cosmic', 'scraper-control', 'settings.json')): ControlStore => (store ??= new ControlStore(file))
/** Tells the controller where the scrapers' database is and how to tell a job site from a news site (the registry). */
export function useScraperData(userData: string, kind: (id: string) => 'job' | 'source' | undefined, readableSites?: () => ReadableSite[]): void { userDataDir = userData; kindOf = kind; if (readableSites) readable = readableSites; cache = null }
let readable: () => ReadableSite[] = () => []
let scopeAccess: ScopeAccess | null = null
let rollout: ReturnType<typeof setInterval> | null = null
/** The global scope of the scrapers (set when they start). From then on a family switch also switches the family's sites on, a batch at a time, and a 10-minute check keeps rolling out the rest. */
export function useScraperScope(access: ScopeAccess): void {
  scopeAccess = access
  if (!rollout) { rollout = setInterval(() => void applyScope().catch(() => undefined), 10 * 60_000); rollout.unref() }
}
const ownedFile = (): string => join(homedir(), '.cosmic', 'scraper-control', 'owned-sites.json')
const everyone = (): Record<string, ProfileControl> => ({ [OWNER_ID]: scraperControl().get(OWNER_ID), ...scraperControl().everyone() })
/** Applies what every profile wants to the scrapers' scope: one batch. Returns the plan (counts) or null when the scrapers are not up yet. */
export async function applyScope(batch = 50): Promise<ScopePlan | null> { if (!scopeAccess) return null; await dedupePortals(scopeAccess, join(homedir(), '.cosmic', 'scraper-control', 'portal-twins.json')).catch(() => []); return runScopePlan({ controls: everyone(), readable: readable(), access: scopeAccess, ownedFile: ownedFile(), batch }) }
const sites = (now = Date.now()): ReturnType<typeof readSites> => {
  if (!userDataDir) return { ids: [], stats: [] }
  if (!cache || now - cache.at > 300_000) cache = { at: now, value: readSites(userDataDir, kindOf, now) }
  return cache.value
}
/** The site ids the agents of the card's person may read (the Knowledge store scope). A card of a person who switched nothing on gets none. */
export const scopeOfCard = (cardId: string): string[] => allowedSites(personOfCardId(cardId), scraperControl().everyone(), sites().ids, kindOf)
export const siteIdList = (): string[] => sites().ids
export const kindOfSite = (id: string): 'job' | 'source' | undefined => kindOf(id)
export const familyStats = (): FamilyStats[] => sites().stats

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

export function viewOf(personId: string, s: ControlStore = scraperControl()): ControlView {
  const control = s.get(personId); const stats = new Map(familyStats().map((x) => [x.id, x]))
  return { personId, control, people: Object.keys({ 'vp-person-ashutosh': 1, ...s.everyone() }).filter((p) => p !== personId), families: FAMILIES.map((f) => ({ id: f.id, title: f.title, icon: f.icon, about: f.about, on: control.families[f.id], readable: readable().filter((r) => familyOf(r.id, r.kind) === f.id && (r.status === 'pending' || r.status === 'custom')).length, inScope: scopeAccess ? readable().filter((r) => familyOf(r.id, r.kind) === f.id && scopeAccess!.isOn(r.id)).length : 0, auto: AUTO_FAMILIES.includes(f.id), sites: stats.get(f.id)?.sites ?? 0, ran: stats.get(f.id)?.ran ?? 0, itemsToday: stats.get(f.id)?.itemsToday ?? 0, newToday: stats.get(f.id)?.newToday ?? 0, failedToday: stats.get(f.id)?.failedToday ?? 0, lastAt: stats.get(f.id)?.lastAt ?? null })) }
}

export interface ReportDeps { jobItems: () => FeedItem[]; registryJobIds: () => string[] }
export function registerScraperControl(s: ControlStore = scraperControl(), r?: ReportDeps): void {
  handleInvoke(IpcChannels.ScraperJobsReport, async (personId: string) => { try { if (!userDataDir || !r) return { ok: false as const, error: 'The scrapers are not ready yet.' }; return { ok: true as const, value: jobsReport(userDataDir, (id) => familyOf(id, kindOf(id)) === 'jobs', r.registryJobIds(), r.jobItems(), s.get(String(personId || OWNER_ID)).jobs) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ScraperControlState, async (personId: string) => { try { return { ok: true as const, value: viewOf(String(personId || 'vp-person-ashutosh'), s) } } catch (e) { return fail(e) } })
  handleInvoke(IpcChannels.ScraperControlSet, async (q: { personId: string; patch: unknown }) => { try { s.set(String(q?.personId), q?.patch); cache = null; void applyScope().catch(() => undefined); return { ok: true as const, value: viewOf(String(q.personId), s) } } catch (e) { return fail(e) } })
}
