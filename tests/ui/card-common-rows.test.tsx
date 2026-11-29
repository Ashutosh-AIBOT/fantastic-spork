// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlanetCardRows } from '../../src/renderer/src/components/planet-card/PlanetCardRows'
import { ProfileCardRows } from '../../src/renderer/src/components/profile-card'
import { PlaceCardRows } from '../../src/renderer/src/components/place-card'
import { IdentityCardRows } from '../../src/renderer/src/components/identity-card'
import { ProjectCardRows } from '../../src/renderer/src/components/project-card'
import { useCelestialStore } from '../../src/renderer/src/lib/celestial-store'
import { useCosmos } from '../../src/renderer/src/lib/cosmos'
import { HOME_PATH } from '../../src/shared/cosmos'
import { useChildPreview } from '../../src/renderer/src/components/smart-ai/card-common/ChildCardPage'
import { useProfileStore } from '../../src/renderer/src/hooks/useProfiles'
import { CardCommonPage } from '../../src/renderer/src/components/smart-ai'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { installFakeApi } from '../contract/fake-api'
import type { SystemJob } from '../../src/shared/schedules'

const seg = (level: string, id: string, name = id) => ({ level: level as never, id, name })
const EARTH_PATH = [seg('L1', 'L1:the-void', 'The Void'), seg('L2', 'L2:v1', 'Void 01'), seg('L3', 'L3:mw'), seg('L4', 'L4:o'), seg('L5', 'L5:sol'), seg('L6', 'L6:earth', 'Earth')]
const pending = (id: string, personId: string) => ({ id, tool: 'delete_repo', title: `Delete for ${personId}`, args: {}, personId, caller: 'mcp:hermes', requestedAt: '2026-11-27T08:00:00Z', expiresAt: '2026-11-28T08:00:00Z' })
const job = (id: SystemJob['id'], scope: SystemJob['scope']): SystemJob => ({ id, title: id, cadenceText: 'every day', scope, nextRun: null, lastRun: null, lastOutcome: 'never' })

type Api = { collections: Record<string, unknown> }
const api = (): Api => (window as unknown as { api: Api }).api

beforeEach(() => {
  installFakeApi()
  api().collections.cardControlApprovals = vi.fn(async () => ({ ok: true, value: { pending: [pending('a1', 'vp-person-ashutosh'), pending('a2', 'vp-person-thiago')], history: [] } }))
  api().collections.schedulesSystem = vi.fn(async () => ({ ok: true, value: [job('morning-routine', 'laptop'), job('clock-check', 'all-cards')] }))
  api().collections.schedulesList = vi.fn(async () => ({ ok: true, value: [] }))
  useSpecialCardUi.setState({ activeTab: 'dashboard' })
})
afterEach(cleanup)

