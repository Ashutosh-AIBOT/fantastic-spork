import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  BaselineStore,
  collectDefaultBaselineEntries,
  diffBaselineEntries,
  type BaselineEntry
} from '../../../security-scanner/core/baselines'

describe('Ticket 19: Integrity Baselines & Drift Detection', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'cosmic-baselines-'))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('detects added persistence unit, clears after approval, and re-flags when modified', () => {
    const homeDir = join(root, 'home')
    const systemdUserDir = join(homeDir, '.config', 'systemd', 'user')
    mkdirSync(systemdUserDir, { recursive: true })
    writeFileSync(join(systemdUserDir, 'safe.service'), '[Service]\nExecStart=/usr/bin/true\n')

    const store = new BaselineStore(join(root, 'baselines.json'))

    // First run builds unreviewed baseline
    const first = store.evaluate(collectDefaultBaselineEntries(homeDir))
    expect(first.firstRun).toBe(true)
    expect(first.drift).toEqual([])
    expect(first.unreviewedCount).toBe(1)

    // Add a fake user unit -> Mini reports persistence added
    const fakeUnit = join(systemdUserDir, 'evil-miner.service')
    writeFileSync(fakeUnit, '[Service]\nExecStart=/tmp/miner\n')
    const secondEntries = collectDefaultBaselineEntries(homeDir)
    const second = store.evaluate(secondEntries)
    expect(second.firstRun).toBe(false)
    expect(second.drift).toHaveLength(1)
    expect(second.drift[0]?.kind).toBe('added')
    expect(second.drift[0]?.category).toBe('persistence')
    expect(second.findings[0]?.title).toContain('persistence added')
    expect(second.findings[0]?.severity).toBe('check')

    // Approving clears it
    store.approve(secondEntries[fakeUnit]!)
    const third = store.evaluate(collectDefaultBaselineEntries(homeDir))
    expect(third.drift).toEqual([])

    // Changing it re-flags persistence changed
    writeFileSync(fakeUnit, '[Service]\nExecStart=/tmp/miner --v2\n')
    const fourth = store.evaluate(collectDefaultBaselineEntries(homeDir))
    expect(fourth.drift).toHaveLength(1)
    expect(fourth.drift[0]?.kind).toBe('changed')
    expect(fourth.findings[0]?.title).toContain('persistence changed')
  })

  it('diffs 5,000+ baseline entries in under 2 seconds', () => {
    const prev: Record<string, BaselineEntry> = {}
    const curr: Record<string, Omit<BaselineEntry, 'approvedAt'>> = {}
    for (let i = 0; i < 5000; i++) {
      const key = `/usr/local/bin/tool-${i}`
      prev[key] = { key, category: 'binaries', hash: `h-${i}`, approvedAt: '2026-11-27T00:00:00Z' }
      curr[key] = { key, category: 'binaries', hash: i === 4999 ? 'changed-hash' : `h-${i}` }
    }

    const t0 = performance.now()
    const drift = diffBaselineEntries(prev, curr)
    const elapsedMs = performance.now() - t0

    expect(drift).toHaveLength(1)
    expect(drift[0]?.kind).toBe('changed')
    expect(elapsedMs).toBeLessThan(2000)
  })
})
