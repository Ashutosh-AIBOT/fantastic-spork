import type { ObservatoryView } from '../../lib/cosmos'

export interface PlaceMeta {
  id: ObservatoryView
  icon: string
  name: string
  accent: string
  description: string
}

export const PLACE_META: ReadonlyArray<PlaceMeta> = [
  { id: 'people', icon: '👥', name: 'Earthly Being', accent: '59, 130, 246', description: 'Every real user identity and account created on Earth, with their working spaces, profiles, and cards.' },
  { id: 'system', icon: '🛰️', name: 'WorldEScrapers', accent: '234, 179, 8', description: 'System-managed Domains-Lord & World Leaders knowledge scraper workspaces and 7,172 domain cards.' },
  { id: 'xomni', icon: '🤖', name: 'XomniSystem', accent: '139, 92, 246', description: 'Autonomous multi-agent orchestration, MCP bridges, and system-wide intelligence workflows.' },
  { id: 'business', icon: '💼', name: 'EarthlyBusiness', accent: '245, 158, 11', description: 'Venture-building, company operations, revenue streams, and client delivery systems.' },
  { id: 'voidplans', icon: '◉', name: 'Voids Plans', accent: '168, 85, 247', description: 'Dedicated world of Earthly People, 8 Ways to Earn workspaces, Profile Home, and 5 Stages to Top 1.' },
  { id: 'starbusiness', icon: '⭐', name: 'Star System Business', accent: '16, 185, 129', description: 'Multi-planet venture expansion and sovereign enterprise infrastructure.' },
  { id: 'plans63', icon: '🗓️', name: '63 Years Plans', accent: '236, 72, 153', description: 'Long-horizon 63-year life roadmap, generational protection, and milestone tracking.' }
]

export const placeMetaOf = (id: ObservatoryView): PlaceMeta =>
  PLACE_META.find((p) => p.id === id) ?? PLACE_META[0]!
