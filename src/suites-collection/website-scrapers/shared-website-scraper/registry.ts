import data from './websites.json'
import type { Registry, SiteKind, SiteRecord } from './types'

export const registry = data as Registry

export function sitesOf(kind: SiteKind): SiteRecord[] {
  return registry.sites.filter((s) => s.kind === kind && !s.killSwitch)
}

export function siteById(id: string): SiteRecord | undefined {
  return registry.sites.find((s) => s.id === id)
}
