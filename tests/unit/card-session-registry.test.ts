import { afterEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { clearCardSessionRegistry, loadCardSessionRegistrySync, partitionOfCardTab, registerCardSession } from '../../src/main/profiles/card-session-registry'

afterEach(clearCardSessionRegistry)

describe('card session registry', () => {
  it('an unknown card keeps the old name', () => {
    expect(partitionOfCardTab('proj-1', 'slack')).toBe('persist:card-proj-1-slack')
  })
  it('a new card gets a working space-scoped name once registered', () => {
    registerCardSession({ id: 'c1', companyId: 'co-a', sessionScheme: 'v2' })
    expect(partitionOfCardTab('c1', 'slack')).toBe('persist:co.co-a.card.c1.tab.slack')
  })
  it('loads cards from monitors.json before any view exists; old cards keep old names', () => {
    const dir = mkdtempSync(join(tmpdir(), 'reg-'))
    const file = join(dir, 'monitors.json')
    writeFileSync(file, JSON.stringify({ projects: [{ id: 'old', companyId: 'co-a' }, { id: 'new', companyId: 'co-a', sessionScheme: 'v2' }] }))
    expect(loadCardSessionRegistrySync(file)).toBe(2)
    expect(partitionOfCardTab('old', 'slack')).toBe('persist:card-old-slack')
    expect(partitionOfCardTab('new', 'slack')).toBe('persist:co.co-a.card.new.tab.slack')
    rmSync(dir, { recursive: true, force: true })
  })
  it('a missing or broken file is fine on a fresh install', () => {
    expect(loadCardSessionRegistrySync('/nonexistent/monitors.json')).toBe(0)
  })
})
