// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { usePeople } from '../../src/renderer/src/lib/people'
import { applyWorld, useWorld, whenWorldReady } from '../../src/renderer/src/lib/world'

const prof = (id: string, extra: Record<string, unknown> = {}) => ({ id, displayName: id, apps: {}, ...extra })
let list: unknown[]; let changed: boolean; let order: string[]
const listWorkspaces = vi.fn(async (_id: string) => [])
beforeEach(() => {
  list = [prof('b1'), prof('sys-pr-01'), prof('sys-ob-01', { accountScope: 'observer' })]; changed = true; order = []; listWorkspaces.mockClear()
  useWorld.setState({ world: 'earth', space: 'workspace', epoch: 0, switching: false, ready: false })
  useProfileStore.setState({ profiles: [prof('a1')] as never, activeProfileId: 'a1', workspacesByProfileId: {}, workspaces: [] })
  useDashboardStore.setState({ snapshot: { projects: ['old'] } as never, cosmicSelectedCardId: 'old-card', dashboardOpen: true })
  usePeople.setState({ people: [{ id: 'p', name: 'Old', planetId: 'earth', createdAt: '' }], activeId: 'p', loaded: true })
  ;(window as any).api = {
    collections: { setWorld: vi.fn(async () => { order.push('setWorld'); return { ok: true, value: { changed } } }) },
    profiles: { list: async () => { order.push('list'); return list }, setEmbedVisible: vi.fn(async (v: boolean) => { order.push(v ? 'show' : 'hide') }) },
    dashboard: { getSnapshot: async () => ({ projects: ['new'] }) }, people: { list: async () => ({ ok: true, value: { people: [], activeId: null } }) }, slack: { listWorkspaces }
  }
})

describe('switching the world', () => {
  it('the first answer from main is not a switch: nothing is refreshed, and it waits for no one', async () => {
    const waiting = whenWorldReady(); await applyWorld('void-plans', 'workspace'); await waiting
    expect(useWorld.getState()).toMatchObject({ world: 'void-plans', ready: true, epoch: 0, switching: false }); expect(useProfileStore.getState().profiles.map((p) => p.id)).toEqual(['a1'])
  })
  it('a real switch hides the native pages, reads the new lists together and swaps them in once, with the old selection cleared', async () => {
    await applyWorld('earth', 'workspace')
    await applyWorld('system', 'workspace')
    expect(order).toEqual(['setWorld', 'setWorld', 'hide', 'list', 'show'])
    expect(useProfileStore.getState().profiles.map((p) => p.id)).toEqual(['b1', 'sys-pr-01', 'sys-ob-01']); expect(useProfileStore.getState().activeProfileId).toBe('b1')
    expect(useDashboardStore.getState()).toMatchObject({ snapshot: { projects: ['new'] }, cosmicSelectedCardId: null, dashboardOpen: false })
    expect(usePeople.getState().people).toEqual([]); expect(useWorld.getState()).toMatchObject({ epoch: 1, switching: false, world: 'system' })
  })
  it('an empty list in the new world replaces the old one (nothing stale stays)', async () => {
    await applyWorld('earth', 'workspace'); list = []; await applyWorld('void-plans', 'workspace')
    expect(useProfileStore.getState()).toMatchObject({ profiles: [], activeProfileId: null })
  })
  it('the Slack workspaces are read only for profiles that can have any, not for the system’s profiles or Observers', async () => {
    await applyWorld('earth', 'workspace'); await applyWorld('system', 'workspace'); await new Promise((r) => setTimeout(r, 10))
    expect(listWorkspaces.mock.calls.map((c) => c[0])).toEqual(['b1'])
  })
  it('the same world and space again does nothing; when main says nothing changed there is no refresh', async () => {
    await applyWorld('earth', 'workspace'); await applyWorld('earth', 'workspace'); changed = false; await applyWorld('system', 'companies')
    expect(order.filter((x) => x === 'list')).toEqual([]); expect(useWorld.getState().epoch).toBe(0)
  })
})
