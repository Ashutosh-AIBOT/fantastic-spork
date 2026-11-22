import { getJson, item, num, type Ctx, type Out } from './common'

/** What is trending, from public APIs. `hn-front` Hacker News front page; `hf-models|hf-spaces|hf-datasets` trending on Hugging Face; `github-new` new repositories with the most stars this week; `mastodon-links` links people share most. */
export async function readTrend(c: Ctx, kind: string): Promise<Out> {
  if (kind === 'hn-front') {
    const r = await getJson(c, 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=40'); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
    return ((r.json as { hits?: Array<{ objectID: string; title: string; url?: string; points?: number; num_comments?: number; created_at: string }> }).hits ?? []).map((h, i) => item(c, ['hn', h.objectID], { title: h.title, url: h.url ?? `https://news.ycombinator.com/item?id=${h.objectID}`, publishedAt: h.created_at, snippet: `${h.points ?? 0} points · ${h.num_comments ?? 0} comments`, metric: { label: 'points', value: String(h.points ?? 0) }, rank: i + 1 }))
  }
  const hf = /^hf-(models|spaces|datasets)$/.exec(kind)
  if (hf) {
    const r = await getJson(c, `https://huggingface.co/api/${hf[1]}?sort=trendingScore&limit=40`); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
    return (r.json as Array<{ id: string; likes?: number; downloads?: number; trendingScore?: number; pipeline_tag?: string; createdAt?: string }>).map((m, i) => item(c, ['hf', kind, m.id, m.trendingScore], { title: `${m.id}${m.pipeline_tag ? ` (${m.pipeline_tag})` : ''}`, url: `https://huggingface.co/${hf[1] === 'models' ? '' : `${hf[1]}/`}${m.id}`, publishedAt: m.createdAt ?? null, snippet: `${m.likes ?? 0} likes${m.downloads ? ` · ${m.downloads} downloads` : ''} · trending score ${m.trendingScore ?? 0}`, metric: { label: 'trending score', value: String(m.trendingScore ?? 0) }, rank: i + 1 }))
  }
  if (kind === 'github-new') {
    const since = new Date(c.now() - 7 * 86400000).toISOString().slice(0, 10)
    const r = await getJson(c, `https://api.github.com/search/repositories?q=created:%3E${since}&sort=stars&order=desc&per_page=40`); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
    return ((r.json as { items?: Array<{ full_name: string; html_url: string; description: string | null; stargazers_count: number; language: string | null; created_at: string }> }).items ?? []).map((g, i) => item(c, ['gh', g.full_name, g.stargazers_count], { title: `${g.full_name}${g.language ? ` (${g.language})` : ''}`, url: g.html_url, publishedAt: g.created_at, snippet: g.description ?? '', metric: { label: 'stars', value: String(g.stargazers_count) }, rank: i + 1 }))
  }
  if (kind === 'mastodon-links') {
    const r = await getJson(c, 'https://mastodon.social/api/v1/trends/links?limit=20'); if (!r) return []; if ('blocked' in r) return { items: [], blocked: r.blocked }
    return (r.json as Array<{ url: string; title: string; description?: string; history?: Array<{ uses?: string }> }>).map((l, i) => item(c, ['masto', l.url], { title: l.title || l.url, url: l.url, snippet: l.description ?? '', metric: { label: 'shares today', value: String(num(l.history?.[0]?.uses) ?? 0) }, rank: i + 1 }))
  }
  return []
}
