import { cleanSection, userById, systemCardId, type SystemCardInfo, type SystemTree, type SystemWorkspace } from '../../shared/system'
import { DOMAINS } from '../../All-Scrapping/catalog.generated'
import { loadSources, registry } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'

export interface SystemCardData extends SystemCardInfo { siteIds: string[] }
export interface SystemData { tree: SystemTree; cards: Map<string, SystemCardData> }

/**
 * Domains-Lord from the sources: one workspace for each group of domains (and Trending), and for each domain one card for every section of its websites.
 * A website belongs to the card of every section it has a link in (the domain is the number inside each source id).
 */
export function buildSystemData(sourcesOf: (siteId: string) => Array<{ id: string; section: string }> = loadSources, sites: ReadonlyArray<{ id: string; kind: string }> = registry.sites): SystemData {
  const bySection = new Map<string, Set<string>>() // `${domain}|${section}` -> site ids
  for (const s of sites) {
    if (s.kind !== 'source') continue
    let rows: Array<{ id: string; section: string }> = []
    try { rows = sourcesOf(s.id) } catch { rows = [] }
    for (const r of rows) {
      const n = Number(/-(\d+)-\d+$/.exec(r.id)?.[1] ?? NaN)
      if (Number.isNaN(n)) continue
      const k = `${n}|${r.section}`
      if (!bySection.has(k)) bySection.set(k, new Set())
      bySection.get(k)!.add(r.id)
    }
  }
  const groups = [...new Set(DOMAINS.map((d) => d.group))]
  const workspaces: SystemWorkspace[] = groups.map((g, i) => ({ id: `ws-${String(i + 1).padStart(2, '0')}`, name: g, group: i + 1, cards: [] }))
  const cards = new Map<string, SystemCardData>()
  for (const d of [...DOMAINS].sort((a, b) => (a.n || 1000) - (b.n || 1000))) {
    const ws = workspaces[groups.indexOf(d.group)]
    const mine = [...bySection].filter(([k]) => Number(k.split('|')[0]) === d.n).map(([k, ids]) => ({ section: k.slice(k.indexOf('|') + 1), ids: [...ids].sort() }))
      .sort((a, b) => a.section.localeCompare(b.section, 'en', { numeric: true }))
    for (const m of mine) {
      const card: SystemCardData = { id: systemCardId(d.n, m.section), name: `${d.name} · ${cleanSection(m.section)}`, domain: d.n, domainName: d.name, section: cleanSection(m.section), sites: m.ids.length, siteIds: m.ids }
      if (cards.has(card.id)) continue
      cards.set(card.id, card); ws.cards.push({ id: card.id, name: card.name, domain: card.domain, domainName: card.domainName, section: card.section, sites: card.sites })
    }
  }
  return { tree: { user: userById('domains-lord'), workspaces, cards: cards.size }, cards }
}
