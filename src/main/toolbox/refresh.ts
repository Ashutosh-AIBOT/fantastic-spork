import type { Toolbox } from './index'

const SOURCES = {
  'public-apis': 'https://raw.githubusercontent.com/public-apis/public-apis/master/README.md',
  'mcp-servers': 'https://raw.githubusercontent.com/punkpeye/awesome-mcp-servers/main/README.md'
} as const
const MAX_BYTES = 6 * 1024 * 1024
export type Get = (url: string) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>

/** Downloads the two public lists (plain README text, no account, nothing about the person is sent) and replaces a list only when it parses to a believable size. Returns what each list now holds. */
export async function refreshCatalogs(tb: Toolbox, get: Get = (u) => fetch(u, { headers: { 'user-agent': 'CosmicBrowser-Toolbox/1.0' }, signal: AbortSignal.timeout(30_000) })): Promise<{ apis: number; mcps: number; errors: string[] }> {
  const errors: string[] = []; const kept = { 'public-apis': 0, 'mcp-servers': 0 }
  for (const kind of ['public-apis', 'mcp-servers'] as const) {
    try {
      const r = await get(SOURCES[kind]); if (!r.ok) throw new Error(`answered ${r.status}`)
      const text = await r.text(); if (text.length > MAX_BYTES) throw new Error('the list is larger than expected')
      const probe = tb.parse(kind, text); if (probe < 50) throw new Error('the list looks different than expected, kept the old one')
      kept[kind] = tb.load(kind, text)
    } catch (e) { errors.push(`${kind}: ${e instanceof Error ? e.message : String(e)}`); const v = tb.view(); kept[kind] = kind === 'public-apis' ? v.apis : v.mcps }
  }
  return { apis: kept['public-apis'], mcps: kept['mcp-servers'], errors }
}
