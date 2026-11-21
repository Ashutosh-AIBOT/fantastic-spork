import { cleanSection, SYSTEM_USERS, systemCardId, type SystemCardInfo, type SystemWorkspace } from '../../shared/system'
import { loadLeaders, type LeadersFile } from '../../All-Scrapping/shared-leader-readers'
import { loadSources, registry } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'
import type { SystemCardData, SystemData } from './system-tree'

/**
 * World Leaders from the researched people: one workspace for each field, one profile for each person (named as the person), and for each person one card for every section of their websites
 * (life story, business, studies, social media, news). A person is a "domain" numbered from 1000 (the number inside each source id), so a card's websites are found the same way as Domains-Lord's.
 */
export function buildLeadersData(leaders: LeadersFile = loadLeaders(), sourcesOf: (siteId: string) => Array<{ id: string; section: string }> = loadSources, sites: ReadonlyArray<{ id: string; kind: string }> = registry.sites): SystemData {
  const bySection = new Map<string, Set<string>>() // `${domain}|${section}` -> row ids
  for (const s of sites) {
    if (s.kind !== 'source' || !s.id.startsWith('wl-')) continue
    let rows: Array<{ id: string; section: string }> = []
    try { rows = sourcesOf(s.id) } catch { rows = [] }
    for (const r of rows) { const n = Number(/-(\d+)-\d+$/.exec(r.id)?.[1] ?? NaN); if (Number.isNaN(n)) continue; const k = `${n}|${r.section}`; if (!bySection.has(k)) bySection.set(k, new Set()); bySection.get(k)!.add(r.id) }
  }
  const workspaces: SystemWorkspace[] = []; const cards = new Map<string, SystemCardData>()
  leaders.fields.forEach((f, i) => {
    const ws: SystemWorkspace = { id: `ws-wl-${String(i + 1).padStart(2, '0')}`, name: f.title, group: i + 1, cards: [] }; workspaces.push(ws)
    for (const p of f.people) {
      const mine = [...bySection].filter(([k]) => Number(k.split('|')[0]) === p.domain).map(([k, ids]) => ({ section: k.slice(k.indexOf('|') + 1), ids: [...ids].sort() })).sort((a, b) => a.section.localeCompare(b.section, 'en', { numeric: true }))
      for (const m of mine) {
        const info: SystemCardInfo = { id: systemCardId(p.domain, m.section), name: `${p.name} · ${cleanSection(m.section)}`, domain: p.domain, domainName: p.name, section: cleanSection(m.section), sites: m.ids.length }
        if (cards.has(info.id)) continue
        cards.set(info.id, { ...info, siteIds: m.ids }); ws.cards.push(info)
      }
    }
  })
  return { tree: { user: SYSTEM_USERS[1], workspaces, cards: cards.size }, cards }
}
