import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { intelAgeDays, refreshThreatIntel } from '../../../security-scanner/intel/refresh'
import { readIocIps } from '../../../security-scanner/core/scan-v2-app'

const res = (status: number, body: string) => ({ ok: status < 400, status, text: async () => body, json: async () => JSON.parse(body) })

describe('threat intel v2 feeds the scans (ticket 23)', () => {
  let root: string
  beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'intel-refresh-')) })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  it('Feodo C2 IPs land in the one IOC file the scans read, merged with URLhaus', async () => {
    const fetchImpl = (async (url: string) => {
      if (url.includes('feodotracker')) return res(200, '# feodo\n198.51.100.7\n198.51.100.8\n')
      if (url.includes('urlhaus')) return res(200, 'http://bad.example/x\n')
      return res(500, '')
    }) as unknown as typeof fetch
    const ioc = join(root, 'iocs', 'extra-iocs.txt')
    const r = await refreshThreatIntel({ iocFilePath: ioc, intelRoot: join(root, 'intel'), fetchImpl })
    const text = readFileSync(ioc, 'utf8')
    expect([...readIocIps(text)]).toEqual(expect.arrayContaining(['198.51.100.7', '198.51.100.8']))
    expect(text).toContain('bad.example')
    expect(r.sources.find((s) => s.name.includes('Feodo'))).toMatchObject({ ok: true, count: 2 })
    expect(r.freshness.find((f) => f.id === 'feodo')?.stale).toBe(false)
    expect(intelAgeDays(join(root, 'intel'))).toBeLessThan(1)
  })

  it('a feed that is down keeps yesterday\'s list instead of emptying it', async () => {
    const intelRoot = join(root, 'intel')
    const ioc = join(root, 'iocs', 'extra-iocs.txt')
    const up = (async (url: string) => (url.includes('feodotracker') ? res(200, '203.0.113.50\n') : res(500, ''))) as unknown as typeof fetch
    await refreshThreatIntel({ iocFilePath: ioc, intelRoot, fetchImpl: up })
    const down = (async () => res(503, '')) as unknown as typeof fetch
    const r = await refreshThreatIntel({ iocFilePath: ioc, intelRoot, fetchImpl: down })
    expect(readFileSync(ioc, 'utf8')).toContain('203.0.113.50')
    expect(r.sources.find((s) => s.name.includes('Feodo'))?.note).toContain('kept the previous list')
  })

  it('never refreshed = unknown age (the schedule then refreshes)', () => {
    expect(intelAgeDays(join(root, 'nothing'))).toBeNull()
  })
})
