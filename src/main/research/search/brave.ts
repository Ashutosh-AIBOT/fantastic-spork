import { tidy, type Fetch, type SearchProvider } from './provider'
/** Brave Search API: one GET. The key is passed in (read from the KeyStore by the caller) and never logged. */
export const braveProvider = (key: string, f: Fetch = fetch as unknown as Fetch): SearchProvider => ({
  name: 'brave',
  async search(q, limit, signal) {
    const r = await f(`https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=${Math.min(limit, 10)}`, { method: 'GET', headers: { accept: 'application/json', 'x-subscription-token': key }, signal })
    if (!r.ok) throw new Error(`Brave search answered ${r.status}.`)
    const j = (await r.json()) as { web?: { results?: Array<{ title?: string; url?: string; description?: string; page_age?: string }> } }
    return tidy((j.web?.results ?? []).map((x) => ({ title: x.title, url: x.url, snippet: x.description, date: x.page_age })), limit)
  }
})
