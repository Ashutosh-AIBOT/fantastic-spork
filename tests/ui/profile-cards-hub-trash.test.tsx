// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ProfileCardsHubPage } from '../../src/renderer/src/components/smart-ai/person/ProfileCardsHubPage'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { markCardTrashed } from '../../src/shared/card-trash'
import type { DashboardProject, DashboardProjectSnapshot } from '../../src/shared/dashboard-contract'

const makeSnap = (project: DashboardProject): DashboardProjectSnapshot =>
  ({
    project,
    channelCount: 0,
    totalMessages: 0,
    lastSyncAt: null,
    syncState: 'idle'
  }) as unknown as DashboardProjectSnapshot

describe('ProfileCardsHubPage Trash & Restore UI', () => {
  const upsertProject = vi.fn(async () => undefined)
  const deleteProject = vi.fn(async () => undefined)

  beforeEach(() => {
    upsertProject.mockClear()
    deleteProject.mockClear()
    useProfileStore.setState({
      profiles: [{ id: 'p1', displayName: 'Ashutosh', companyId: 'vp-ashutosh-co', createdAt: '' }] as never[]
    })
    const active: DashboardProject = {
      id: 'card-active', name: 'Client A', clientName: 'Acme', profileId: 'p1',
      companyId: 'vp-ashutosh-co', teamId: 't1', appId: 'slack', tokenSource: 'oauth',
      monitors: [], cardType: 'freelance', workflowStatus: 'active', createdAt: '2026-11-20T00:00:00Z'
    } as DashboardProject
    const trashed = markCardTrashed(
      {
        id: 'card-trashed', name: 'Old Client', clientName: 'Beta', profileId: 'p1',
        companyId: 'vp-ashutosh-co', teamId: 't1', appId: 'slack', tokenSource: 'oauth',
        monitors: [], cardType: 'freelance', workflowStatus: 'active', createdAt: '2026-11-10T00:00:00Z'
      } as DashboardProject,
      'xomni'
    )
    useDashboardStore.setState({
      snapshot: { projects: [makeSnap(active), makeSnap(trashed)], manualTokens: [], globalConfig: {} } as never,
      upsertProject: upsertProject as never,
      deleteProject: deleteProject as never
    })
  })

  afterEach(() => { cleanup() })

  it('moves active cards to 7-day trash, shows Trash countdown, and allows Restore or Delete Forever', async () => {
    render(<ProfileCardsHubPage personId="vp-person-ashutosh" profileId="p1" />)

    expect(screen.getByTestId('hub-tab-trash').textContent).toContain('Trash (1)')
    expect(screen.getByTestId('hub-trash-banner').textContent).toContain('1 deleted card')

    await act(async () => { fireEvent.click(screen.getByTestId('card-trash-card-active')) })
    expect(upsertProject).toHaveBeenCalledWith(expect.objectContaining({ id: 'card-active', workflowStatus: 'removed', deletedBy: 'user' }))

    fireEvent.click(screen.getByTestId('hub-tab-trash'))
    expect(screen.getByTestId('trashed-card-item-card-trashed')).toBeTruthy()
    expect(screen.getByTestId('trashed-days-left-card-trashed').textContent).toContain('7d left')

    await act(async () => { fireEvent.click(screen.getByTestId('trash-restore-card-trashed')) })
    expect(upsertProject).toHaveBeenCalledWith(expect.objectContaining({ id: 'card-trashed', workflowStatus: 'active', deletedAt: undefined, purgeAt: undefined }))

    fireEvent.click(screen.getByTestId('trash-delete-forever-card-trashed'))
    await act(async () => { fireEvent.click(screen.getByTestId('trash-confirm-delete-card-trashed')) })
    expect(deleteProject).toHaveBeenCalledWith('card-trashed')
  })
})
