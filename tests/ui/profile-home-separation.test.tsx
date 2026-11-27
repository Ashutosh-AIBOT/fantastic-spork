// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useChildPreview } from '../../src/renderer/src/components/smart-ai/card-common/ChildCardPage'
import { SmartAiRows } from '../../src/renderer/src/components/smart-ai/SmartAiRows'
import { isProfileHomeId, profileHomeIdForProfile } from '../../src/shared/profile-home'
import { SYSTEM_CONTROLLED_ID, VOID_PLANS_CARDS, VOID_PLANS_PROFILES, VOID_PLANS_SEED_PEOPLE, VOID_PLANS_WORKSPACES } from '../../src/voidsplan'
import { ASHUTOSH_CLONES_WORKSPACE } from '../../src/voidsplan/structure'
import { useObservatory } from '../../src/renderer/src/lib/cosmos'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'
import { openProfileHomeForProfile } from '../../src/renderer/src/lib/profile-home-open'
import { cardCountsByType, cardsOfType } from '../../src/renderer/src/components/smart-ai/person/way-cards'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

describe('Profile Home separation & Void Plans System-Controlled / Ashutosh Clones', () => {
  it('recognizes both per-profile and legacy Void Plans Profile Home IDs', () => {
    const id = profileHomeIdForProfile('prof-earth-1')
    expect(id).toBe('profile-home-prof-earth-1')
    expect(isProfileHomeId(id)).toBe(true)
    expect(isProfileHomeId('vp-ashutosh-card-profilehome')).toBe(true)
    expect(isProfileHomeId('proj-1')).toBe(false)
  })

  it('opens a profile own Profile Home card without switching from Earthly Being to Void Plans', async () => {
    useObservatory.getState().setView('people')
    useDashboardStore.setState({
      snapshot: {
        projects: [
          {
            project: {
              id: 'profile-home-prof-1',
              name: 'Profile Home',
              clientName: 'User One',
              profileId: 'prof-1',
              companyId: 'co-1',
              teamId: 't1',
              appId: 'slack',
              tokenSource: 'oauth',
              monitors: [],
              cardType: 'smart_ai',
              createdAt: ''
            }
          } as never
        ],
        pinnedOrder: [],
        syncStatus: {} as never
      } as never
    })
    await openProfileHomeForProfile({ id: 'prof-1', displayName: 'User One', companyId: 'co-1' })
    expect(useObservatory.getState().view).toBe('people')
    expect(useDashboardStore.getState().cosmicSelectedCardId).toBe('profile-home-prof-1')
    expect(useDashboardStore.getState().basicActiveTab).toBe('dashboard')
  })

  it('filters Ways to earn cards strictly by profileId when provided', () => {
    const projects: DashboardProject[] = [
      { id: 'c1', name: 'Card 1', clientName: 'A', profileId: 'p1', teamId: 't', appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'content_creation', createdAt: '' },
      { id: 'c2', name: 'Card 2', clientName: 'B', profileId: 'p2', teamId: 't', appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'content_creation', createdAt: '' },
      { id: 'c3', name: 'Home', clientName: 'A', profileId: 'p1', teamId: 't', appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'smart_ai', createdAt: '' }
    ]
    expect(cardsOfType(projects, 'ashutosh', 'content_creation', 'p1').map((c) => c.id)).toEqual(['c1'])
    expect(cardCountsByType(projects, 'ashutosh', 'p1').get('content_creation')).toBe(1)
  })

  it('seeds System-Controlled identity and Ashutosh Clones workspace with 7 profiles in Void Plans', () => {
    expect(VOID_PLANS_SEED_PEOPLE[0]?.id).toBe(SYSTEM_CONTROLLED_ID)
    expect(VOID_PLANS_SEED_PEOPLE[0]?.name).toBe('System-Controlled')
    expect(VOID_PLANS_WORKSPACES.some((w) => w.id === ASHUTOSH_CLONES_WORKSPACE.id && w.plainName === 'Ashutosh Clones')).toBe(true)
    const cloneProfiles = VOID_PLANS_PROFILES.filter((p) => p.companyId === ASHUTOSH_CLONES_WORKSPACE.id)
    expect(cloneProfiles).toHaveLength(7)
    for (const p of cloneProfiles) {
      expect(VOID_PLANS_CARDS.some((c) => c.profileId === p.id && c.cardType === 'smart_ai')).toBe(true)
      expect(VOID_PLANS_CARDS.some((c) => c.profileId === p.id && c.cardType === 'content_creation')).toBe(true)
    }
  })

  it('renders OUR SCOPE (its project cards) right after Smart AI, then Individual Profile cards, inside Profile Home sidebar', () => {
    useDashboardStore.setState({
      snapshot: {
        projects: [
          {
            project: {
              id: 'profile-home-prof-1',
              name: 'Profile Home',
              clientName: 'User One',
              profileId: 'prof-1',
              companyId: 'co-1',
              teamId: 't1',
              appId: 'slack',
              tokenSource: 'oauth',
              monitors: [],
              cardType: 'smart_ai',
              createdAt: ''
            }
          },
          {
            project: {
              id: 'proj-content-1',
              name: 'Content Card 01',
              clientName: 'Client A',
              profileId: 'prof-1',
              companyId: 'co-1',
              teamId: 't2',
              appId: 'slack',
              tokenSource: 'oauth',
              monitors: [],
              cardType: 'content_creation',
              createdAt: ''
            }
          }
        ] as never,
        pinnedOrder: [],
        syncStatus: {} as never
      } as never
    })
    render(<SmartAiRows projectId="profile-home-prof-1" selected active="dashboard" onSelect={vi.fn()} />)
    const groups = Array.from(document.querySelectorAll('[data-testid^="smart-group-"]')).map((b) => b.getAttribute('data-testid'))
    expect(groups.slice(0, 4)).toEqual(['smart-group-start', 'smart-group-smart-ai', 'smart-group-our-scope-project-cards-l12', 'smart-group-life'])
    expect(screen.getByTestId('smart-group-our-scope-project-cards-l12').textContent).toContain('Our Scope · Project Cards (L12) (1)')
    expect(screen.getByTestId('smart-group-individual-profile-cards')).toBeTruthy()
    expect(screen.queryByTestId('smart-group-ways-to-earn')).toBeNull()
    expect(screen.getByTestId('smart-row-profile-cards-hub').textContent).toContain('All Profile Cards')
    expect(screen.getByTestId('smart-hub-card-proj-content-1').textContent).toContain('Content Card 01')
  })
  it('a project card in Profile Home\'s OUR SCOPE is shown inside Profile Home first, like every card\'s children', () => {
    cleanup()
    const picked: string[] = []
    useDashboardStore.setState({ snapshot: { projects: [{ project: { id: 'proj-x', name: 'X card', profileId: 'prof-1', cardType: 'freelance' } }, { project: { id: 'profile-home-prof-1', name: 'Profile Home', profileId: 'prof-1', cardType: 'smart_ai' } }] as never, pinnedOrder: [], syncStatus: {} as never } as never })
    render(<SmartAiRows projectId="profile-home-prof-1" selected active="dashboard" onSelect={(_, k) => picked.push(k)} />)
    fireEvent.click(screen.getByTestId('smart-hub-card-proj-x'))
    expect(picked).toEqual(['smart:card-child'])
    expect(useChildPreview.getState().child).toMatchObject({ cardId: 'proj-x', level: 'L12' })
  })
})
