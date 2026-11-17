// @vitest-environment jsdom
// Pins every feature of the Slack control page (modal). Must stay green before and after it moves into the Slack suite.
import { render, fireEvent, screen, cleanup, waitFor, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { PlatformControlModal } from '../../../src/renderer/src/platforms/components/PlatformControlModal'
import { useDashboardStore } from '../../../src/renderer/src/hooks/useDashboard'
import type { DashboardProject, ProjectSource } from '../../../src/shared/dashboard-contract'

vi.mock('../../../src/cards-collection/freelancer/renderer/RunLogsModal', async (orig) => ({
  ...(await orig<object>()),
  ScrapeLogExplorer: (p: { projectId: string; projectName: string; sourceId: string; platform: string }) => (
    <div data-testid="scrape-log-explorer">{`${p.projectId}|${p.projectName}|${p.sourceId}|${p.platform}`}</div>
  )
}))

const project = { id: 'proj-1', name: 'Acme', clientName: 'C', profileId: 'prof-1', teamId: 'T1', appId: 'slack', tokenSource: 'oauth', monitors: [], sources: [], createdAt: '2026-01-01' } as unknown as DashboardProject
const source = {
  id: 'src-1', kind: 'browser', platform: 'slack', profileId: 'prof-1', workspaceId: 'T12345', workspaceName: 'WS Name', enabled: true,
  scheduleEnabled: true, scheduleIntervalMinutes: 5, engineMode: 'direct_api', selectionMode: 'include',
  channels: [
    { id: 'C1', name: 'general', topic: 'all hands', enabled: true, agentRead: true, agentWrite: false, autoReply: false },
    { id: 'P1', name: 'secret', isPrivate: true, enabled: false },
    { id: 'D1', name: 'alice', isDm: true, kind: 'dm', enabled: true, agentWrite: true, autoReply: true }
  ]
} as unknown as ProjectSource

const syncNow = vi.fn().mockResolvedValue(true)
const updateSource = vi.fn().mockResolvedValue(undefined)
const loadSnapshot = vi.fn().mockResolvedValue(undefined)
const discover = vi.fn()
const onClose = vi.fn()
const onSaved = vi.fn()

const mount = (open = true) => render(<PlatformControlModal open={open} project={project} source={source} onClose={onClose} onSaved={onSaved} />)
const loaded = async () => { await waitFor(() => expect(screen.queryByText(/Reading workspace channel list/)).toBeNull()) }
const rowOf = (name: string) => screen.getByText(name).closest('div[style*="grid"]') as HTMLElement
const boxes = (name: string) => within(rowOf(name)).getAllByRole('checkbox')

beforeEach(() => {
  vi.clearAllMocks()
  discover.mockResolvedValue({ channels: [] })
  useDashboardStore.setState({ syncNow, updateSource, loadSnapshot } as never)
  window.api = { dashboard: { discoverSourceChannels: discover, getScrapeRuns: vi.fn().mockResolvedValue([]), getRunLogs: vi.fn().mockResolvedValue([]) } } as never
})
afterEach(() => cleanup())

describe('Slack control page features', () => {
  it('renders nothing when closed and closes by backdrop, close button, not by panel click', async () => {
    const { container, unmount } = mount(false)
    expect(container.innerHTML).toBe('')
    unmount()
    mount()
    await loaded()
    fireEvent.click(screen.getByRole('dialog'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('✕ Close'))
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('dialog').parentElement as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('header shows title, subtitle, dialog aria and the scrape-now action', async () => {
    mount()
    await loaded()
    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('Workspace Control')
    expect(screen.getByRole('dialog').getAttribute('aria-modal')).toBe('true')
    expect(screen.getByText('Workspace Control · WS Name')).toBeTruthy()
    expect(screen.getByText(/Channel discovery & selection/)).toBeTruthy()
    fireEvent.click(screen.getByText('▶ Scrape Now'))
    expect(screen.getByText('Scraping initiated across selected channels…')).toBeTruthy()
    await waitFor(() => expect(screen.getByText('Scrape finished. Dashboard updated!')).toBeTruthy())
    expect(syncNow).toHaveBeenCalledWith('proj-1')
    expect(loadSnapshot).toHaveBeenCalled()
  })

  it('scrape failure shows the error message', async () => {
    syncNow.mockRejectedValueOnce(new Error('boom'))
    mount()
    await loaded()
    fireEvent.click(screen.getByText('▶ Scrape Now'))
    await waitFor(() => expect(screen.getByText('boom')).toBeTruthy())
  })

  it('nav shows three tabs with counters, schedule badge and engine switch', async () => {
    mount()
    await loaded()
    expect(screen.getByText('Control Options')).toBeTruthy()
    expect(screen.getByText('Select Channels')).toBeTruthy()
    expect(screen.getByText('Schedules & Trigger')).toBeTruthy()
    expect(screen.getByText('Scrape Logs')).toBeTruthy()
    expect(screen.getByText('2 Dash · 1 Read · 1 Write · 1 Auto-Reply')).toBeTruthy()
    expect(screen.getByText('5m')).toBeTruthy()
    expect(screen.getByText('Active Ingestion Engine')).toBeTruthy()
    expect(screen.getByText('⚡ Direct API Engine')).toBeTruthy()
    expect(screen.getByText('~150ms · Zero missed messages')).toBeTruthy()
    expect(screen.getByText('🌐 Browser DOM Engine')).toBeTruthy()
    expect(screen.getByText('Headless WebContentsView')).toBeTruthy()
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios.map((r) => r.checked)).toEqual([true, false])
  })

  it('engine switch saves the engine mode and reports feedback', async () => {
    mount()
    await loaded()
    fireEvent.click(screen.getAllByRole('radio')[1])
    await waitFor(() => expect(screen.getByText('Engine switched to 🌐 Browser DOM.')).toBeTruthy())
    expect(updateSource).toHaveBeenCalledWith({ projectId: 'proj-1', sourceId: 'src-1', patch: { engineMode: 'browser' } })
    expect(loadSnapshot).toHaveBeenCalled()
    expect(onSaved).toHaveBeenCalled()
    expect((screen.getAllByRole('radio')[1] as HTMLInputElement).checked).toBe(true)
  })

  it('channels tab lists groups with kind badges, topic and per-row toggles', async () => {
    mount()
    await loaded()
    expect(screen.getByText('Stacked Channel Matrix & Permissions')).toBeTruthy()
    expect(screen.getByText('Public Channels (1)')).toBeTruthy()
    expect(screen.getByText('Private Channels (1)')).toBeTruthy()
    expect(screen.getByText('Direct Messages (DMs) (1)')).toBeTruthy()
    expect(screen.getByText('all hands')).toBeTruthy()
    for (const k of ['Public', 'Private', 'DM']) expect(screen.getAllByText(k).length).toBeGreaterThan(0)
    expect(boxes('general').map((b) => (b as HTMLInputElement).checked)).toEqual([true, true, false, false])
    expect(boxes('alice').map((b) => (b as HTMLInputElement).checked)).toEqual([true, false, true, true])
    expect(screen.getAllByTitle('Real-time automated reply in 1-on-1 DMs and when mentioned in channels').length).toBeGreaterThan(1)
    fireEvent.click(boxes('secret')[0])
    fireEvent.click(boxes('secret')[1])
    fireEvent.click(boxes('secret')[2])
    fireEvent.click(boxes('secret')[3])
    expect(boxes('secret').map((b) => (b as HTMLInputElement).checked)).toEqual([true, true, true, true])
    expect(screen.getByText('3 Dash · 2 Read · 2 Write · 2 Auto-Reply')).toBeTruthy()
  })

  it('search filters channels and clears', async () => {
    mount()
    await loaded()
    const input = screen.getByPlaceholderText('Search channels or DMs…')
    fireEvent.change(input, { target: { value: 'ali' } })
    expect(screen.queryByText('general')).toBeNull()
    expect(screen.getByText('alice')).toBeTruthy()
    expect(screen.getByText('Public Channels (0)')).toBeTruthy()
    expect(screen.getByText('No public channels found.')).toBeTruthy()
    fireEvent.click(screen.getByText('✕', { selector: 'button' }))
    expect(screen.getByText('general')).toBeTruthy()
  })

  it('bulk buttons select all, clear all empties', async () => {
    mount()
    await loaded()
    fireEvent.click(screen.getByText('All to Dashboard'))
    fireEvent.click(screen.getByText('All to Agent Read'))
    fireEvent.click(screen.getByText('All to Agent Write'))
    fireEvent.click(screen.getByText('All to Auto-Reply'))
    expect(screen.getByText('3 Dash · 3 Read · 3 Write · 3 Auto-Reply')).toBeTruthy()
    fireEvent.click(screen.getByText('Clear all'))
    expect(screen.getByText('0 Dash · 0 Read · 0 Write · 0 Auto-Reply')).toBeTruthy()
    expect((screen.getByText('Clear all') as HTMLButtonElement).disabled).toBe(true)
  })

  it('save permissions writes channels and selection mode, then callbacks', async () => {
    mount()
    await loaded()
    fireEvent.click(boxes('secret')[0])
    fireEvent.click(screen.getByText('Save Permissions (3 Dash · 1 Read · 1 Write · 1 Auto-Reply)'))
    await waitFor(() => expect(screen.getByText('Channel permissions saved successfully.')).toBeTruthy())
    const arg = updateSource.mock.calls[0][0]
    expect(arg.projectId).toBe('proj-1')
    expect(arg.sourceId).toBe('src-1')
    expect(arg.patch.selectionMode).toBe('include')
    expect(typeof arg.patch.channelsReviewedAt).toBe('string')
    expect(arg.patch.channels.map((c: { id: string; enabled: boolean }) => [c.id, c.enabled])).toEqual([['C1', true], ['P1', true], ['D1', true]])
    expect(loadSnapshot).toHaveBeenCalled()
    expect(onSaved).toHaveBeenCalledTimes(1)
  })

  it('save failure shows the error', async () => {
    updateSource.mockRejectedValueOnce(new Error('save broke'))
    mount()
    await loaded()
    fireEvent.click(screen.getByText(/^Save Permissions/))
    await waitFor(() => expect(screen.getByText('save broke')).toBeTruthy())
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('discovery merges new channels with previous flags, error banner on failure', async () => {
    discover.mockResolvedValueOnce({ channels: [{ id: 'C1', name: 'general' }, { id: 'C9', name: 'fresh' }], error: 'partial' })
    mount()
    await loaded()
    expect(discover).toHaveBeenCalledWith({ projectId: 'proj-1', sourceId: 'src-1', platform: 'slack', profileId: 'prof-1', workspaceId: 'T12345' })
    expect(screen.getByText('partial')).toBeTruthy()
    expect(screen.getByText('fresh')).toBeTruthy()
    expect(boxes('general').map((b) => (b as HTMLInputElement).checked)).toEqual([true, true, false, false])
    expect(boxes('fresh').map((b) => (b as HTMLInputElement).checked)).toEqual([false, false, false, false])
  })

  it('discovery rejection shows message and falls back to saved channels', async () => {
    discover.mockRejectedValueOnce(new Error('nope'))
    mount()
    await loaded()
    expect(screen.getByText('nope')).toBeTruthy()
    expect(screen.getByText('general')).toBeTruthy()
  })

  it('schedules tab shows the section, pause toggle and frequency save', async () => {
    mount()
    await loaded()
    fireEvent.click(screen.getByText('Schedules & Trigger'))
    expect(screen.getByText('Scrape Schedules & Automation')).toBeTruthy()
    expect(screen.getByText('Manual Scrape Now')).toBeTruthy()
    expect(screen.queryByText('Stacked Channel Matrix & Permissions')).toBeNull()
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '15' } })
    await waitFor(() => expect(screen.getByText('Schedule settings updated.')).toBeTruthy())
    expect(updateSource).toHaveBeenCalledWith({ projectId: 'proj-1', sourceId: 'src-1', patch: { scheduleEnabled: true, scheduleIntervalMinutes: 15 } })
    expect(onSaved).toHaveBeenCalled()
    expect(screen.getByText('15m')).toBeTruthy()
  })

  it('schedule failure shows message; manual scrape from schedules tab works', async () => {
    updateSource.mockRejectedValueOnce(new Error('sched broke'))
    mount()
    await loaded()
    fireEvent.click(screen.getByText('Schedules & Trigger'))
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '30' } })
    await waitFor(() => expect(screen.getByText('sched broke')).toBeTruthy())
    fireEvent.click(within(screen.getByText('Manual Scrape Now').closest('div[style*="padding: 20"]') as HTMLElement).getByRole('button'))
    await waitFor(() => expect(syncNow).toHaveBeenCalledWith('proj-1'))
  })

  it('logs tab shows heading and the log explorer for this source', async () => {
    mount()
    await loaded()
    fireEvent.click(screen.getByText('Scrape Logs'))
    expect(screen.getByText('🕷️ Workspace Scrape Audit Logs')).toBeTruthy()
    expect(screen.getByText(/Live execution history for Acme\./)).toBeTruthy()
    expect(screen.getByTestId('scrape-log-explorer').textContent).toBe('proj-1|Acme|src-1|slack')
  })
})
