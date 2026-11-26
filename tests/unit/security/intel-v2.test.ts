import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { hostname, tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  INTEL_FEEDS,
  buildFeedRequest,
  getFeedFreshness,
  updateIntelFeed,
  writeMergedExtraIocs
} from '../../../security-scanner/intel/feeds'

describe('Ticket 23: Threat-Intel v2', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'cosmic-intel-v2-'))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('keeps the previous version active and raises a CHECK finding when a rule pack fails compile test', async () => {
    const spec = INTEL_FEEDS.find((f) => f.id === 'yara-forge')!
    const validRes = await updateIntelFeed({
      spec,
      intelRoot: root,
      fetchFn: async () => ({ ok: true, status: 200, text: async () => 'rule valid_rule { condition: true }' }),
      compileCheck: (payload) => ({ ok: !payload.includes('SYNTAX_ERROR') })
    })
    expect(validRes.ok).toBe(true)

    const corruptRes = await updateIntelFeed({
      spec,
      intelRoot: root,
      fetchFn: async () => ({ ok: true, status: 200, text: async () => 'SYNTAX_ERROR_CORRUPT_PACK' }),
      compileCheck: (payload) => ({ ok: !payload.includes('SYNTAX_ERROR'), error: 'yara syntax error' })
    })
    expect(corruptRes.ok).toBe(false)
    expect(corruptRes.rolledBack).toBe(true)
    expect(corruptRes.finding?.severity).toBe('check')
    expect(readFileSync(join(root, 'yara-forge', 'current', 'payload.txt'), 'utf8')).toBe('rule valid_rule { condition: true }')
  })

  it('never includes any user or host identifier in feed requests and merges extra-iocs.txt', async () => {
    const user = userInfo().username
    const host = hostname()
    for (const spec of INTEL_FEEDS) {
      const req = buildFeedRequest(spec)
      expect(req.url.startsWith('https://')).toBe(true)
      const serialized = JSON.stringify(req)
      expect(serialized).not.toContain(user)
      expect(serialized).not.toContain(host)
    }

    const feodo = INTEL_FEEDS.find((f) => f.id === 'feodo')!
    await updateIntelFeed({
      spec: feodo,
      intelRoot: root,
      fetchFn: async () => ({ ok: true, status: 200, text: async () => '# comment\n198.51.100.42\n' })
    })
    const mergedPath = writeMergedExtraIocs(root)
    expect(readFileSync(mergedPath, 'utf8')).toContain('198.51.100.42')
    expect(getFeedFreshness(root, 'feodo').stale).toBe(false)
  })
})
