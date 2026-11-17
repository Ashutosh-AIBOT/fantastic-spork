import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { MonitorStore } from '../../src/main/dashboard/monitor-store'

const base = { name: 'Card', clientName: 'C', teamId: 'T123', appId: 'slack', tokenSource: 'oauth', monitors: [] } as never

describe('working space wall', () => {
  let dir: string
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'wall-')) })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))
  const store = (companyOf: string | undefined) =>
    new MonitorStore({ rootDir: dir, encryptionAvailable: false, companyOfProfile: async () => companyOf })

  it('refuses a card whose profile belongs to another working space', async () => {
    await expect(store('co-b').upsertProject({ project: { ...(base as object), profileId: 'p1', companyId: 'co-a' } as never }))
      .rejects.toThrow(/own working space/)
  })
  it('allows a card whose profile is in the same working space', async () => {
    const p = await store('co-a').upsertProject({ project: { ...(base as object), profileId: 'p1', companyId: 'co-a' } as never })
    expect(p.companyId).toBe('co-a')
  })
  it('does not block cards or profiles without a working space (older data)', async () => {
    const p = await store(undefined).upsertProject({ project: { ...(base as object), profileId: 'p1', companyId: 'co-a' } as never })
    expect(p.id).toBeTruthy()
  })
})
