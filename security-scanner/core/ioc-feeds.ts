import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import type { IocFeedUpdateResult } from '../../src/shared/laptop'

export function getDefaultIocFilePath(): string {
  return join(homedir(), '.cosmic-security', 'iocs', 'extra-iocs.txt')
}

export function parseThreatFoxText(raw: string): string[] {
  const out: string[] = []
  try {
    const parsed = JSON.parse(raw) as { data?: Array<{ ioc?: string }> }
    if (Array.isArray(parsed.data)) {
      for (const item of parsed.data) {
        if (typeof item.ioc === 'string' && item.ioc.trim()) {
          const clean = item.ioc.trim().replace(/^https?:\/\//i, '').split('/')[0] ?? ''
          if (clean) {
            out.push(clean)
            const ipPort = clean.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/)
            if (ipPort?.[1]) out.push(ipPort[1])
          }
        }
      }
      return out
    }
  } catch {
    // Fall back to line-based parsing if plain text
  }
  for (const line of raw.split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    out.push(t)
  }
  return out
}

export function parseUrlhausText(raw: string): string[] {
  const out: string[] = []
  for (const line of raw.split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const host = t.replace(/^https?:\/\//i, '').split(/[/?#:]/)[0]?.trim()
    if (host && host.includes('.')) out.push(host)
  }
  return out
}

export function parseOtxText(raw: string): string[] {
  const out: string[] = []
  try {
    const parsed = JSON.parse(raw) as { results?: Array<{ indicators?: Array<{ indicator?: string }> }> }
    for (const pulse of parsed.results ?? []) {
      for (const ind of pulse.indicators ?? []) {
        if (typeof ind.indicator === 'string' && ind.indicator.trim()) {
          out.push(ind.indicator.trim())
        }
      }
    }
  } catch {
    // Ignore malformed OTX response
  }
  return out
}

export function dedupeAndFormatIocs(indicators: readonly string[]): string[] {
  const seen = new Set<string>()
  for (const raw of indicators) {
    const clean = raw.trim()
    if (!clean || clean.startsWith('#') || clean.length < 4 || /\s/.test(clean)) continue
    seen.add(clean)
  }
  return [...seen]
}

async function fetchWithTimeout(fetchImpl: typeof fetch, url: string, init: RequestInit, timeoutMs: number): Promise<string> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetchImpl(url, { ...init, signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.text()
  } finally {
    clearTimeout(timer)
  }
}

export async function updateIocFeeds(options?: {
  iocFilePath?: string
  fetchImpl?: typeof fetch
  timeoutMs?: number
}): Promise<IocFeedUpdateResult> {
  const iocFilePath = options?.iocFilePath ?? getDefaultIocFilePath()
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch
  const timeoutMs = options?.timeoutMs ?? 8000
  const sources: IocFeedUpdateResult['sources'] = []
  const collected: string[] = []

  // 1. abuse.ch ThreatFox (free recent IOCs)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (process.env.ABUSECH_AUTH_KEY) headers['Auth-Key'] = process.env.ABUSECH_AUTH_KEY
    const raw = await fetchWithTimeout(
      fetchImpl,
      'https://threatfox-api.abuse.ch/api/v1/',
      { method: 'POST', headers, body: JSON.stringify({ query: 'get_iocs', days: 1 }) },
      timeoutMs
    )
    const items = parseThreatFoxText(raw)
    collected.push(...items)
    sources.push({ name: 'abuse.ch ThreatFox', count: items.length, ok: true })
  } catch (e) {
    sources.push({ name: 'abuse.ch ThreatFox', count: 0, ok: false, note: e instanceof Error ? e.message : String(e) })
  }

  // 2. abuse.ch URLhaus (free recent malicious URLs/hosts)
  try {
    const raw = await fetchWithTimeout(fetchImpl, 'https://urlhaus.abuse.ch/downloads/text_recent/', { method: 'GET' }, timeoutMs)
    const items = parseUrlhausText(raw)
    collected.push(...items)
    sources.push({ name: 'abuse.ch URLhaus', count: items.length, ok: true })
  } catch (e) {
    sources.push({ name: 'abuse.ch URLhaus', count: 0, ok: false, note: e instanceof Error ? e.message : String(e) })
  }

  // 3. AlienVault OTX (optional if OTX_API_KEY is configured)
  if (process.env.OTX_API_KEY) {
    try {
      const raw = await fetchWithTimeout(
        fetchImpl,
        'https://otx.alienvault.com/api/v1/pulses/subscribed?limit=10',
        { method: 'GET', headers: { 'X-OTX-API-KEY': process.env.OTX_API_KEY } },
        timeoutMs
      )
      const items = parseOtxText(raw)
      collected.push(...items)
      sources.push({ name: 'AlienVault OTX', count: items.length, ok: true })
    } catch (e) {
      sources.push({ name: 'AlienVault OTX', count: 0, ok: false, note: e instanceof Error ? e.message : String(e) })
    }
  } else {
    sources.push({ name: 'AlienVault OTX', count: 0, ok: false, note: 'OTX_API_KEY not configured (skipped)' })
  }

  const deduped = dedupeAndFormatIocs(collected)
  mkdirSync(dirname(iocFilePath), { recursive: true })
  if (deduped.length > 0 || !existsSync(iocFilePath)) {
    const header = `# Cosmic Security Extra IOCs (updated ${new Date().toISOString()})\n`
    writeFileSync(iocFilePath, header + deduped.join('\n') + (deduped.length ? '\n' : ''), 'utf8')
  } else {
    const existing = readFileSync(iocFilePath, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'))
    return { at: Date.now(), iocFilePath, totalIndicators: existing.length, sources }
  }

  return { at: Date.now(), iocFilePath, totalIndicators: deduped.length, sources }
}
