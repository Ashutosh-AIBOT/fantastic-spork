import { describe, expect, it, vi } from 'vitest'
import {
  CARD_TRASH_RETENTION_MS,
  daysLeftInTrash,
  isCardTrashed,
  isTrashExpired,
  markCardTrashed,
  restoreTrashedCard
} from '../../src/shared/card-trash'
import { personCards, trashedCards } from '../../src/shared/person-cards'
import { sweepExpiredTrashedCards } from '../../src/main/dashboard/card-trash-sweeper'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const makeCard = (id: string, extra: Partial<DashboardProject> = {}): DashboardProject =>
  ({
    id,
    name: `Card ${id}`,
    clientName: 'Acme',
    profileId: 'vp-ashutosh-pr-content-1',
    teamId: 'team-1',
    appId: 'slack',
    tokenSource: 'oauth',
    monitors: [{ channelId: 'c1', channelName: 'general' }],
    customFields: { hourlyRate: '$80' },
    description: 'Important client history',
    cardType: 'freelance',
    workflowStatus: 'active',
    createdAt: '2026-11-01T00:00:00Z',
    ...extra
  }) as DashboardProject

describe('card 7-day Trash lifecycle', () => {
  it('moves cards to 7-day trash, keeps all data, and restores cleanly over store merge', () => {
    const t0 = Date.UTC(2026, 10, 10, 12, 0, 0)
    const orig = makeCard('c1', { workflowStatus: 'stopped' })
    const trashed = markCardTrashed(orig, 'mcp:openclaw', t0)

    expect(isCardTrashed(trashed)).toBe(true)
    expect(trashed.workflowStatus).toBe('removed')
    expect(trashed.previousWorkflowStatus).toBe('stopped')
    expect(trashed.deletedBy).toBe('mcp:openclaw')
    expect(trashed.monitors).toEqual(orig.monitors)
    expect(trashed.customFields).toEqual(orig.customFields)
    expect(trashed.description).toBe(orig.description)
    expect(daysLeftInTrash(trashed, t0 + 2 * 24 * 60 * 60 * 1000)).toBe(5)
    expect(isTrashExpired(trashed, t0 + CARD_TRASH_RETENTION_MS - 1)).toBe(false)
    expect(isTrashExpired(trashed, t0 + CARD_TRASH_RETENTION_MS)).toBe(true)

    expect(personCards([trashed], 'vp-person-ashutosh')).toEqual([])
    expect(trashedCards([trashed], 'vp-person-ashutosh').map((p) => p.id)).toEqual(['c1'])

    // Simulate MonitorStore.upsertProject object spread `{ ...found, ...stamped }`
    const merged = { ...trashed, ...restoreTrashedCard(trashed) }
    expect(isCardTrashed(merged)).toBe(false)
    expect(merged.workflowStatus).toBe('stopped')
    expect(merged.deletedAt).toBeUndefined()
    expect(merged.purgeAt).toBeUndefined()
    expect(merged.monitors).toEqual(orig.monitors)
    expect(merged.customFields).toEqual(orig.customFields)
    expect(personCards([merged], 'vp-person-ashutosh').map((p) => p.id)).toEqual(['c1'])
  })

  it('auto-purges only cards past 7 days and leaves active, recent-trash, and legacy removed untouched', async () => {
    const now = Date.UTC(2026, 10, 20, 12, 0, 0)
    const eightDaysAgo = now - 8 * 24 * 60 * 60 * 1000
    const twoDaysAgo = now - 2 * 24 * 60 * 60 * 1000

    const expired = markCardTrashed(makeCard('expired'), 'user', eightDaysAgo)
    const recent = markCardTrashed(makeCard('recent'), 'xomni', twoDaysAgo)
    const legacyRemoved = makeCard('legacy', { workflowStatus: 'removed' })
    const active = makeCard('active')
    const sysExpired = markCardTrashed(makeCard('sys', { system: true }), 'user', eightDaysAgo)

    const projects = [expired, recent, legacyRemoved, active, sysExpired]
    const deleteProject = vi.fn(async (id: string) => {
      const i = projects.findIndex((p) => p.id === id)
      if (i >= 0) projects.splice(i, 1)
    })
    const clearProject = vi.fn(async () => undefined)
    const clearPartition = vi.fn(async () => undefined)
    const onPurged = vi.fn()

    const purged = await sweepExpiredTrashedCards(
      { monitorStore: { listProjects: async () => [...projects], deleteProject }, aiSettings: { clearProject }, clearPartition, onPurged },
      now
    )

    expect(purged).toEqual(['expired'])
    expect(deleteProject).toHaveBeenCalledTimes(1)
    expect(deleteProject).toHaveBeenCalledWith('expired')
    expect(clearProject).toHaveBeenCalledWith('expired')
    expect(clearPartition).toHaveBeenCalledWith('expired')
    expect(onPurged).toHaveBeenCalledWith(['expired'])
    expect(projects.map((p) => p.id)).toEqual(['recent', 'legacy', 'active', 'sys'])
  })
})
