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
  /** Every domain a website has links in (its home domain first). Absent: a website is in its home domain only. */
  domainsOfSite?: ReadonlyMap<string, readonly number[]>
  /** The websites of each domain, all of them (a website with links in several domains is in each). Absent: only the websites homed there. */
  sitesOfDomain?: ReadonlyMap<number, readonly string[]>
  /** Row level: one row is one name with one link in the sources (a channel, a page, a site). A website (host) has one or many rows. Absent: only websites are known. */
  hostOfRow?: ReadonlyMap<string, string>
  domainOfRow?: ReadonlyMap<string, number>
  rowsOfDomain?: ReadonlyMap<number, readonly string[]>
  rowsOfHost?: ReadonlyMap<string, readonly string[]>
}

export interface Count { on: number; total: number }
export interface ScopeSummary { groups: Record<number, Count>; domains: Record<number, Count> }

const pad = (n: number, w: number): string => String(n).padStart(w, '0')
export const groupKey = (g: number): string => `g:${pad(g, 2)}`
export const domainKey = (d: number): string => `d:${pad(d, 3)}`
export const siteKey = (id: string): string => `s:${id}`
export const rowKey = (id: string): string => `r:${id}`

/** The domains a website is in. */
const domainsOf = (index: ScopeIndex, id: string): readonly number[] => index.domainsOfSite?.get(id) ?? (index.domainOfSite.has(id) ? [index.domainOfSite.get(id)!] : [])

/** The state a domain has from its own choice, or its group's; null when nobody chose. */
function inherited(o: Overrides, index: ScopeIndex, domain: number, own: boolean): 'on' | 'off' | null {
  const d = own ? o[domainKey(domain)] : undefined
  if (d) return d
  const g = index.groupOfDomain.get(domain)
  return (g !== undefined && o[groupKey(g)]) || null
}

/** Is one row on? The nearest choice wins: the row, then its website, then its domain, then its group. No choice anywhere = off. */
export function rowOn(o: Overrides, index: ScopeIndex, rowId: string): boolean {
  const own = o[rowKey(rowId)] ?? o[siteKey(index.hostOfRow?.get(rowId) ?? '')]
  if (own) return own === 'on'
  const d = index.domainOfRow?.get(rowId)
  return d !== undefined && inherited(o, index, d, true) === 'on'
}

/** Is one website on? The nearest choice wins: the website, then its domain, then its group. No choice anywhere = off. With rows known a website is on while any of its rows is. */
export function siteOn(o: Overrides, index: ScopeIndex, siteId: string): boolean {
  const rows = index.rowsOfHost?.get(siteId)
  if (rows) return rows.some((r) => rowOn(o, index, r))
  const own = o[siteKey(siteId)]
  if (own) return own === 'on'
  return domainsOf(index, siteId).some((d) => inherited(o, index, d, true) === 'on')
}

