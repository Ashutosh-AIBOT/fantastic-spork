import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'
import { createIndex, type Indexed } from './index-store'
import { parseMcpServers, type McpEntry } from './catalogs/mcp-servers'
import { parseConnectorDefinition, type ConnectorEntry } from './catalogs/connectors'
import { parsePublicApis, type ApiEntry } from './catalogs/public-apis'
import { readSettings, toolOn, writeSettings, TOOL_KEYS, type ToolKey, type ToolboxSettings } from './settings'

import type { ToolboxView } from '../../shared/toolbox'
export type { ToolboxView }

export { parseConnectorDefinition }
export type { ConnectorEntry, ApiEntry, McpEntry, ToolboxSettings, ToolKey }
export { refreshCatalogs } from './refresh'
export { registerToolboxIpc } from './ipc'
export { parsePublicApis, parseMcpServers, createIndex, readSettings, writeSettings }

interface Snapshot<T> { indexedAt: number; entries: T[] }
import type { CallResult } from './connector'
export interface BrowseQuery { query: string; category?: string; offset?: number; limit?: number; auth?: string; official?: boolean; runs?: string; language?: string; https?: boolean }
export interface Toolbox {
  /** The connector (GitHub read-only pilot); set once the gateway is installed and promoted. */
  connector?: (req: { provider: string; operation: string; input: Record<string, unknown> }) => Promise<CallResult>
  settings: () => ToolboxSettings
  setSettings: (s: ToolboxSettings) => ToolboxSettings
  /** Is this tool on for this agent (card, profile, workspace or planet key)? */
  allowed: (key: ToolKey, cardKey?: string) => boolean
  /** Switch one tool on or off for one agent. */
  setCardTool: (cardKey: string, key: ToolKey, on: boolean) => ToolboxSettings
  /** What the card's Toolbox dropdown shows: each tool, whether it is on here, and how many entries its list holds. */
  view: (cardKey?: string) => ToolboxView
  findApi: (q: { query: string; category?: string; auth?: ApiEntry['auth']; limit?: number }) => { indexedAt: number; results: Array<ApiEntry & { score: number }> }
  findMcp: (q: { query: string; category?: string; limit?: number }) => { indexedAt: number; results: Array<McpEntry & { score: number }> }
  /** Replaces a catalog from the README text (the update pipeline calls this after its checks). */
  /** How many entries a README would give, without saving. */
  findConnector: (q: { query: string; category?: string; limit?: number }) => { indexedAt: number; results: Array<ConnectorEntry & { score: number }> }
  /** Replaces the list of connector services (read as text from the checked open-connector download). */
  loadConnectors: (entries: ConnectorEntry[], at?: number) => number
  /** Browse a list: a page of matches, the total and the categories with counts; filters differ per list (sign-in kind, official, where it runs, language). */
  browse: (kind: 'api' | 'mcp' | 'connector', q: BrowseQuery) => { indexedAt: number; total: number; categories: Array<{ name: string; count: number }>; results: Array<Indexed & Record<string, any>> }
  parse: (kind: 'public-apis' | 'mcp-servers', markdown: string) => number
  load: (kind: 'public-apis' | 'mcp-servers', markdown: string, at?: number) => number
}

/** The two catalogs (free public APIs, MCP servers) as local keyword indexes, kept as JSON snapshots in `<userData>/toolbox`. Nothing is fetched here. */
export function createToolbox(dir: string, now: () => number = Date.now): Toolbox {
  const file = (n: string): string => join(dir, n)
  const readSnap = <T,>(n: string): Snapshot<T> => { try { return JSON.parse(readFileSync(file(n), 'utf8')) as Snapshot<T> } catch { return { indexedAt: 0, entries: [] } } }
  let apis = readSnap<ApiEntry>('public-apis.json'); let mcps = readSnap<McpEntry>('mcp-servers.json')
  let apiIndex = createIndex(apis.entries); let mcpIndex = createIndex(mcps.entries)
  let cons = readSnap<ConnectorEntry>('connectors.json'); let conIndex = createIndex(cons.entries)
  const io = { read: (): string | null => (existsSync(file('settings.json')) ? readFileSync(file('settings.json'), 'utf8') : null), write: (t: string): void => { mkdirSync(dir, { recursive: true }); atomicWriteFileSync(file('settings.json'), t) } }
  return {
    settings: () => readSettings(io), setSettings: (s) => writeSettings(io, s),
    allowed: (key, cardKey) => toolOn(readSettings(io), key, cardKey),
    setCardTool(cardKey, key, on) { const s = readSettings(io); return writeSettings(io, { ...s, cards: { ...s.cards, [cardKey]: { ...s.cards?.[cardKey], [key]: on } } }) },
    view: (cardKey) => { const s = readSettings(io); return { enabled: s.enabled, apis: apis.entries.length, mcps: mcps.entries.length, connectors: cons.entries.length, tools: TOOL_KEYS.map((key) => ({ key, on: toolOn(s, key, cardKey), inherited: typeof (cardKey ? s.cards?.[cardKey]?.[key] : undefined) !== 'boolean' })) } },
    findApi: (q) => ({ indexedAt: apis.indexedAt, results: apiIndex.search(q.query, { category: q.category, limit: q.limit, filter: q.auth ? (e) => e.auth === q.auth : undefined }) }),
    findMcp: (q) => ({ indexedAt: mcps.indexedAt, results: mcpIndex.search(q.query, { category: q.category, limit: q.limit }) }),
    findConnector: (q) => ({ indexedAt: cons.indexedAt, results: conIndex.search(q.query, { category: q.category, limit: q.limit }) }),
    loadConnectors(entries, at = now()) { mkdirSync(dir, { recursive: true }); cons = { indexedAt: at, entries }; atomicWriteFileSync(file('connectors.json'), JSON.stringify(cons)); conIndex = createIndex(entries); return entries.length },
    browse(kind, q) {
      const base = { category: q.category || undefined, offset: q.offset, limit: q.limit }
      if (kind === 'api') { const r = apiIndex.page(q.query, { ...base, filter: (e) => (!q.auth || e.auth === q.auth) && (q.https !== true || e.https) }); return { indexedAt: apis.indexedAt, total: r.total, categories: r.categories, results: r.rows } }
      if (kind === 'mcp') { const r = mcpIndex.page(q.query, { ...base, filter: (e) => (q.official !== true || e.official) && (!q.runs || e.scope.includes(q.runs as 'cloud')) && (!q.language || e.languages.includes(q.language)) }); return { indexedAt: mcps.indexedAt, total: r.total, categories: r.categories, results: r.rows } }
      const r = conIndex.page(q.query, { ...base, filter: (e) => !q.auth || e.auth.includes(q.auth) }); return { indexedAt: cons.indexedAt, total: r.total, categories: r.categories, results: r.rows }
    },
    parse: (kind, markdown) => (kind === 'public-apis' ? parsePublicApis(markdown) : parseMcpServers(markdown)).length,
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
