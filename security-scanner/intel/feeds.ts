import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../../src/main/storage/atomic-write'
import { makeFinding, type Finding } from '../findings'

export type IntelFeedId =
  | 'threatfox'
  | 'urlhaus'
  | 'malwarebazaar'
  | 'feodo'
  | 'cisa-kev'
  | 'yara-forge'
  | 'signature-base'
  | 'sigmahq'
  | 'fangfrisch'

export interface IntelFeedSpec {
  id: IntelFeedId
  name: string
  url: string
  cadence: 'daily' | 'weekly'
  kind: 'ioc' | 'yara' | 'sigma' | 'clamav'
  maxBytes: number
  requiresAuthKey?: boolean
}

export const INTEL_FEEDS: ReadonlyArray<IntelFeedSpec> = [
  { id: 'threatfox', name: 'abuse.ch ThreatFox', url: 'https://threatfox-api.abuse.ch/api/v1/', cadence: 'daily', kind: 'ioc', maxBytes: 10 * 1024 * 1024, requiresAuthKey: true },
  { id: 'urlhaus', name: 'abuse.ch URLhaus', url: 'https://urlhaus.abuse.ch/downloads/text_recent/', cadence: 'daily', kind: 'ioc', maxBytes: 10 * 1024 * 1024 },
  { id: 'malwarebazaar', name: 'abuse.ch MalwareBazaar', url: 'https://bazaar.abuse.ch/export/txt/sha256/recent/', cadence: 'daily', kind: 'ioc', maxBytes: 10 * 1024 * 1024 },
  { id: 'feodo', name: 'abuse.ch Feodo Tracker', url: 'https://feodotracker.abuse.ch/downloads/ipblocklist_recommended.txt', cadence: 'daily', kind: 'ioc', maxBytes: 5 * 1024 * 1024 },
  { id: 'cisa-kev', name: 'CISA KEV Catalog', url: 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json', cadence: 'daily', kind: 'ioc', maxBytes: 15 * 1024 * 1024 },
  { id: 'yara-forge', name: 'YARA-Forge Rules', url: 'https://github.com/YARAHQ/yara-forge/releases/latest/download/yara-forge-rules-core.zip', cadence: 'weekly', kind: 'yara', maxBytes: 25 * 1024 * 1024 },
  { id: 'signature-base', name: 'Neo23x0 signature-base', url: 'https://github.com/Neo23x0/signature-base/archive/refs/heads/master.zip', cadence: 'weekly', kind: 'yara', maxBytes: 25 * 1024 * 1024 },
  { id: 'sigmahq', name: 'SigmaHQ Rules', url: 'https://github.com/SigmaHQ/sigma/releases/latest/download/sigma_all_rules.zip', cadence: 'weekly', kind: 'sigma', maxBytes: 25 * 1024 * 1024 },
  { id: 'fangfrisch', name: 'ClamAV Extra Sigs (fangfrisch)', url: 'https://sanesecurity.com/usage/signatures/', cadence: 'weekly', kind: 'clamav', maxBytes: 25 * 1024 * 1024 }
]

export type IntelFetchFn = (url: string, init?: { method?: string; headers?: Record<string, string> }) => Promise<{
  ok: boolean
  status: number
  text: () => Promise<string>
}>

export interface FeedMeta {
  id: IntelFeedId
  updatedAt: string
  sha256: string
  bytes: number
}

export interface FeedFreshness {
  id: IntelFeedId
  updatedAt: string | null
  ageDays: number | null
  stale: boolean
}

export interface FeedUpdateOutcome {
  id: IntelFeedId
  ok: boolean
  rolledBack: boolean
  finding?: Finding
  error?: string
}

/** Builds minimal, privacy-preserving HTTPS request headers with zero user or host identifiers. */
export function buildFeedRequest(spec: IntelFeedSpec, authKey?: string): { url: string; headers: Record<string, string> } {
  if (!spec.url.startsWith('https://')) {
    throw new Error(`Refusing non-HTTPS feed URL: ${spec.url}`)
  }
  const headers: Record<string, string> = {
    accept: 'text/plain, application/json, application/octet-stream'
  }
  if (spec.requiresAuthKey && authKey?.trim()) {
    headers['Auth-Key'] = authKey.trim()
  }
  return { url: spec.url, headers }
}

export function getFeedFreshness(intelRoot: string, id: IntelFeedId, nowMs = Date.now()): FeedFreshness {
  const metaPath = join(intelRoot, id, 'current', 'meta.json')
  if (!existsSync(metaPath)) return { id, updatedAt: null, ageDays: null, stale: true }
  try {
    const meta = JSON.parse(readFileSync(metaPath, 'utf8')) as FeedMeta
    const ageDays = Math.max(0, (nowMs - Date.parse(meta.updatedAt)) / (24 * 60 * 60 * 1000))
    return { id, updatedAt: meta.updatedAt, ageDays, stale: ageDays > 3 }
  } catch {
    return { id, updatedAt: null, ageDays: null, stale: true }
  }
}

export async function updateIntelFeed(opts: {
  spec: IntelFeedSpec
  intelRoot?: string
  fetchFn?: IntelFetchFn
  authKey?: string
  expectedSha256?: string
  compileCheck?: (payload: string, spec: IntelFeedSpec) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string }
  now?: () => Date
}): Promise<FeedUpdateOutcome> {
  const intelRoot = opts.intelRoot ?? join(homedir(), '.cosmic-security', 'intel')
  const fetchFn: IntelFetchFn = opts.fetchFn ?? (globalThis.fetch as unknown as IntelFetchFn)
  const req = buildFeedRequest(opts.spec, opts.authKey)

  const res = await fetchFn(req.url, { method: 'GET', headers: req.headers })
  if (!res.ok) {
    return { id: opts.spec.id, ok: false, rolledBack: false, error: `HTTP ${res.status}` }
  }

  const body = await res.text()
  const byteLen = Buffer.byteLength(body, 'utf8')
  if (byteLen > opts.spec.maxBytes) {
    return { id: opts.spec.id, ok: false, rolledBack: false, error: `Feed exceeded size cap (${byteLen} > ${opts.spec.maxBytes})` }
  }

  const digest = createHash('sha256').update(body, 'utf8').digest('hex')
  if (opts.expectedSha256 && digest !== opts.expectedSha256.toLowerCase()) {
    return { id: opts.spec.id, ok: false, rolledBack: false, error: 'Checksum mismatch' }
  }

  if (opts.compileCheck) {
    const compiled = await opts.compileCheck(body, opts.spec)
    if (!compiled.ok) {
      return {
        id: opts.spec.id,
        ok: false,
        rolledBack: true,
        error: compiled.error ?? 'Rule pack compile check failed',
        finding: makeFinding({
          tool: 'intel-feed-manager',
          ruleId: `intel-compile-fail-${opts.spec.id}`,
          title: `Intel pack ${opts.spec.name} failed compile test; kept previous version`,
          category: 'supply-chain-repos',
          severity: 'check',
          kind: 'config',
          ref: join(intelRoot, opts.spec.id, 'current'),
          evidence: compiled.error ?? 'compile error'
        })
      }
    }
  }

  const feedDir = join(intelRoot, opts.spec.id)
  const currentDir = join(feedDir, 'current')
  const prevDir = join(feedDir, 'previous')
  const stagingDir = join(feedDir, 'staging')

  rmSync(stagingDir, { recursive: true, force: true })
  mkdirSync(stagingDir, { recursive: true, mode: 0o700 })
  atomicWriteFileSync(join(stagingDir, 'payload.txt'), body, { mode: 0o600 })
  const meta: FeedMeta = {
    id: opts.spec.id,
    updatedAt: (opts.now ?? (() => new Date()))().toISOString(),
    sha256: digest,
    bytes: byteLen
  }
  atomicWriteFileSync(join(stagingDir, 'meta.json'), JSON.stringify(meta, null, 2), { mode: 0o600 })

  if (existsSync(currentDir)) {
    rmSync(prevDir, { recursive: true, force: true })
    cpSync(currentDir, prevDir, { recursive: true })
  }
  rmSync(currentDir, { recursive: true, force: true })
  cpSync(stagingDir, currentDir, { recursive: true })
  rmSync(stagingDir, { recursive: true, force: true })

  return { id: opts.spec.id, ok: true, rolledBack: false }
}

export function writeMergedExtraIocs(intelRoot: string): string {
  const lines = new Set<string>()
  for (const spec of INTEL_FEEDS) {
    if (spec.kind !== 'ioc') continue
    const p = join(intelRoot, spec.id, 'current', 'payload.txt')
    if (!existsSync(p)) continue
    for (const raw of readFileSync(p, 'utf8').split('\n')) {
      const line = raw.trim()
      if (!line || line.startsWith('#')) continue
      lines.add(line)
    }
  }
  const outPath = join(intelRoot, 'extra-iocs.txt')
  atomicWriteFileSync(outPath, [...lines].join('\n') + (lines.size ? '\n' : ''), { mode: 0o600 })
  return outPath
}