/** What the choice above this key says (or off). Used to avoid storing a choice that changes nothing. */
function above(o: Overrides, index: ScopeIndex, key: string): boolean {
  if (key.startsWith('g:')) return false
  if (key.startsWith('d:')) return inherited(o, index, Number(key.slice(2)), false) === 'on'
  if (key.startsWith('r:')) { const own = o[siteKey(index.hostOfRow?.get(key.slice(2)) ?? '')]; if (own) return own === 'on'; const d = index.domainOfRow?.get(key.slice(2)); return d !== undefined && inherited(o, index, d, true) === 'on' }
  return domainsOf(index, key.slice(2)).some((d) => inherited(o, index, d, true) === 'on')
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
    else if (k.startsWith('r:')) {
      const d = index.domainOfRow?.get(k.slice(2))
      if (d === undefined || (key.startsWith('d:') && d === Number(key.slice(2))) || inGroup(d) || (key.startsWith('s:') && index.hostOfRow?.get(k.slice(2)) === key.slice(2))) delete next[k]
    } else if (k.startsWith('s:')) {
      const ds = domainsOf(index, k.slice(2))
      if (ds.length === 0 || (key.startsWith('d:') && ds.includes(Number(key.slice(2)))) || ds.some(inGroup)) delete next[k]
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
  if (index.rowsOfDomain) {
    // Row level: every row counts in its own domain.
    for (const d of index.groupOfDomain.keys()) { const ids = index.rowsOfDomain.get(d) ?? []; domains[d] = { on: ids.filter((id) => rowOn(o, index, id)).length, total: ids.length } }
    for (const [d, c] of Object.entries(domains)) { const g = index.groupOfDomain.get(Number(d)); if (g === undefined) continue; groups[g] ??= { on: 0, total: 0 }; groups[g].on += c.on; groups[g].total += c.total }
    return { groups, domains }
  }
  if (index.sitesOfDomain) {
    // Every website counts in each domain it has links in: counted one by one.
    for (const d of index.groupOfDomain.keys()) { const ids = index.sitesOfDomain.get(d) ?? []; domains[d] = { on: ids.filter((id) => siteOn(o, index, id)).length, total: ids.length } }
    for (const [d, c] of Object.entries(domains)) { const g = index.groupOfDomain.get(Number(d)); if (g === undefined) continue; groups[g] ??= { on: 0, total: 0 }; groups[g].on += c.on; groups[g].total += c.total }
    return { groups, domains }
  }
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

/**
 * Build the index from the domain list and the sites of the registry. Only sites in a listed domain are counted.
 * With `membership` (website id -> the domains it has links in) a website counts in each of those domains; without it, in its home domain only.
 */
export function buildIndex(domains: ReadonlyArray<{ n: number; group: string }>, sites: ReadonlyArray<{ id: string; domain: number | null }>, membership?: ReadonlyMap<string, readonly number[]>, rows?: ReadonlyArray<{ id: string; host: string; domain: number }>): ScopeIndex {
  const groupNo = new Map<string, number>()
  const groupOfDomain = new Map<number, number>()
  for (const d of domains) {
    if (!groupNo.has(d.group)) groupNo.set(d.group, groupNo.size + 1)
    groupOfDomain.set(d.n, groupNo.get(d.group)!)
  }
  const totals = new Map<number, number>([...groupOfDomain.keys()].map((d) => [d, 0]))
  const domainOfSite = new Map<string, number>()
  const domainsOfSite = new Map<string, readonly number[]>()
  const sitesOfDomain = new Map<number, string[]>([...groupOfDomain.keys()].map((d) => [d, []]))
  for (const s of sites) {
    const home = s.domain !== null && groupOfDomain.has(s.domain) ? s.domain : null
    const all = [...new Set([...(home !== null ? [home] : []), ...(membership?.get(s.id) ?? [])])].filter((d) => groupOfDomain.has(d))
    if (all.length === 0) continue
    domainOfSite.set(s.id, home ?? all[0])
    domainsOfSite.set(s.id, all)
    for (const d of all) { totals.set(d, (totals.get(d) ?? 0) + 1); sitesOfDomain.get(d)!.push(s.id) }
  }
  const base: ScopeIndex = membership ? { groupOfDomain, totals, domainOfSite, domainsOfSite, sitesOfDomain } : { groupOfDomain, totals, domainOfSite }
  if (!rows) return base
  const hostOfRow = new Map<string, string>(); const domainOfRow = new Map<string, number>()
  const rowsOfDomain = new Map<number, string[]>([...groupOfDomain.keys()].map((d) => [d, []])); const rowsOfHost = new Map<string, string[]>()
  for (const r of rows) {
    if (!groupOfDomain.has(r.domain)) continue
    hostOfRow.set(r.id, r.host); domainOfRow.set(r.id, r.domain); rowsOfDomain.get(r.domain)!.push(r.id)
    if (!rowsOfHost.has(r.host)) rowsOfHost.set(r.host, []); rowsOfHost.get(r.host)!.push(r.id)
  }
  return { ...base, hostOfRow, domainOfRow, rowsOfDomain, rowsOfHost, totals: new Map([...groupOfDomain.keys()].map((d) => [d, rowsOfDomain.get(d)!.length])) }
}