describe('P13: every card has Permissions, Schedules & checks and Logs, in the Profile Home order', () => {
  it('L6 sidebar: START keeps its rows and gains Permissions + Schedules after About; Logs is the last group', async () => {
    useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth', path: EARTH_PATH } })
    render(<PlanetCardRows />)
    const rowIds = Array.from(document.querySelectorAll('[data-testid^="planet-row-"]')).map((b) => b.getAttribute('data-testid'))
    expect(rowIds.slice(0, 6)).toEqual(['planet-row-dashboard', 'planet-row-about', 'planet-row-knowledge', 'planet-row-permissions', 'planet-row-schedules', 'planet-row-growth'])
    expect(rowIds.filter((r) => !r?.includes('-row-mirror-')).at(-1)).toBe('planet-row-logs'); expect(rowIds.slice(-2)).toEqual(['planet-row-mirror-today', 'planet-row-mirror-history']) // Logs closes the scrolling list; Orbit Mirror is pinned last
    fireEvent.click(screen.getByTestId('planet-row-schedules'))
    expect(useSpecialCardUi.getState().activeTab).toBe('card-schedules')
    // Earth cannot place another person's request in its scope: no badge.
    await act(async () => { await Promise.resolve() })
    expect(screen.queryByTestId('planet-row-permissions-badge')).toBeNull()
  })

  it('The Void shows a red count of every pending request', async () => {
    useCurrentCard.setState({ ctx: { cardId: 'L1:the-void', level: 'L1', label: 'The Void', path: [EARTH_PATH[0]!] } })
    render(<PlanetCardRows />)
    await act(async () => { await Promise.resolve() })
    expect((await screen.findByTestId('planet-row-permissions-badge')).textContent).toBe('2')
  })

  it('Permissions on a person\'s Identity shows only that person\'s requests', async () => {
    useCurrentCard.setState({ ctx: { cardId: 'L8:vp-person-ashutosh', level: 'L8', label: 'Ashutosh' } })
    render(<CardCommonPage tab="card-permissions" />)
    expect(await screen.findByTestId('approval-a1')).toBeTruthy()
    expect(screen.queryByTestId('approval-a2')).toBeNull()
  })

  it('Logs: own log by default; "include the cards inside it" reads by this card\'s path only', async () => {
    useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth', path: EARTH_PATH } })
    const read = vi.fn(async () => ({ ok: true, value: [] })); const combined = vi.fn(async () => ({ ok: true, value: [] }))
    api().collections.activityRead = read; api().collections.activityCombined = combined
    render(<CardCommonPage tab="card-logs" />)
    await act(async () => { await Promise.resolve() })
    expect(read).toHaveBeenCalledWith(expect.objectContaining({ cardId: 'L6:earth' }))
    fireEvent.click(screen.getByTestId('logs-include-children'))
    await act(async () => { await Promise.resolve() })
    expect(combined).toHaveBeenCalledWith(expect.objectContaining({ scope: EARTH_PATH.map((p) => ({ level: p.level, id: p.id })) }))
  })

  it('Schedules: a planet shows only jobs that touch every card; Profile Home also the laptop jobs', async () => {
    useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth', path: EARTH_PATH } })
    const { unmount } = render(<CardCommonPage tab="card-schedules" />)
    fireEvent.click(await screen.findByTestId('schedules-tab-system'))
    expect(await screen.findByTestId('system-job-clock-check')).toBeTruthy()
    expect(screen.queryByTestId('system-job-morning-routine')).toBeNull()
    unmount()
    useCurrentCard.setState({ ctx: { cardId: 'vp-ashutosh-card-profilehome', level: 'L11', label: 'Profile Home' } })
    render(<CardCommonPage tab="card-schedules" />)
    fireEvent.click(await screen.findByTestId('schedules-tab-system'))
    expect(await screen.findByTestId('system-job-morning-routine')).toBeTruthy()
  })

  it('P17 badges only when something needs you: a failed job on Schedules, today\'s errors on Logs', async () => {
    useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth', path: EARTH_PATH } })
    api().collections.schedulesSystem = vi.fn(async () => ({ ok: true, value: [{ ...job('clock-check', 'all-cards'), lastOutcome: 'error' }, { ...job('activity-purge', 'all-cards'), lastOutcome: 'ok' }, { ...job('morning-routine', 'laptop'), lastOutcome: 'error' }] }))
    api().collections.activityRead = vi.fn(async () => ({ ok: true, value: [{ t: 1, kind: 'error' }, { t: 2, kind: 'error' }] }))
    render(<PlanetCardRows />)
    expect((await screen.findByTestId('planet-row-schedules-badge')).textContent).toBe('1') // the laptop job is not on a planet
    expect((await screen.findByTestId('planet-row-logs-badge')).textContent).toBe('2')
    cleanup()
    api().collections.schedulesSystem = vi.fn(async () => ({ ok: true, value: [job('clock-check', 'all-cards')] }))
    api().collections.activityRead = vi.fn(async () => ({ ok: true, value: [] }))
    render(<PlanetCardRows />)
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    expect(screen.queryByTestId('planet-row-schedules-badge')).toBeNull()
    expect(screen.queryByTestId('planet-row-logs-badge')).toBeNull()
  })

  it('Profile card: the Profile Home row shows Profile Home inside the card, with its own id, until "Open this card"', () => {
    useProfileStore.setState({ profiles: [{ id: 'p1', customName: 'Main' } as never], activeProfileId: 'p1' })
    useCurrentCard.setState({ ctx: { cardId: 'L10:p1', level: 'L10', label: 'Main' } })
    render(<ProfileCardRows />)
    fireEvent.click(screen.getByTestId('profile-card-row-home'))
    expect(useSpecialCardUi.getState().activeTab).toBe('card-child')
    expect(useChildPreview.getState().child).toMatchObject({ cardId: 'profile-home-p1', level: 'L11', name: 'Profile Home' })
  })

  const groupTitles = (): string[] => Array.from(document.querySelectorAll('[data-testid^="level-group-"]')).map((b) => (b.textContent ?? '').replace(/[▾▸]/g, '').trim())

  it('L7 Place: OUR SCOPE is only its identities; the other places (siblings) and Create place are not here', () => {
    useSpecialCardUi.setState({ activeKind: 'place', placeId: 'people', activeTab: 'overview' })
    useCurrentCard.setState({ ctx: { cardId: 'L7:people', level: 'L7', label: 'Earthly Being' } })
    render(<PlaceCardRows />)
    expect(groupTitles().map((t) => t.split(' ')[0])).toEqual(['Start', 'Smart', 'Our', '📑', '🧠', '🕸️', '🧪', '🧰', 'Keys', 'Logs', '🪞'])
    expect(document.querySelector('[data-testid^="place-switch-"]')).toBeNull()
    expect(screen.queryByText('+ Create place')).toBeNull()
  })

  it('L6 Earth: OUR SCOPE holds its places (built-in and created) and Create place, and no Identities row', () => {
    useCosmos.setState({ path: HOME_PATH })
    useCelestialStore.setState({ entities: [{ id: 'my-place', level: 'L7', name: 'My Place', icon: '🏕️', parentId: 'earth' }] as never })
    useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth', path: EARTH_PATH } })
    render(<PlanetCardRows />)
    expect(screen.getByTestId('planet-custom-place-my-place')).toBeTruthy()
    expect(screen.getByTestId('planet-create-place')).toBeTruthy()
    expect(screen.queryByTestId('planet-row-identities')).toBeNull()
    fireEvent.click(screen.getByTestId('planet-custom-place-my-place'))
    expect(useSpecialCardUi.getState().activeTab).toBe('card-child')
    useCelestialStore.setState({ entities: [] })
  })

  it('L8 Identity: START has no Home row that skips to Profile Home', () => {
    useSpecialCardUi.setState({ activeKind: 'identity', activeTab: 'overview' })
    useCurrentCard.setState({ ctx: { cardId: 'L8:u1', level: 'L8', label: 'Ashutosh' } })
    render(<IdentityCardRows />)
    expect(screen.queryByTestId('identity-row-home')).toBeNull()
    expect(groupTitles()[0]).toBe('Start')
  })

  it('L12 Project card: START, SMART AI, OUR SCOPE · Websites & apps, Keys & access, Logs — the same order as every card', () => {
    useCurrentCard.setState({ ctx: { cardId: 'proj-1', level: 'L12', label: 'Client work' } })
    const picked: string[] = []
    render(<ProjectCardRows projectId="proj-1" selected active="dashboard" onSelect={(_, t) => picked.push(t)} scope={[{ id: 'slack', icon: '💬', label: 'Slack', tab: 'slack' }]} />)
    expect(groupTitles()).toEqual(['Start', 'Smart AI', 'Our Scope · Websites & apps (1)', '📑 Report Centre', '🧠 Knowledge Desk', '🕸️ Scraper Controller', '🧪 Xomni Workspace', '🧰 Toolbox', 'Keys & access', 'Logs', '🪞 Orbit Mirror'])
    for (const id of ['dashboard', 'about', 'permissions', 'schedules', 'xomni', 'openclaw', 'mcp', 'slack', 'keys', 'logs']) fireEvent.click(screen.getByTestId(id === 'slack' ? 'project-scope-slack' : `project-row-${id}`))
    expect(picked).toEqual(['dashboard', 'about', 'card-permissions', 'card-schedules', 'xomni', 'c:preset:openclaw', 'card-mcp', 'slack', 'card-keys', 'card-logs'])
  })
})
