import { braveProvider } from './brave'
import { SEARCH_KEY_NAMES, type Fetch, type SearchProvider } from './provider'
import { tavilyProvider } from './tavily'
export { cleanQuery, guarded, type AuditLine } from './privacy'
export { SEARCH_KEY_NAMES, type SearchProvider, type SearchResult } from './provider'
/** The provider whose key exists (Brave first, then Tavily); null with no key, so `web_search` is not offered. */
export function pickProvider(readKey: (name: string) => string | null, f?: Fetch): SearchProvider | null {
  const brave = readKey(SEARCH_KEY_NAMES.brave); if (brave) return braveProvider(brave, f)
  const tavily = readKey(SEARCH_KEY_NAMES.tavily); return tavily ? tavilyProvider(tavily, f) : null
}
