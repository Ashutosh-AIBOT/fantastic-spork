// @vitest-environment jsdom
// Pins every feature of the WhatsApp control page (modal). Must stay green before and after it moves into the WhatsApp suite.
import { render, fireEvent, screen, cleanup, waitFor, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { PlatformControlModal } from '../../../src/renderer/src/platforms/components/PlatformControlModal'
import { useDashboardStore } from '../../../src/renderer/src/hooks/useDashboard'
import type { DashboardProject, ProjectSource } from '../../../src/shared/dashboard-contract'

vi.mock('../../../src/cards-collection/freelancer/renderer/RunLogsModal', async (orig) => ({
  ...(await orig<object>()),
  ScrapeLogExplorer: (p: { projectId: string; projectName?: string; sourceId: string; platform: string }) => (
    <div data-testid="scrape-log-explorer">{`${p.projectId}|${p.projectName}|${p.sourceId}|${p.platform}`}</div>
  )
}))

const project = { id: 'proj-1', name: 'Acme', clientName: 'C', profileId: 'prof-1', teamId: 'T1', appId: 'whatsapp', tokenSource: 'oauth', monitors: [], sources: [], createdAt: '2026-01-01' } as unknown as DashboardProject
const source = {
  id: 'src-1', kind: 'browser', platform: 'whatsapp', profileId: 'prof-1', workspaceId: 'WA1', workspaceName: 'Ops Chat', enabled: true,
  scheduleEnabled: true, scheduleIntervalMinutes: 5, engineMode: 'direct_api', selectionMode: 'include',
  channels: [
    { id: 'chat1', name: 'Alice Smith', enabled: true, agentRead: true, agentWrite: false, autoReply: false },
    { id: 'chat2', name: 'Family group', kind: 'group-dm', enabled: false },
    { id: 'chat3', name: 'Bob', enabled: true, agentWrite: true, autoReply: true },
    { id: 'C99', name: 'slackish' },
    { id: 'U5', name: 'userish' },
    { id: 'z1', name: '#hashed' },
    { id: 'z2', name: 'empty chat', messageCount: 0 },
    { id: 'z3', name: 'nomsgs', hasMessages: false }
  ]
} as unknown as ProjectSource

const syncNow = vi.fn().mockResolvedValue(true)
const updateSource = vi.fn().mockResolvedValue(undefined)
const loadSnapshot = vi.fn().mockResolvedValue(undefined)
const discover = vi.fn()
const setEmbedVisible = vi.fn()
const onClose = vi.fn()
const onSaved = vi.fn()

const mount = (open = true) => render(<PlatformControlModal open={open} project={project} source={source} onClose={onClose} onSaved={onSaved} />)
const loaded = async () => { await waitFor(() => expect(screen.queryByText(/Discovering WhatsApp chats/)).toBeNull()) }
const rowOf = (name: string) => screen.getByText(name).closest('div[style*="grid"]') as HTMLElement
const boxes = (name: string) => within(rowOf(name)).getAllByRole('checkbox')
const checks = (name: string) => boxes(name).map((b) => (b as HTMLInputElement).checked)

beforeEach(() => {
  vi.clearAllMocks()
  discover.mockResolvedValue({ channels: [] })
  useDashboardStore.setState({ syncNow, updateSource, loadSnapshot } as never)
  window.api = { profiles: { setEmbedVisible }, dashboard: { discoverSourceChannels: discover, getScrapeRuns: vi.fn().mockResolvedValue([]), getRunLogs: vi.fn().mockResolvedValue([]) } } as never
})
afterEach(() => cleanup())

describe('WhatsApp control page features', () => {
  it('renders nothing when closed and closes by backdrop, close button, not by panel click', async () => {
    const { container, unmount } = mount(false)
    expect(container.innerHTML).toBe('')
    unmount()
    mount()
    await loaded()
    fireEvent.click(screen.getByRole('dialog'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(screen.getByLabelText('Close'))
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('dialog').parentElement as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(2)
    expect((screen.getByRole('dialog').parentElement as HTMLElement).style.zIndex).toBe('99999')
  })

  it('hides the embedded view while open and restores it on close', async () => {
    const { unmount } = mount()
    await loaded()
    expect(setEmbedVisible).toHaveBeenCalledWith(false)
    unmount()
    expect(setEmbedVisible).toHaveBeenLastCalledWith(true)
  })

  it('header shows title, subtitle, dialog aria, test id and the scrape-now action', async () => {
    mount()
    await loaded()
    const dlg = screen.getByRole('dialog')
    expect(dlg.getAttribute('aria-label')).toBe('WhatsApp Workspace Control')
    expect(dlg.getAttribute('aria-modal')).toBe('true')
    expect(screen.getByTestId('whatsapp-control-modal')).toBe(dlg)
    expect(screen.getByText('WhatsApp Control · Ops Chat')).toBeTruthy()
    expect(screen.getByText(/Chat & contact discovery/)).toBeTruthy()
    fireEvent.click(screen.getByText('▶ Scrape Now'))
    expect(screen.getByText('Scraping initiated across WhatsApp chats…')).toBeTruthy()
    expect(screen.getByText('⏳ Scraping…')).toBeTruthy()
    await waitFor(() => expect(screen.getByText('WhatsApp scrape finished. Dashboard updated!')).toBeTruthy())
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

  it('nav shows three tabs with counter, schedule badge, engine switch and partition', async () => {
    mount()
    await loaded()
    expect(screen.getByText('Control Options')).toBeTruthy()
    expect(screen.getByText('Chats & Contacts')).toBeTruthy()
    expect(screen.getByText('Schedules & Trigger')).toBeTruthy()
    expect(screen.getByText('Scrape Logs')).toBeTruthy()
    for (const id of ['tab-channels', 'tab-schedules', 'tab-logs']) expect(screen.getByTestId(id)).toBeTruthy()
    expect(screen.getByText('2 Dash')).toBeTruthy()
    expect(screen.getByText('5m')).toBeTruthy()
    expect(screen.getByText('Active Ingestion Engine')).toBeTruthy()
    expect(screen.getByText('⚡ Rapid Web Store Engine')).toBeTruthy()
    expect(screen.getByText('~100ms internal store')).toBeTruthy()
    expect(screen.getByText('🌐 Browser DOM Engine')).toBeTruthy()
    expect(screen.getByText('Headless WebContentsView')).toBeTruthy()
    expect(screen.getByText('Session Partition')).toBeTruthy()
    expect(screen.getByText('persist:profile-prof-1-whatsapp')).toBeTruthy()
    const radios = screen.getAllByRole('radio') as HTMLInputElement[]
    expect(radios.map((r) => r.checked)).toEqual([true, false])
    expect(radios.map((r) => r.name)).toEqual(['waEngineMode', 'waEngineMode'])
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
    fireEvent.click(screen.getAllByRole('radio')[0])
    await waitFor(() => expect(screen.getByText('Engine switched to ⚡ Rapid Web Store Engine.')).toBeTruthy())
  })

  it('engine switch failure shows the message', async () => {
    updateSource.mockRejectedValueOnce(new Error('eng broke'))
    mount()
    await loaded()
    fireEvent.click(screen.getAllByRole('radio')[1])
    await waitFor(() => expect(screen.getByText('eng broke')).toBeTruthy())
  })

  it('chats tab groups direct and group chats, filters non-WhatsApp rows, per-row toggles', async () => {
    mount()
    await loaded()
    expect(screen.getByText('WhatsApp Permissions & Chat Matrix')).toBeTruthy()
    expect(screen.getByText(/Configure permissions for Dashboard Analytics/)).toBeTruthy()
    expect(screen.getByText('Direct Chats (2)')).toBeTruthy()
    expect(screen.getByText('Group Chats (1)')).toBeTruthy()
    for (const n of ['slackish', 'userish', '#hashed', 'empty chat', 'nomsgs']) expect(screen.queryByText(n)).toBeNull()
    for (const h of ['Chat / Contact', '📊 Dashboard Scrape', '🤖 Agent Read', '✍️ Agent Write', '⚡ Auto-Reply']) expect(screen.getAllByText(h).length).toBe(2)
    expect(screen.getAllByTitle('Real-time automated reply in direct chats and groups').length).toBe(2)
    expect(checks('Alice Smith')).toEqual([true, true, false, false])
    expect(checks('Bob')).toEqual([true, false, true, true])
    expect(checks('Family group')).toEqual([false, false, false, false])
    expect(screen.getByText('👥')).toBeTruthy()
    expect(screen.getAllByText('💬').length).toBe(3)
    for (let i = 0; i < 4; i++) fireEvent.click(boxes('Family group')[i])
    expect(checks('Family group')).toEqual([true, true, true, true])
    expect(screen.getByText('3 Dash')).toBeTruthy()
    fireEvent.click(boxes('Alice Smith')[0])
    expect(checks('Alice Smith')).toEqual([false, true, false, false])
    expect(screen.getByText('2 Dash')).toBeTruthy()
  })

  it('search filters chats, shows empty groups and the empty state, and clears', async () => {
    mount()
    await loaded()
    const input = screen.getByPlaceholderText('Search WhatsApp chats or contacts…')
    fireEvent.change(input, { target: { value: 'ali' } })
    expect(screen.queryByText('Bob')).toBeNull()
    expect(screen.getByText('Alice Smith')).toBeTruthy()
    expect(screen.getByText('Group Chats (0)')).toBeTruthy()
    expect(screen.getByText('No group chats discovered.')).toBeTruthy()
    fireEvent.change(input, { target: { value: 'chat3' } })
    expect(screen.getByText('Bob')).toBeTruthy()
    fireEvent.change(input, { target: { value: 'zzz' } })
    expect(screen.getByText('No active conversations found')).toBeTruthy()
    expect(screen.getByText(/Only conversations with a minimum of 1 message/)).toBeTruthy()
    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getByText('Bob')).toBeTruthy()
  })

  it('select all and clear all buttons', async () => {
    mount()
    await loaded()
    fireEvent.click(screen.getByText('Select all'))
    expect(screen.getByText('3 Dash')).toBeTruthy()
    expect(checks('Family group')).toEqual([true, false, false, false])
    fireEvent.click(screen.getByText('Clear all'))
    expect(screen.getByText('0 Dash')).toBeTruthy()
    expect(checks('Alice Smith')).toEqual([false, false, false, false])
    expect(checks('Bob')).toEqual([false, false, false, false])
  })

  it('save permissions writes the patch, then callbacks and feedback', async () => {
    mount()
    await loaded()
    fireEvent.click(boxes('Family group')[0])
    fireEvent.click(screen.getByText('Save Permissions'))
    await waitFor(() => expect(screen.getByText('WhatsApp permissions saved successfully.')).toBeTruthy())
    const arg = updateSource.mock.calls[0][0]
    expect(arg.projectId).toBe('proj-1')
    expect(arg.sourceId).toBe('src-1')
    expect(arg.patch.platform).toBe('whatsapp')
    expect(arg.patch.workspaceName).toBe('Ops Chat')
    expect(arg.patch.selectionMode).toBe('include')
    expect(typeof arg.patch.channelsReviewedAt).toBe('string')
    expect(arg.patch.channels.map((c: { id: string; enabled: boolean; agentRead: boolean; agentWrite: boolean; autoReply: boolean }) => [c.id, c.enabled, c.agentRead, c.agentWrite, c.autoReply])).toEqual([
      ['chat1', true, true, false, false], ['chat2', true, false, false, false], ['chat3', true, false, true, true]
    ])
    expect(loadSnapshot).toHaveBeenCalled()
    expect(onSaved).toHaveBeenCalledTimes(1)
  })

  it('save failure shows the error and does not call onSaved', async () => {
    updateSource.mockRejectedValueOnce(new Error('save broke'))
    mount()
    await loaded()
    fireEvent.click(screen.getByText('Save Permissions'))
    await waitFor(() => expect(screen.getByText('⚠️ save broke')).toBeTruthy())
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('discovery merges new chats with previous flags, error banner on partial result', async () => {
    discover.mockResolvedValueOnce({ channels: [{ id: 'chat1', name: 'Alice Smith' }, { id: 'chat9', name: 'Fresh', kind: 'group-dm' }, { id: 'C1', name: 'dropped' }], error: 'partial' })
    mount()
    await loaded()
    expect(discover).toHaveBeenCalledWith({ projectId: 'proj-1', sourceId: 'src-1', platform: 'whatsapp', profileId: 'prof-1', workspaceId: 'WA1' })
    expect(screen.getByText('⚠️ partial')).toBeTruthy()
    expect(screen.getByText('Fresh')).toBeTruthy()
    expect(screen.queryByText('dropped')).toBeNull()
    expect(screen.queryByText('Bob')).toBeNull()
    expect(checks('Alice Smith')).toEqual([true, true, false, false])
    expect(checks('Fresh')).toEqual([false, false, false, false])
    expect(screen.getByText('Group Chats (1)')).toBeTruthy()
  })

  it('discovery rejection shows message and falls back to saved chats; shows loading first', async () => {
    discover.mockRejectedValueOnce(new Error('nope'))
    mount()
    expect(screen.getByText('Discovering WhatsApp chats & contacts…')).toBeTruthy()
    await loaded()
    expect(screen.getByText('⚠️ nope')).toBeTruthy()
    expect(screen.getByText('Bob')).toBeTruthy()
  })

  it('discovery rejection with a non-Error uses the default message', async () => {
    discover.mockRejectedValueOnce('x')
    mount()
    await loaded()
    expect(screen.getByText('⚠️ WhatsApp discovery failed')).toBeTruthy()
  })

  it('schedules tab shows heading, pause toggle, interval buttons and saves', async () => {
    mount()
    await loaded()
    fireEvent.click(screen.getByTestId('tab-schedules'))
    expect(screen.getByText('Automated Ingestion Schedule')).toBeTruthy()
    expect(screen.getByText(/Set automatic sync frequency for WhatsApp messages/)).toBeTruthy()
    expect(screen.queryByText('WhatsApp Permissions & Chat Matrix')).toBeNull()
    for (const t of ['20s (Rapid)', '1m', '5m', '15m', '60m']) expect(screen.getAllByText(t).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByText('15m', { selector: 'button' }))
    await waitFor(() => expect(screen.getByText('Schedule settings updated.')).toBeTruthy())
    expect(updateSource).toHaveBeenCalledWith({ projectId: 'proj-1', sourceId: 'src-1', patch: { scheduleEnabled: true, scheduleIntervalMinutes: 15 } })
    expect(onSaved).toHaveBeenCalled()
    fireEvent.click(screen.getByText('Enable Automated Background Scraping'))
    await waitFor(() => expect(updateSource).toHaveBeenLastCalledWith({ projectId: 'proj-1', sourceId: 'src-1', patch: { scheduleEnabled: false, scheduleIntervalMinutes: 15 } }))
    await waitFor(() => expect(screen.getByText('Paused')).toBeTruthy())
  })

  it('rapid interval saves 0.333 and failure shows message', async () => {
    updateSource.mockRejectedValueOnce(new Error('sched broke'))
    mount()
    await loaded()
    fireEvent.click(screen.getByTestId('tab-schedules'))
    fireEvent.click(screen.getByText('20s (Rapid)'))
    await waitFor(() => expect(screen.getByText('sched broke')).toBeTruthy())
    expect(updateSource).toHaveBeenCalledWith({ projectId: 'proj-1', sourceId: 'src-1', patch: { scheduleEnabled: true, scheduleIntervalMinutes: 0.333 } })
  })

  it('logs tab shows heading and the log explorer for this source', async () => {
    mount()
    await loaded()
    fireEvent.click(screen.getByTestId('tab-logs'))
    expect(screen.getByText('WhatsApp Scraping & Sync Audit Logs')).toBeTruthy()
    expect(screen.getByText('Detailed history of automated and manual sync executions for WhatsApp.')).toBeTruthy()
    expect(screen.getByTestId('scrape-log-explorer').textContent).toBe('proj-1|undefined|src-1|whatsapp')
  })
})
