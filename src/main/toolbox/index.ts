import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { createIndex } from './index-store'
import { parseMcpServers, type McpEntry } from './catalogs/mcp-servers'
import { parsePublicApis, type ApiEntry } from './catalogs/public-apis'
import { readSettings, writeSettings, type ToolboxSettings } from './settings'

export type { ApiEntry, McpEntry, ToolboxSettings }
export { parsePublicApis, parseMcpServers, createIndex, readSettings, writeSettings }

interface Snapshot<T> { indexedAt: number; entries: T[] }
import type { CallResult } from './connector'
export interface Toolbox {
  /** The connector (GitHub read-only pilot); set once the gateway is installed and promoted. */
  connector?: (req: { provider: string; operation: string; input: Record<string, unknown> }) => Promise<CallResult>
  settings: () => ToolboxSettings
  setSettings: (s: ToolboxSettings) => ToolboxSettings
  findApi: (q: { query: string; category?: string; auth?: ApiEntry['auth']; limit?: number }) => { indexedAt: number; results: Array<ApiEntry & { score: number }> }
  findMcp: (q: { query: string; category?: string; limit?: number }) => { indexedAt: number; results: Array<McpEntry & { score: number }> }
  /** Replaces a catalog from the README text (the update pipeline calls this after its checks). */
  load: (kind: 'public-apis' | 'mcp-servers', markdown: string, at?: number) => number
}

/** The two catalogs (free public APIs, MCP servers) as local keyword indexes, kept as JSON snapshots in `<userData>/toolbox`. Nothing is fetched here. */
export function createToolbox(dir: string, now: () => number = Date.now): Toolbox {
  const file = (n: string): string => join(dir, n)
  const readSnap = <T,>(n: string): Snapshot<T> => { try { return JSON.parse(readFileSync(file(n), 'utf8')) as Snapshot<T> } catch { return { indexedAt: 0, entries: [] } } }
  let apis = readSnap<ApiEntry>('public-apis.json'); let mcps = readSnap<McpEntry>('mcp-servers.json')
  let apiIndex = createIndex(apis.entries); let mcpIndex = createIndex(mcps.entries)
  const io = { read: (): string | null => (existsSync(file('settings.json')) ? readFileSync(file('settings.json'), 'utf8') : null), write: (t: string): void => { mkdirSync(dir, { recursive: true }); atomicWriteFileSync(file('settings.json'), t) } }
  return {
    settings: () => readSettings(io), setSettings: (s) => writeSettings(io, s),
    findApi: (q) => ({ indexedAt: apis.indexedAt, results: apiIndex.search(q.query, { category: q.category, limit: q.limit, filter: q.auth ? (e) => e.auth === q.auth : undefined }) }),
    findMcp: (q) => ({ indexedAt: mcps.indexedAt, results: mcpIndex.search(q.query, { category: q.category, limit: q.limit }) }),
    load(kind, markdown, at = now()) {
      mkdirSync(dir, { recursive: true })
      if (kind === 'public-apis') { apis = { indexedAt: at, entries: parsePublicApis(markdown) }; atomicWriteFileSync(file('public-apis.json'), JSON.stringify(apis)); apiIndex = createIndex(apis.entries); return apis.entries.length }
      mcps = { indexedAt: at, entries: parseMcpServers(markdown) }; atomicWriteFileSync(file('mcp-servers.json'), JSON.stringify(mcps)); mcpIndex = createIndex(mcps.entries); return mcps.entries.length
    }
  }
}

let one: Toolbox | null = null
/** The app's Toolbox in `<userData>/toolbox`, created on first use. */
export const appToolbox = (userData: string): Toolbox => (one ??= createToolbox(join(userData, 'toolbox')))
