import { tidy, type Fetch, type SearchProvider } from './provider'
/** Tavily search API: one POST. The key goes in the Authorization header, never in the URL or the log. */
export const tavilyProvider = (key: string, f: Fetch = fetch as unknown as Fetch): SearchProvider => ({
  name: 'tavily',
  async search(q, limit, signal) {
    const r = await f('https://api.tavily.com/search', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify({ query: q, max_results: Math.min(limit, 10) }), signal })
    if (!r.ok) throw new Error(`Tavily search answered ${r.status}.`)
    const j = (await r.json()) as { results?: Array<{ title?: string; url?: string; content?: string; published_date?: string }> }
    return tidy((j.results ?? []).map((x) => ({ title: x.title, url: x.url, snippet: x.content, date: x.published_date })), limit)
  }
})
