import { contentHash, type PoliteHttp, type ScrapeItem } from '../../tester-website-scrapers/shared-website-scraper'
import { iso, plain } from './text'

/** Open issues with a payment label, newest first (GitHub's public search API: 60 requests an hour without a key, so this is read a few times a day). `label` is `bounty` or `paid`. */
export async function readIssues(http: PoliteHttp, label: string, siteId: string, sourceId: string, now: () => number): Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }> {
  const res = await http.get(`https://api.github.com/search/issues?q=label:${label}+state:open+is:issue&sort=created&order=desc&per_page=50`, { timeoutMs: 20_000, headers: { Accept: 'application/vnd.github+json' } })
  if (res.status === 403 || res.status === 429) return { items: [], blocked: `GitHub answered ${res.status} (the hourly limit).` }
  if (res.status >= 400) return []
  const stamp = new Date(now()).toISOString()
  return ((JSON.parse(res.body) as { items?: Array<{ id: number; title: string; html_url: string; repository_url: string; created_at?: string; body?: string | null; comments?: number; labels?: Array<{ name?: string }> }> }).items ?? []).map((i) => {
    const repo = i.repository_url.replace('https://api.github.com/repos/', '')
    return { title: `${repo}: ${i.title}`, url: i.html_url, publishedAt: iso(i.created_at), snippet: plain(i.body ?? '').slice(0, 280), sourceId, siteId, hash: contentHash([siteId, String(i.id)]), fetchedAt: stamp, tag: (i.labels ?? []).map((l) => l.name).filter(Boolean).slice(0, 2).join(', ') || label, metric: { label: 'comments', value: String(i.comments ?? 0) } }
  })
}
