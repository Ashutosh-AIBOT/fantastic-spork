// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useWorkspaceContent } from '../../src/cards-collection/freelancer/renderer/workspace-content/use-workspace-content'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'

const slackSource = (reviewed: boolean) => ({
  id: 'src-slack-1', kind: 'browser', platform: 'slack', profileId: 'p1', workspaceId: 'T123', workspaceName: 'Acme', channels: [], role: 'client', enabled: true,
  backfillDays: 7, status: 'connected', selectionMode: 'include', createdAt: '', updatedAt: '', ...(reviewed ? { channelsReviewedAt: '2026-11-18T00:00:00Z' } : {})
})
const project = (reviewed: boolean) => ({ id: 'proj-1', name: 'Card', clientName: 'Card', profileId: 'p1', teamId: 'T123', teamName: 'Acme', appId: 'slack', tokenSource: 'oauth', monitors: [], sources: [slackSource(reviewed)], createdAt: '' })

function setup(reviewed: boolean) {
  const proj = project(reviewed)
  useDashboardStore.setState({ snapshot: { projects: [{ project: proj }], manualTokens: [], syncIntervalSeconds: 300 }, loadSnapshot: vi.fn(async () => undefined) } as never)
  useProfileStore.setState({ profiles: [{ id: 'p1', displayName: 'P', apps: {} }] } as never)
  ;(window as unknown as { api: unknown }).api = {
    profiles: { startCardAppLogin: vi.fn(async () => undefined), clearCardSlackEmbed: vi.fn() },
    dashboard: { checkCardAuth: vi.fn(async () => true) }
  }
  const args = { view: { centre: null, leftSidebar: null, rightSidebar: null, identity: null }, summary: {}, project: proj, snapshot: null, nav: { selection: null, openGroup: 'settings' }, channels: [], syncing: false, onSync: vi.fn(), onOpenSettings: vi.fn(), onSelect: vi.fn() }
  return renderHook(() => useWorkspaceContent(args as never))
}

beforeEach(() => vi.restoreAllMocks())

describe('After the Slack login', () => {
  it('opens the Slack control page for a source whose channels were never reviewed, and no picker exists', async () => {
    const { result } = setup(false)
    await act(async () => { await result.current.handleStartCardAppLogin('proj-1', 'p1', 'slack') })
    expect(result.current.controlSource?.id).toBe('src-slack-1')
    expect(result.current).not.toHaveProperty('channelPickerElement')
  })
  it('opens nothing when the channels were already reviewed', async () => {
    const { result } = setup(true)
    await act(async () => { await result.current.handleStartCardAppLogin('proj-1', 'p1', 'slack') })
    expect(result.current.controlSource).toBeNull()
  })
})
