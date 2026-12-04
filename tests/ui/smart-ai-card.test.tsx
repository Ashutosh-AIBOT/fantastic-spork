// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SmartAiContent, SmartAiRows } from '../../src/renderer/src/components/smart-ai'
import { usePersonStore } from '../../src/renderer/src/components/smart-ai/person/use-person-data'
import { useDashboardStore } from '../../src/renderer/src/hooks/useDashboard'

const project = { id: 'card-smart', name: 'My Smart AI', clientName: 'Ashutosh', cardType: 'smart_ai' } as never
const status = { health: { at: 1, host: 'box', uptimeSec: 100, cores: 8, load: [0.5, 0.4, 0.3], cpuPct: 12, memTotal: 16e9, memUsed: 8e9, swapTotal: 0, swapUsed: 0, disks: [{ mount: '/', used: 9e10, size: 1e11, pct: 90 }], temps: [{ label: 'cpu', c: 55 }], battery: null, gpu: null, top: [], ports: [], failed: [], containers: [], tools: [], notes: [{ level: 'bad', text: 'Disk / is 90% full.' }] },
  agents: [{ id: 'hermes', name: 'Hermes', about: '', installed: true, running: true, url: 'http://127.0.0.1:9119/', startable: true, version: 'v1' }, { id: 'paperclip', name: 'Paperclip', about: '', installed: true, running: false, url: null, startable: true, version: '' }, { id: 'ollama', name: 'Ollama', about: '', installed: false, running: false, url: null, startable: false, version: '' }] }
const agentTraces = vi.fn(async () => ({ ok: true, value: [{ n: 1, at: 1, scope: 'card', id: 'card-smart', question: 'How is my laptop?', answer: 'fine' }] }))
beforeEach(() => {
  ;(window as unknown as { api: unknown }).api = {
    collections: { laptopStatus: vi.fn(async () => ({ ok: true, value: status })), agentTraces, agentTrace: vi.fn(), agentAsk: vi.fn() },
    profiles: { setEmbedVisible: vi.fn() },
    people: { data: vi.fn(async () => ({ ok: true, value: { values: {}, entries: [] } })) }
  }
  agentTraces.mockClear()
  usePersonStore.setState({ byId: {}, error: null })
  useDashboardStore.setState({ basicActiveTab: 'dashboard' })
})
afterEach(cleanup)

