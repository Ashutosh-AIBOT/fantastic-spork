import { describe, expect, it } from 'vitest'
import { buildCardControl } from '../../../src/main/card-control/build'
import type { ToolOutcome } from '../../../src/main/card-control/types'
import { fakeDeps } from './fakes'

const ASH = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes' }
const THIAGO = { personId: 'vp-person-thiago', caller: 'mcp:openclaw' }
const result = (o: ToolOutcome): unknown => {
  if (o.status !== 'done') throw new Error(`expected done, got ${JSON.stringify(o)}`)
  return o.result
}

describe('agent trash & restore project card MCP tools', () => {
  it('allows an agent to trash, list trash, and restore a card while keeping all fields and scoping by person', async () => {
    const f = fakeDeps()
    f.projects[0]!.description = 'Full client specs'
    f.projects[0]!.customFields = { rate: '$100/hr' }
    const c = buildCardControl(f.deps, () => undefined)

    const trashed = result(
      await c.call('trash_profile_project', { projectId: 'vp-ashutosh-card-freelance-1' }, ASH)
    ) as { trashed: string; daysLeft: number }
    expect(trashed).toMatchObject({ trashed: 'vp-ashutosh-card-freelance-1', daysLeft: 7 })

    const activeIds = (result(await c.call('list_profile_projects', {}, ASH)) as Array<{ id: string }>).map((p) => p.id)
    expect(activeIds).not.toContain('vp-ashutosh-card-freelance-1')

    const trashList = result(await c.call('list_trashed_projects', {}, ASH)) as Array<{ id: string; daysLeft: number }>
    expect(trashList).toHaveLength(1)
    expect(trashList[0]).toMatchObject({ id: 'vp-ashutosh-card-freelance-1', daysLeft: 7 })

    // Cannot trash system cards or another person's cards
    expect(await c.call('trash_profile_project', { projectId: 'vp-ashutosh-card-sys' }, ASH)).toMatchObject({ status: 'error' })
    expect(await c.call('trash_profile_project', { projectId: 'vp-thiago-card-content-1' }, ASH)).toMatchObject({ status: 'error' })
    expect(result(await c.call('list_trashed_projects', {}, THIAGO))).toEqual([])

    // Restore brings the card back with all history/fields intact
    const restored = result(
      await c.call('restore_profile_project', { projectId: 'vp-ashutosh-card-freelance-1' }, ASH)
    ) as { id: string; workflowStatus: string; description: string; customFields: Record<string, string> }
    expect(restored).toMatchObject({
      id: 'vp-ashutosh-card-freelance-1',
      workflowStatus: 'active',
      description: 'Full client specs',
      customFields: { rate: '$100/hr' }
    })
    expect((result(await c.call('list_profile_projects', {}, ASH)) as Array<{ id: string }>).map((p) => p.id)).toContain(
      'vp-ashutosh-card-freelance-1'
    )
    expect(result(await c.call('list_trashed_projects', {}, ASH))).toEqual([])
  })
})
