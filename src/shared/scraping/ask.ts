export interface LatestItem { title: string; url: string; site: string; fetchedAt: string; rank?: number; metric?: { label: string; value: string }; tag?: string }
export interface AskDeps {
  domains: ReadonlyArray<{ n: number; name: string }>
  sites: ReadonlyArray<{ id: string; name: string; host: string }>
  /** Websites this card follows, and how many domains have at least one. */
  overview: () => { on: number; total: number; domains: number }
  latest: (o: { domain?: number; q?: string; limit: number; ranked?: boolean }) => Promise<{ items: LatestItem[]; total: number; newToday: number }>
  failing: () => Promise<Array<{ name: string; why: string }>>
  /** Read a domain's followed websites now (all followed ones when null). `notOn`: none of them is on in Settings → Domain scrapers. */
  refresh: (domain: number | null) => Promise<{ queued: number; notOn: boolean }>
  unfollow: (siteId: string) => Promise<void>
  /** An answer from an AI that knows everything the card knows (null when there is none or it fails): used for every question that is not a command. */
  explain?: (question: string) => Promise<string | null>
}

export const HELP = 'Ask me about what this card follows: "what is new in physics", "which sites are failing", "how many sites do I follow", "read physics now", "stop following arxiv".'
const norm = (s: string): string[] => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w))
const STOP = new Set(['the', 'and', 'of', 'in', 'on', 'for', 'about', 'new', 'latest', 'news', 'what', 'whats', 'is', 'are', 'me', 'show', 'any', 'from', 'with', 'now', 'read', 'run', 'tell', 'to'])

/** The domain a sentence is about: the one whose name shares the most words with it (none when no word fits). */
export function findDomain(text: string, domains: AskDeps['domains']): { n: number; name: string } | null {
  const words = norm(text).filter((w) => !STOP.has(w))
  let best: { n: number; name: string } | null = null; let top = 0
  for (const d of domains) {
    const dw = new Set(norm(d.name))
    const hit = words.filter((w) => dw.has(w)).length
    if (hit > top) { top = hit; best = d }
  }
  return best
}

const line = (i: LatestItem): string => `• ${i.rank ? `#${i.rank} ` : ''}${i.title}${i.metric ? ` — ${i.metric.value} ${i.metric.label}` : ''} (${i.site}${i.tag ? `, ${i.tag}` : ''}) ${i.url}`

/** The card's agent for what it follows: reads the stored items and the health of the sites, can read a domain now or stop following a site. It never opens a site on its own. */
export async function ask(message: string, d: AskDeps): Promise<string> {
  const t = message.trim().toLowerCase()
  if (!t) return HELP
  const o = d.overview()
  const stop = /\b(stop following|unfollow|remove)\b\s+(.+)/.exec(t)
  if (stop) {
    const w = norm(stop[2]).filter((x) => !STOP.has(x))
    const site = d.sites.find((s) => w.length > 0 && w.every((x) => norm(`${s.name} ${s.host}`).includes(x)))
    if (!site) return `I could not find a followed website called "${stop[2]}".`
    await d.unfollow(site.id); return `Stopped following ${site.name}.`
  }
  if (/\b(fail|failing|broken|blocked|not working|problem|error)/.test(t)) {
    const bad = await d.failing()
    return bad.length ? `${bad.length} followed site(s) have trouble:\n${bad.slice(0, 10).map((b) => `• ${b.name}: ${b.why}`).join('\n')}` : 'None of the sites you follow is failing.'
  }
  if (/\b(read|run|scrape|refresh|fetch|update)\b/.test(t) && /\b(now|again)\b|^(read|run|scrape|refresh)\b/.test(t) && !/\bnew\b/.test(t)) {
    const dom = findDomain(t, d.domains)
    const r = await d.refresh(dom?.n ?? null)
    if (r.notOn) return 'None of those sites is switched on for reading yet. Switch them on in Global Settings → Domain scrapers first.'
    return r.queued ? `Reading ${r.queued} site(s)${dom ? ` of ${dom.name}` : ''} now. Ask "what is new" in a few minutes.` : 'Nothing to read: no followed site matches.'
  }
  if (d.explain && o.on) { const smart = await d.explain(message); if (smart && smart.trim()) return smart.trim() }
  if (/\b(trending|trend|top|most viewed|most searched|popular|ranking|rank)\b/.test(t) && o.on) {
    const r = await d.latest({ limit: 60, ranked: true })
    if (!r.items.length) return 'No ranking is stored yet (for example what people search, or the most viewed pages). Say "read now" and ask again in a minute.'
    const groups = new Map<string, LatestItem[]>(); for (const i of r.items) groups.set(`${i.site}${i.tag ? ` · ${i.tag}` : ''}`, [...(groups.get(`${i.site}${i.tag ? ` · ${i.tag}` : ''}`) ?? []), i])
    return [...groups.entries()].map(([k, list]) => `Top of ${k}:\n${list.slice(0, 5).map(line).join('\n')}`).join('\n\n')
  }
  if (/\b(how many|summary|overview|what (do|am) i follow)/.test(t)) return o.on ? `You follow ${o.on} of ${o.total} sources, in ${o.domains} domain(s).` : 'You follow no websites yet. Switch some on in Add Power.'
  if (!o.on) return 'You follow no websites yet. Switch some on in Add Power.'
  const dom = findDomain(t, d.domains)
  const rest = norm(t).filter((w) => !STOP.has(w))
  const r = await d.latest({ domain: dom?.n, q: dom ? undefined : rest.join(' ') || undefined, limit: 8 })
  if (!r.total) return `Nothing stored yet${dom ? ` for ${dom.name}` : ''}. The sites are read about once a day (more when a site has news often) once they are switched on in Domain scrapers; say "read ${dom?.name.toLowerCase() ?? 'physics'} now" to read them at once.`
  return `${r.newToday} new today, ${r.total} stored${dom ? ` in ${dom.name}` : ''}:\n${r.items.map(line).join('\n')}`
}
