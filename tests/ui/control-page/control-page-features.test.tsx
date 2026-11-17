// @vitest-environment jsdom
import { render, fireEvent, screen, cleanup, waitFor, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { PlatformControlSidebar } from '../../../src/renderer/src/platforms/components/PlatformControlSidebar'
import { useDashboardStore } from '../../../src/renderer/src/hooks/useDashboard'
import type { DashboardProject, ProjectSource } from '../../../src/shared/dashboard-contract'

vi.mock('../../../src/cards-collection/freelancer/renderer', () => ({
  ScrapeLogExplorer: (p: { projectId: string; sourceId: string }) => (
    <div data-testid="scrape-log-explorer">{`${p.projectId}:${p.sourceId}`}</div>
  )
}))

const project: DashboardProject = {
  id: 'proj-1',
  name: 'AgentWork Testing',
  clientName: 'Client Alpha',
  profileId: 'prof-1',
  teamId: 'TEAM_1',
  appId: 'slack',
  tokenSource: 'oauth',
  monitors: [],
  sources: [],
  createdAt: new Date().toISOString()
} as any

const makeSource = (platform: 'slack' | 'teams' | 'whatsapp'): ProjectSource =>
  ({
    id: `src-${platform}`,
    kind: 'browser',
    platform,
    profileId: 'prof-1',
    workspaceId: 'T12345',
    workspaceName: 'WS',
    enabled: true,
    channels: [
      { id: 'C001', name: 'general', enabled: true, agentRead: true, agentWrite: false, autoReply: false },
      { id: 'C002', name: 'random', enabled: false, agentRead: false, agentWrite: false, autoReply: false },
      { id: 'D001', name: 'alice', kind: 'dm', isDm: true, enabled: true },
      { id: 'P001', name: 'secret', isPrivate: true, enabled: true }
    ],
    role: 'ours',
    backfillDays: 7,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }) as any

describe('control page features (all platforms)', () => {
  const syncNow = vi.fn()
  const updateSource = vi.fn()
  const loadSnapshot = vi.fn()
  const discoverSourceChannels = vi.fn()

  beforeEach(() => {
    syncNow.mockReset().mockResolvedValue(undefined)
    updateSource.mockReset().mockResolvedValue({ ok: true })
    loadSnapshot.mockReset().mockResolvedValue(undefined)
    discoverSourceChannels
      .mockReset()
      .mockResolvedValue({ channels: [{ id: 'N1', name: 'new', enabled: true }] })
    useDashboardStore.setState({ syncNow, updateSource, loadSnapshot, discoverSourceChannels } as any)
  })
  afterEach(() => cleanup())

  const renderSidebar = (platform: 'slack' | 'teams' | 'whatsapp', extra: any = {}) => {
    const onClose = vi.fn()
    const onReauthenticate = vi.fn()
    const source = makeSource(platform)
    render(
      <PlatformControlSidebar
        open
        platform={platform}
        project={project}
        source={source}
        onClose={onClose}
        onReauthenticate={onReauthenticate}
        {...extra}
      />
    )
    return { onClose, onReauthenticate, source }
  }

  it('renders nothing when closed', () => {
    const { container } = render(
      <PlatformControlSidebar
        open={false}
        platform="slack"
        project={project}
        source={makeSource('slack')}
        onClose={vi.fn()}
        onReauthenticate={vi.fn()}
      />
    )
    expect(container.innerHTML).toBe('')
  })

  it.each([
    ['slack', 'Slack Workspace'],
    ['teams', 'Microsoft Teams'],
    ['whatsapp', 'WhatsApp Web']
  ] as const)('header for %s', (platform, title) => {
    const { onClose, onReauthenticate } = renderSidebar(platform)
    expect(screen.getAllByText(title).length).toBeGreaterThan(0)
    expect(screen.getByText('Connected')).toBeDefined()
    expect(screen.getByText('AgentWork Testing')).toBeDefined()
    expect(screen.getByLabelText(`${title} Control Sidebar`)).toBeDefined()
    expect(screen.getByTitle('Drag to resize control sidebar')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: /Close sidebar/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('Re-authenticate Workspace'))
    expect(onReauthenticate).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Refresh session tokens, SSO login, or cookies')).toBeDefined()
  })

  it('tabs exist and switch', () => {
    renderSidebar('slack')
    const channels = screen.getByRole('tab', { name: /Channels/i })
    const schedules = screen.getByRole('tab', { name: /Schedules & Scrape/i })
    const logs = screen.getByRole('tab', { name: /Audit Logs/i })
    expect(channels.getAttribute('aria-selected')).toBe('true')
    expect(within(channels).getByText('4')).toBeDefined()
    fireEvent.click(schedules)
    expect(schedules.getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('Automated Scraper')).toBeDefined()
    expect(screen.queryByText('#general')).toBeNull()
    fireEvent.click(logs)
    expect(screen.getByTestId('scrape-log-explorer').textContent).toBe('proj-1:src-slack')
    fireEvent.click(channels)
    expect(screen.getByText('#general')).toBeDefined()
  })

  it('channel rows, badges, search, four switches toggle', () => {
    renderSidebar('slack')
    expect(screen.getByText('#general')).toBeDefined()
    expect(screen.getByText('#alice')).toBeDefined()
    expect(screen.getByText('DM')).toBeDefined()
    expect(screen.getByText('Private')).toBeDefined()
    expect(screen.getAllByText('Public').length).toBe(2)
    expect(screen.getAllByTitle('Show in cosmic dashboard').length).toBe(4)
    expect(screen.getAllByTitle('Allow AI agent to read messages').length).toBe(4)
    expect(screen.getAllByTitle('Allow AI agent to write messages').length).toBe(4)
    expect(screen.getAllByTitle('Auto-reply to mentions in this channel').length).toBe(4)

    const box = (title: string, idx: number): HTMLInputElement =>
      within(screen.getAllByTitle(title)[idx]).getByRole('checkbox') as HTMLInputElement
    for (const [title, initial] of [
      ['Show in cosmic dashboard', true],
      ['Allow AI agent to read messages', true],
      ['Allow AI agent to write messages', false],
      ['Auto-reply to mentions in this channel', false]
    ] as const) {
      expect(box(title, 0).checked).toBe(initial)
      fireEvent.click(box(title, 0))
      expect(box(title, 0).checked).toBe(!initial)
    }

    const search = screen.getByPlaceholderText('Filter channels or DMs...')
    fireEvent.change(search, { target: { value: 'rand' } })
    expect(screen.queryByText('#general')).toBeNull()
    expect(screen.getByText('#random')).toBeDefined()
    fireEvent.change(search, { target: { value: 'zzz' } })
    expect(screen.getByText('No channels matching filter')).toBeDefined()
  })

  it('bulk toggles select all visible', () => {
    renderSidebar('slack')
    const dash = (i: number): HTMLInputElement =>
      within(screen.getAllByTitle('Show in cosmic dashboard')[i]).getByRole('checkbox') as HTMLInputElement
    expect(dash(1).checked).toBe(false)
    fireEvent.click(screen.getByText('Dash'))
    expect(dash(1).checked).toBe(true)
    fireEvent.click(screen.getByText('Dash'))
    expect(dash(0).checked).toBe(false)
    fireEvent.click(screen.getByText('Read'))
    fireEvent.click(screen.getByText('Write'))
    fireEvent.click(screen.getByText('Auto'))
    expect(
      (within(screen.getAllByTitle('Allow AI agent to write messages')[0]).getByRole('checkbox') as HTMLInputElement)
        .checked
    ).toBe(true)
  })

  it('scan calls discoverSourceChannels and shows feedback', async () => {
    renderSidebar('teams')
    fireEvent.click(screen.getByTitle('Scan workspace for new channels'))
    await waitFor(() =>
      expect(discoverSourceChannels).toHaveBeenCalledWith({ projectId: 'proj-1', sourceId: 'src-teams' })
    )
    await screen.findByText(/Discovered 1 channels\./)
    expect(screen.getByText('#new')).toBeDefined()
  })

  it('scan error shows error banner', async () => {
    discoverSourceChannels.mockRejectedValueOnce(new Error('boom'))
    renderSidebar('slack')
    fireEvent.click(screen.getByTitle('Scan workspace for new channels'))
    await screen.findByText(/boom/)
  })

  it('save calls updateSource with the right patch', async () => {
    const onSaved = vi.fn()
    renderSidebar('whatsapp', { onSaved })
    fireEvent.click(
      within(screen.getAllByTitle('Allow AI agent to write messages')[0]).getByRole('checkbox')
    )
    fireEvent.click(screen.getByText(/Save Permissions \(3 Dash · 3 Read · 1 Write\)/))
    await waitFor(() => expect(updateSource).toHaveBeenCalledTimes(1))
    const arg = updateSource.mock.calls[0][0]
    expect(arg.projectId).toBe('proj-1')
    expect(arg.sourceId).toBe('src-whatsapp')
    expect(arg.patch.selectionMode).toBe('include')
    expect(typeof arg.patch.channelsReviewedAt).toBe('string')
    expect(arg.patch.channels[0]).toMatchObject({
      id: 'C001',
      enabled: true,
      agentRead: true,
      agentWrite: true,
      autoReply: false
    })
    expect(arg.patch.channels[1]).toMatchObject({ id: 'C002', enabled: false, agentRead: false })
    await waitFor(() => expect(loadSnapshot).toHaveBeenCalled())
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))
    await screen.findByText(/Channel permissions saved successfully\./)
  })

  it('schedules: interval options, engine options, saving, sync now', async () => {
    renderSidebar('slack')
    fireEvent.click(screen.getByRole('tab', { name: /Schedules & Scrape/i }))
    const [interval, engine] = screen.getAllByRole('combobox') as HTMLSelectElement[]
    expect(Array.from(interval.options).map((o) => o.value)).toEqual(['1', '5', '15', '30', '60', '360'])
    expect(Array.from(engine.options).map((o) => o.value)).toEqual(['direct_api', 'browser'])
    expect(screen.getByText('Direct API (Token)')).toBeDefined()
    expect(screen.getByText('Browser Webview (Session)')).toBeDefined()
    expect(interval.value).toBe('15')
    expect(screen.getByText('Enabled')).toBeDefined()

    fireEvent.change(interval, { target: { value: '60' } })
    await waitFor(() =>
      expect(updateSource).toHaveBeenLastCalledWith({
        projectId: 'proj-1',
        sourceId: 'src-slack',
        patch: { scheduleEnabled: true, scheduleIntervalMinutes: 60, engineMode: 'direct_api' }
      })
    )
    await screen.findByText(/Schedule updated\./)
    fireEvent.change(engine, { target: { value: 'browser' } })
    await waitFor(() =>
      expect(updateSource).toHaveBeenLastCalledWith({
        projectId: 'proj-1',
        sourceId: 'src-slack',
        patch: { scheduleEnabled: true, scheduleIntervalMinutes: 60, engineMode: 'browser' }
      })
    )
    fireEvent.click(screen.getByRole('checkbox'))
    await waitFor(() =>
      expect(updateSource).toHaveBeenLastCalledWith({
        projectId: 'proj-1',
        sourceId: 'src-slack',
        patch: { scheduleEnabled: false, scheduleIntervalMinutes: 60, engineMode: 'browser' }
      })
    )
    await screen.findByText('Disabled')

    fireEvent.click(screen.getByText('⚡ Trigger Immediate Scrape'))
    await waitFor(() => expect(syncNow).toHaveBeenCalledWith('proj-1'))
    await screen.findByText(/Sync initiated\./)
  })

  it('drag handle resizes within bounds', () => {
    renderSidebar('slack')
    const aside = screen.getByLabelText('Slack Workspace Control Sidebar') as HTMLElement
    expect(aside.style.width).toBe('360px')
    fireEvent.mouseDown(screen.getByTitle('Drag to resize control sidebar'), { clientX: 500 })
    expect(document.body.classList.contains('is-resizing-sidebar')).toBe(true)
    fireEvent.mouseMove(window, { clientX: 400 })
    expect(aside.style.width).toBe('460px')
    fireEvent.mouseMove(window, { clientX: -1000 })
    expect(aside.style.width).toBe('650px')
    fireEvent.mouseUp(window)
    expect(document.body.classList.contains('is-resizing-sidebar')).toBe(false)
  })
})
