import type { DashboardProject } from '../../shared/dashboard-contract'
import type { Overrides } from '../../shared/scraping'
import { isSystemCardId } from '../../shared/system'
import type { SystemData } from './system-tree'

const FILE = 'system.json'

export interface SystemCards {
  has: (id: unknown) => boolean
  siteIds: (id: string) => string[]
  /** The section (for example "News and magazines") a card is about. */
  section: (id: string) => string
  /** The number of the domain a card is about. */
  domain: (id: string) => number
  /** The card as the scraping screens see it: its choices, or by default every one of its websites on. */
  project: (id: string) => Promise<DashboardProject>
  save: (project: DashboardProject) => Promise<void>
}

/** The cards of the system users. Their websites are on by default; only a change a person makes is saved (one small file). */
export function createSystemCards(data: SystemData, io: { read(k: string): Promise<string | null>; write(k: string, t: string): Promise<void> }): SystemCards {
  let saved: Record<string, Overrides> | null = null
  const load = async (): Promise<Record<string, Overrides>> => {
    if (saved) return saved
    try { saved = (JSON.parse((await io.read(FILE)) ?? '{}') as { cards?: Record<string, Overrides> }).cards ?? {} } catch { saved = {} }
    return saved
  }
  const card = (id: string) => { const c = data.cards.get(id); if (!c) throw new Error('This card no longer exists.'); return c }
  return {
    has: (id) => isSystemCardId(id) && data.cards.has(id),
    siteIds: (id) => card(id).siteIds,
    section: (id) => card(id).section,
    domain: (id) => card(id).domain,
    async project(id) {
      const c = card(id)
      const saved = (await load())[id]; // choices saved before cards were controlled row by row (`s:` keys) mean nothing now: start from the default again
      const overrides = saved && Object.keys(saved).some((k) => k.startsWith('r:')) ? saved : Object.fromEntries(c.siteIds.map((s) => [`r:${s}`, 'on' as const]))
      return { id, name: c.name, clientName: c.name, powers: {}, scraping: { overrides } } as unknown as DashboardProject
    },
    async save(project) {
      card(project.id)
      const all = await load(); all[project.id] = project.scraping?.overrides ?? {}
      await io.write(FILE, JSON.stringify({ cards: all }))
    }
  }
}
