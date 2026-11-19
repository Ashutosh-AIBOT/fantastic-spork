/** One choice a person made: a group (`g:03`), a domain (`d:031`) or one website (`s:<site id>`) switched on or off. */
export type Overrides = Record<string, 'on' | 'off'>

/** What the rules need to know about the registry: which group a domain is in, how many sites it has, which domain a site is in. Built once (see main/collections). */
export interface ScopeIndex {
  /** Group number (1-12) of each domain number. */
  groupOfDomain: ReadonlyMap<number, number>
  /** Number of websites in each domain. */
  totals: ReadonlyMap<number, number>
  /** Domain number of each website id. */
  domainOfSite: ReadonlyMap<string, number>
}

export interface Count { on: number; total: number }
export interface ScopeSummary { groups: Record<number, Count>; domains: Record<number, Count> }

const pad = (n: number, w: number): string => String(n).padStart(w, '0')
export const groupKey = (g: number): string => `g:${pad(g, 2)}`
export const domainKey = (d: number): string => `d:${pad(d, 3)}`
export const siteKey = (id: string): string => `s:${id}`

/** The state a domain has from its own choice, or its group's; null when nobody chose. */
function inherited(o: Overrides, index: ScopeIndex, domain: number, own: boolean): 'on' | 'off' | null {
  const d = own ? o[domainKey(domain)] : undefined
  if (d) return d
  const g = index.groupOfDomain.get(domain)
  return (g !== undefined && o[groupKey(g)]) || null
}

/** Is one website on? The nearest choice wins: the website, then its domain, then its group. No choice anywhere = off. */
export function siteOn(o: Overrides, index: ScopeIndex, siteId: string): boolean {
  const own = o[siteKey(siteId)]
  if (own) return own === 'on'
  const domain = index.domainOfSite.get(siteId)
  return domain !== undefined && inherited(o, index, domain, true) === 'on'
}

/** What the choice above this key says (or off). Used to avoid storing a choice that changes nothing. */
function above(o: Overrides, index: ScopeIndex, key: string): boolean {
  if (key.startsWith('g:')) return false
  if (key.startsWith('d:')) return inherited(o, index, Number(key.slice(2)), false) === 'on'
  const domain = index.domainOfSite.get(key.slice(2))
  return domain !== undefined && inherited(o, index, domain, true) === 'on'
}

/**
 * Switch a group, a domain or a website on or off. It clears every choice below it first (switching a group on means everything in it is on),
 * and stores nothing when the choice above already says the same. Returns a new record.
 */
export function toggle(o: Overrides, index: ScopeIndex, key: string, on: boolean): Overrides {
  const next: Overrides = { ...o }
  const inGroup = (d: number): boolean => key.startsWith('g:') && index.groupOfDomain.get(d) === Number(key.slice(2))
  for (const k of Object.keys(next)) {
    if (k.startsWith('d:') && inGroup(Number(k.slice(2)))) delete next[k]
    else if (k.startsWith('s:')) {
      const d = index.domainOfSite.get(k.slice(2))
      if (d === undefined || (key.startsWith('d:') && d === Number(key.slice(2))) || inGroup(d)) delete next[k]
    }
  }
  delete next[key]
  if (above(next, index, key) !== on) next[key] = on ? 'on' : 'off'
  return next
}

/** Remove a choice with no knowledge of its neighbours: the key goes back to following what is above it. */
export function clearChoice(o: Overrides, key: string): Overrides {
  const next = { ...o }
  delete next[key]
  return next
}

/** On / total for every domain and group, worked out from the choices alone (no site list needed). */
export function summarize(o: Overrides, index: ScopeIndex): ScopeSummary {
  const domains: Record<number, Count> = {}
  const groups: Record<number, Count> = {}
  for (const [d, total] of index.totals) {
    const base = inherited(o, index, d, true) === 'on'
    domains[d] = { on: base ? total : 0, total }
  }
  for (const [k, v] of Object.entries(o)) {
    if (!k.startsWith('s:')) continue
    const d = index.domainOfSite.get(k.slice(2))
    if (d === undefined) continue
    const base = inherited(o, index, d, true) === 'on'
    if (v === 'on' && !base) domains[d].on += 1
    if (v === 'off' && base) domains[d].on -= 1
  }
  for (const [d, c] of Object.entries(domains)) {
    const g = index.groupOfDomain.get(Number(d))
    if (g === undefined) continue
    groups[g] ??= { on: 0, total: 0 }
    groups[g].on += c.on; groups[g].total += c.total
  }
  return { groups, domains }
}

/** none / some / all, for the three-state switch of a group or domain row. */
export type Tri = 'none' | 'some' | 'all'
export const tri = (c: Count | undefined): Tri => (!c || c.on <= 0 ? 'none' : c.on >= c.total ? 'all' : 'some')

/** Build the index from the domain list and the sites of the registry. Only sites in a listed domain are counted. */
export function buildIndex(domains: ReadonlyArray<{ n: number; group: string }>, sites: ReadonlyArray<{ id: string; domain: number | null }>): ScopeIndex {
  const groupNo = new Map<string, number>()
  const groupOfDomain = new Map<number, number>()
  for (const d of domains) {
    if (!groupNo.has(d.group)) groupNo.set(d.group, groupNo.size + 1)
    groupOfDomain.set(d.n, groupNo.get(d.group)!)
  }
  const totals = new Map<number, number>([...groupOfDomain.keys()].map((d) => [d, 0]))
  const domainOfSite = new Map<string, number>()
  for (const s of sites) {
    if (s.domain === null || !groupOfDomain.has(s.domain)) continue
    domainOfSite.set(s.id, s.domain)
    totals.set(s.domain, (totals.get(s.domain) ?? 0) + 1)
  }
  return { groupOfDomain, totals, domainOfSite }
}