describe('Smart AI card', () => {
  it('the sidebar has every page of the old profile Home, then Xomni and the four tabs, and picking a row selects the right key', () => {
    const picked: string[] = []; render(<SmartAiRows projectId="c1" selected active="dashboard" onSelect={(_, k) => picked.push(k)} />)
    const titles = Array.from(document.querySelectorAll('[data-testid^="smart-row-"]')).map((b) => b.textContent)
    expect(titles).toEqual(['🧭Dashboard', '🪪About', '🎯MyGoals', '🛂Permissions', '⏰Schedules & checks', '🪐Xomni', '🪽Hermes', '🦞OpenClaw', '🐍OpenFang', '📎Paperclip', '💻VS Code', '🧩MCP', '🖥️Computer Use Hub', '📊Xomni stats', '🧬Code lane', '🤖Xomni Work', '🎯Goals progress', '💼Best jobs', '🧲Leads', '📰Today news', '⭐Important info', '🚨Critical learning', '🗓️History', '🎛️Control', '💼Jobs scrapers', '🏢Company info', '📅Events info', '🧲Leads', '📰News & domains', '☁️GitHub & cleaning', '🗂️All items', '🧬Skills & Evolution', '🩺Issues & Improvements', '📁Agent Files', '🗂️All Profile Cards', '🏡Home', '🏫School', '🎓College', '💰Money and risks', '🎯Targets and wishes', '🧪Tries and failures', '🗓️Daily check-in', '🔌Free APIs', '🧩MCP servers', '🐙Connectors', '📈Today analysis', '🗓️History'])
    fireEvent.click(screen.getByTestId('smart-group-settings'))
    expect(screen.getByTestId('smart-row-card-keys').textContent).toBe('🔑Keys & access')
    expect(screen.getByTestId('smart-row-card-logs').textContent).toBe('📜Card logs')
    for (const g of ['my-computer', 'safety', 'maintenance']) expect(screen.queryByTestId(`smart-group-${g}`)).toBeNull()
    for (const id of ['dashboard', 'about', 'xomni', 'hermes', 'openclaw', 'openfang', 'paperclip', 'code-server']) fireEvent.click(screen.getByTestId(`smart-row-${id}`))
    expect(picked).toEqual(['dashboard', 'smart:about', 'xomni', 'c:preset:hermes', 'c:preset:openclaw', 'c:preset:openfang', 'c:preset:paperclip', 'c:preset:code-server'])
  })
  it('Profile Home groups sections into the T-40 9-group order with Maintenance and Settings collapsed initially', async () => {
    const picked: string[] = []
    render(<SmartAiRows projectId="vp-ashutosh-card-profilehome" selected active="dashboard" onSelect={(_, k) => picked.push(k)} />)
    const groups = Array.from(document.querySelectorAll('[data-testid^="smart-group-"]')).map((b) => b.getAttribute('data-testid'))
    expect(groups).toEqual(['smart-group-home', 'smart-group-smart-ai', 'smart-group-report-centre', 'smart-group-knowledge-desk', 'smart-group-scraper-controller', 'smart-group-xomni-workspace', 'smart-group-cards', 'smart-group-life', 'smart-group-toolbox', 'smart-group-my-computer', 'smart-group-safety', 'smart-group-maintenance', 'smart-group-settings', 'smart-group-orbit-mirror'])
    expect(screen.getByTestId('smart-group-maintenance').getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByTestId('smart-group-settings').getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(screen.getByTestId('smart-group-maintenance'))
    for (const id of ['computer-overview', 'system-health', 'computer-storage', 'computer-toolkit', 'malware-scanner', 'computer-security', 'docker-sandbox', 'backup-cleanup', 'workshop-sync', 'protected-items']) {
      fireEvent.click(screen.getByTestId(`smart-row-${id}`))
    }
    expect(picked).toEqual(['c:page:computer-overview', 'c:preset:system-health', 'smart:computer-storage', 'c:page:computer-toolkit', 'c:page:malware-scanner', 'smart:computer-security', 'c:page:docker-sandbox', 'c:page:backup-cleanup', 'c:page:workshop-sync', 'c:page:protected-items'])
    const setEmbed = (window as unknown as { api: { profiles: { setEmbedVisible: ReturnType<typeof vi.fn> } } }).api.profiles.setEmbedVisible
    expect(setEmbed.mock.calls.map((c) => c[0])).toEqual([false, true, false, false, false, false, false, false, false, false])
    const mine = { ...(project as object), id: 'vp-ashutosh-card-profilehome' } as never
    for (const [tab, testId] of [
      ['c:page:malware-scanner', 'malware-scanner-page'],
      ['c:page:docker-sandbox', 'docker-sandbox-page'],
      ['c:page:workshop-sync', 'workshop-sync-page'],
      ['c:page:backup-cleanup', 'backup-cleanup-page']
    ] as const) {
      useDashboardStore.setState({ basicActiveTab: tab })
      const { unmount } = render(<SmartAiContent project={mine} openGroup="dash" />)
      await act(async () => undefined)
      expect(screen.getByTestId(testId)).toBeTruthy()
      unmount()
    }
  })
  it('the Dashboard shows the person\'s goal and the laptop with its agents; About me is the old page', async () => {
    const mine = { ...(project as object), id: 'vp-ashutosh-card-profilehome' } as never
    const { unmount } = render(<SmartAiContent project={mine} openGroup="dash" />); await act(async () => undefined)
    expect(screen.getByTestId('dash-today-focus').textContent).toContain('MyGoals'); expect(screen.getByTestId('smart-ai-health').textContent).toContain('90%')
    expect(screen.getByTestId('agent-tile-hermes').textContent).toContain('running'); expect(screen.queryByTestId('agent-tile-ollama')).toBeNull()
    fireEvent.click(screen.getByText('Open Paperclip')); expect(useDashboardStore.getState().basicActiveTab).toBe('c:preset:paperclip'); unmount()
    useDashboardStore.setState({ basicActiveTab: 'smart:about' }); render(<SmartAiContent project={mine} openGroup="dash" />); await act(async () => undefined)
    expect(screen.getByTestId('page-title').textContent).toContain('About me'); expect(screen.queryByTestId('smart-ai-dashboard')).toBeNull()
  })
  it('Xomni lists only this card\'s chats and both sides minimise', async () => {
    render(<SmartAiContent project={project} openGroup="xomni" />); await act(async () => undefined)
    expect(agentTraces).toHaveBeenCalledWith({ scope: 'card', id: 'card-smart' }); expect(screen.getByTestId('smart-ai-left').textContent).toContain('This card')
    fireEvent.click(screen.getByTestId('toggle-left')); expect(screen.queryByTestId('new-chat')).toBeNull()
    fireEvent.click(screen.getByTestId('toggle-right')); expect(screen.getByTestId('smart-ai-right').textContent).toBe('‹‹ BRIDGE')
  })
})

describe('Profile Home pages hide the native page of the tab that was open', () => {
  it('hides it when a page shows and again a moment later', async () => {
    vi.useFakeTimers()
    const hide = vi.fn()
    ;(window as unknown as { api: { profiles: unknown } }).api.profiles = { setEmbedVisible: hide, clearCardSlackEmbed: hide }
    useDashboardStore.setState({ basicActiveTab: 'smart:school' })
    render(<SmartAiContent project={project} openGroup="dash" />)
    expect(hide).toHaveBeenCalledWith(false)
    const first = hide.mock.calls.length
    await act(async () => { vi.advanceTimersByTime(900) })
    expect(hide.mock.calls.length).toBeGreaterThan(first)
    vi.useRealTimers()
  })

  it('sets aria-current="page" on active row, pins toolbox footer outside .side-scroll, and shows count under All Profile Cards without flat duplicate buttons', () => {
    const cards = Array.from({ length: 13 }, (_, i) => ({
      project: { id: `hc-${i}`, name: `Card ${i}`, clientName: `Client ${i}`, profileId: 'p1', cardType: 'freelance', teamId: `t-${i}`, appId: 'slack', tokenSource: 'oauth', monitors: [], createdAt: '' }
    }))
    useDashboardStore.setState({ snapshot: { projects: cards } as never })
    const { container } = render(<SmartAiRows projectId="vp-ashutosh-card-profilehome" selected active="dashboard" onSelect={() => undefined} />)
    expect(screen.getByTestId('smart-row-dashboard').getAttribute('aria-current')).toBe('page')
    expect(screen.getByTestId('smart-row-about').getAttribute('aria-current')).toBeNull()
    const scroll = container.querySelector('.side-scroll')
    const footer = screen.getByTestId('toolbox-dropdown')
    expect(scroll).toBeTruthy()
    expect(scroll?.contains(footer)).toBe(false)
    expect(screen.getByTestId('smart-cardtype-freelance').textContent).toContain('13')
    expect(screen.getByTestId('smart-row-profile-cards-hub').textContent).toContain('13')
    expect(container.querySelectorAll('[data-testid^="smart-hub-card-"]')).toHaveLength(0)
    expect(screen.getByTestId('smart-row-dashboard').classList.contains('basic-project-tab-btn')).toBe(false)
  })
})
