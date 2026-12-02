// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { CardTypePage } from '../../src/renderer/src/components/smart-ai/person/CardTypePage'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const freeCard: DashboardProject = {
  id: 'proj-free-1',
  level: 'L12',
  name: 'Client Beta',
  description: 'Slack + Teams API work',
  clientName: 'Beta LLC',
  profileId: 'vp-ashutosh-pr-content-1',
  companyId: 'vp-ashutosh-co-content',
  teamId: 't1',
  appId: 'slack',
  tokenSource: 'oauth',
  monitors: [],
  powers: { slack: { enabled: true, addedAt: '', status: 'added' } },
  cardType: 'freelance',
  createdAt: '2026-12-01T00:00:00Z'
}

describe('Freelancer page & CardQuickEditModal', () => {
  beforeEach(() => {
    useProfileStore.setState({ profiles: [{ id: 'vp-ashutosh-pr-content-1', displayName: 'Ashutosh' } as never] })
    useDashboardStore.setState({
      snapshot: { projects: [{ project: freeCard, unreadCount: 0, latestAtIso: null }] } as never,
      upsertProject: vi.fn(async (p) => {
        useDashboardStore.setState({ snapshot: { projects: [{ project: p as DashboardProject, unreadCount: 0, latestAtIso: null }] } as never })
      })
    })
  })

  it('shows MCP/Xomni-created Freelancer card on Freelancing Project page and edits name & description inline', async () => {
    render(<CardTypePage personId="vp-person-ashutosh" profileId="vp-ashutosh-pr-content-1" cardTypeId="freelance" />)
    expect(screen.getByText('Client Beta')).toBeTruthy()
    expect(screen.getByText('Slack + Teams API work')).toBeTruthy()

    fireEvent.click(screen.getByTestId('card-edit-proj-free-1'))
    fireEvent.change(screen.getByTestId('quick-edit-name'), { target: { value: 'Client Beta v2' } })
    fireEvent.change(screen.getByTestId('quick-edit-desc'), { target: { value: 'Updated deliverables & daily sync' } })
    fireEvent.click(screen.getByTestId('quick-edit-save'))

    await waitFor(() => expect(screen.getByText('Client Beta v2')).toBeTruthy())
    expect(screen.getByText('Updated deliverables & daily sync')).toBeTruthy()
  })
})
