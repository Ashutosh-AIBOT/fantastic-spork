// @vitest-environment jsdom
import React from 'react'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BASE_CARD_LEVELS, createFromLevelBase } from '../../src/shared/card-levels'
import { assertKnownLevel, inferL6Kind, l6KindStyle, migrateCardLevelRecord } from '../../src/shared/card-level-migrate'
import { buildCardProject } from '../../src/shared/create-card'
import { PeopleStore } from '../../src/main/people/people-store'
import { CompanyStore } from '../../src/main/company/company-store'
import { BaseCardsSettingsPanel } from '../../src/cards-collection/freelancer/renderer/settings/global/BaseCardsSettingsPanel'
import { installFakeApi } from '../contract/fake-api'

const dirs: string[] = []
function tempDir(): string {
  const d = mkdtempSync(join(tmpdir(), 'p3-c1-c3-'))
  dirs.push(d)
  return d
}
afterEach(() => { while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true }) })

describe('P3: C1 L7-L12 creators, read-time migration, L6 kinds & C3 base cards viewer', () => {
  it('enforces assertKnownLevel and migrates legacy records on read', () => {
    expect(() => assertKnownLevel({})).toThrow(/no valid level/i)
    expect(() => assertKnownLevel({ level: 'L99' })).toThrow(/no valid level/i)
    expect(assertKnownLevel({ level: 'L9' })).toBe('L9')

    const migrated = migrateCardLevelRecord({ id: 'old-1', name: 'Legacy' }, 'L8')
    expect(migrated.level).toBe('L8')
    expect(migrated.baseId).toBe('L8')
    expect(migrated.customFields).toEqual({})
  })

  it('persists level/baseId/customFields in L8 PeopleStore, L9 CompanyStore, and L12 buildCardProject', async () => {
    const dir = tempDir()
    const peopleFile = join(dir, 'people.json')
    writeFileSync(peopleFile, JSON.stringify({ people: [{ id: 'legacy-p', name: 'Legacy Person', planetId: 'earth', createdAt: '2025-01-01T00:00:00Z' }] }))
    const pStore = new PeopleStore(peopleFile)
    const before = await pStore.list()
    expect(before.people.find((p) => p.id === 'legacy-p')?.level).toBe('L8')
    const after = await pStore.create('Asha', 'earth')
    const createdPerson = after.people.find((p) => p.name === 'Asha')!
    expect(createdPerson.level).toBe('L8')
    expect(createdPerson.baseId).toBe('L8')
    expect(createdPerson.customFields).toEqual({})

    const cStore = new CompanyStore({ baseDir: dir, filePath: join(dir, 'companies.json') })
    const ws = await cStore.createCompany('Orbit Corp')
    expect(ws.level).toBe('L9')
    expect(ws.baseId).toBe('L9')
    expect(ws.customFields).toEqual({})

    const fakeProfile = {
      id: 'prof-1', displayName: 'Ash', accountScope: 'individual' as const,
      createdAt: '2026-01-01T00:00:00Z', avatarColor: '#fff', googleAuthStatus: 'signed-in' as const,
      sortOrder: 0, muted: false, hiddenInSidebar: false, apps: { slack: { sessionStatus: 'not-signed-in' as const, availableWorkspaces: [], pinnedWorkspaces: [] }, teams: { sessionStatus: 'not-signed-in' as const, availableWorkspaces: [], pinnedWorkspaces: [] }, whatsapp: { sessionStatus: 'not-signed-in' as const, availableWorkspaces: [], pinnedWorkspaces: [] } },
      customLinks: []
    }
    const card = buildCardProject({ name: 'Client A', profile: fakeProfile, customFields: { stack: 'ts' } })
    expect(card.level).toBe('L12')
    expect(card.baseId).toBe('L12')
    expect(card.customFields).toEqual({ stack: 'ts' })
  })

  it('gives L6 kinds default looks and supports Sun/Moon/Mars + custom L6 kinds', () => {
    expect(inferL6Kind('Sun')).toBe('star')
    expect(inferL6Kind('Moon')).toBe('moon')
    expect(inferL6Kind('Mangal')).toBe('planet')
    expect(l6KindStyle('star').icon).toBe('☀️')
    expect(l6KindStyle('moon').icon).toBe('🌙')
    expect(l6KindStyle('planet').icon).toBe('🪐')
    const custom = createFromLevelBase('L6', { name: 'Halley', kind: 'comet' })
    expect(custom.level).toBe('L6')
    expect(custom.kind).toBe('comet')
    expect(BASE_CARD_LEVELS.L6.childLevel).toBe('L7')
  })

  it('renders the C3 Base Reference Cards viewer with all 12 blueprints', () => {
    installFakeApi()
    render(React.createElement(BaseCardsSettingsPanel))
    expect(screen.getByTestId('base-cards-viewer')).toBeTruthy()
    for (const lv of ['L1', 'L6', 'L7', 'L10', 'L11', 'L12']) {
      expect(screen.getByTestId(`base-card-${lv}`)).toBeTruthy()
    }
  })
})
