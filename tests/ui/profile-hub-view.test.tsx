// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ProfileHubView } from '../../src/renderer/src/components/hubs/ProfileHubView'
import type { DashboardProject, ProfileHub } from '../../src/shared/dashboard-contract'
import type { Profile } from '../../src/shared/types'

const emptyAppSession = {
  sessionStatus: 'signed-in' as const,
  availableWorkspaces: [],
  pinnedWorkspaces: []
}

const profile: Profile = {
  id: 'prof-1',
  displayName: 'ashutosh@example.com',
  customName: 'Ashutosh Lead',
  createdAt: '2026-01-01T00:00:00Z',
  avatarColor: 'var(--accent)',
  googleAuthStatus: 'signed-in',
  apps: { slack: emptyAppSession, teams: emptyAppSession, whatsapp: emptyAppSession }
}

const hub: ProfileHub = {
  id: 'hub-1',
  companyId: 'co-1',
  profileId: 'prof-1',
  name: 'Client Delivery Hub',
  cardIds: ['card-1'],
  allowCrossCardSharing: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z'
}

const makeProject = (id: string, name: string, profileId: string, clientName: string): DashboardProject => ({
  id,
  name,
  clientName,
  profileId,
  teamId: 'T1',
  appId: 'slack',
  tokenSource: 'oauth',
  monitors: [],
  createdAt: '2026-01-01T00:00:00Z'
})

const projects: DashboardProject[] = [
  makeProject('card-1', 'Alpha Retainer', 'prof-1', 'Acme Corp'),
  makeProject('card-2', 'Other Profile Card', 'prof-2', 'Beta LLC')
]

describe('ProfileHubView', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('renders semantic .ph-* layout, linked cards, and triggers onSelectProject & onClose', () => {
    const onClose = vi.fn()
    const onSelectProject = vi.fn()
    const { container } = render(
      <ProfileHubView
        hub={hub}
        profile={profile}
        projects={projects}
        onClose={onClose}
        onSelectProject={onSelectProject}
      />
    )

    expect(container.querySelector('.ph-view')).not.toBeNull()
    expect(screen.getByText('Client Delivery Hub')).toBeTruthy()
    expect(screen.getByText(/Ashutosh Lead/)).toBeTruthy()
    expect(screen.getByText('Alpha Retainer')).toBeTruthy()
    expect(screen.queryByText('Other Profile Card')).toBeNull()

    fireEvent.click(screen.getByText('Alpha Retainer'))
    expect(onSelectProject).toHaveBeenCalledWith('card-1')

    fireEvent.click(screen.getByRole('button', { name: 'Close Hub View' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('toggles cross-card sharing, switches active tab class, and handles quick chip + chat send', () => {
    vi.useFakeTimers()
    const onUpdateHubSharing = vi.fn()
    const { container } = render(
      <ProfileHubView
        hub={hub}
        profile={profile}
        projects={projects}
        onUpdateHubSharing={onUpdateHubSharing}
        onClose={vi.fn()}
      />
    )

    const chatTab = screen.getByRole('button', { name: 'Supervisor AI Chat' })
    const cardsTab = screen.getByRole('button', { name: 'Linked Cards (1)' })
    expect(chatTab.className).toContain('is-active')
    fireEvent.click(cardsTab)
    expect(cardsTab.className).toContain('is-active')
    expect(chatTab.className).not.toContain('is-active')

    const toggle = screen.getByRole('switch', { name: 'Allow Cross-Card Info Sharing' })
    expect(screen.getByText('Strict Isolated Partitions')).toBeTruthy()
    fireEvent.click(toggle)
    expect(onUpdateHubSharing).toHaveBeenCalledWith('hub-1', true)
    expect(screen.getByText('Context Shared with AI')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Audit milestones/ }))
    const input = screen.getByPlaceholderText('Ask Supervisor AI across all linked cards in this hub...')
    expect(input).toHaveProperty('value', 'Cross-check freelance milestones against scraped guidelines.')

    fireEvent.submit(input.closest('form')!)
    expect(container.querySelectorAll('.ph-msg-row.is-user')).toHaveLength(1)
    expect(container.querySelectorAll('.ph-bubble.is-user')).toHaveLength(1)

    act(() => {
      vi.advanceTimersByTime(700)
    })
    expect(screen.getByText(/Supervisor AI processed your request against 1 linked cards/)).toBeTruthy()
  })
})
