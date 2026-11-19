import { DOMAINS, WORLD_LEADERS } from '../../All-Scrapping/catalog.generated'

/** A power that is not a suite: a knowledge domain (`domain-001` to `domain-100`) or a field of world leaders (`leaders-<field>`). */
export interface CatalogPower { id: string; name: string; icon: string; group: 'domains' | 'world-leaders'; count: number; section?: string }

/** Every domain and every field of leaders, in the order the Add Power page lists them. Comes from the generated catalog, never typed by hand. */
export const CATALOG_POWERS: readonly CatalogPower[] = [
  ...DOMAINS.map((d): CatalogPower => ({ id: d.id, name: d.name, icon: '🌐', group: 'domains', count: d.sources, section: d.group })),
  ...WORLD_LEADERS.map((f): CatalogPower => ({ id: `leaders-${f.key}`, name: f.title, icon: '🌍', group: 'world-leaders', count: f.people.length }))
]

const IDS = new Set(CATALOG_POWERS.map((p) => p.id))
export const isCatalogPower = (id: string): boolean => IDS.has(id)
