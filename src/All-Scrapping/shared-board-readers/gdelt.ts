import { getJson, item, type Ctx, type Out } from './common'

/** GDELT DOC API: English news articles matching a query, newest first. ref `gdelt:<query>` (for example `gdelt:India crime`). */
const stamp = (s: string): string | null => { const m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/.exec(s); return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : null }
export async function readGdelt(c: Ctx, query: string): Promise<Out> {
  const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(`${query} sourcelang:eng`)}&mode=artlist&maxrecords=50&format=json&sort=datedesc`
  const r = await getJson(c, url); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
  const arts = (r.json as { articles?: Array<{ url: string; title: string; seendate: string; domain: string; sourcecountry?: string }> }).articles ?? []
  const seen = new Set<string>()
  return arts.filter((a) => a.title && a.url && !seen.has(a.url) && seen.add(a.url)).map((a) => item(c, [a.url], { title: a.title.trim(), url: a.url, publishedAt: stamp(a.seendate), snippet: [a.domain, a.sourcecountry].filter(Boolean).join(' · '), tag: a.domain }))
}
