// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AddPowerPage } from '../../../src/cards-collection/freelancer/renderer/add-power/AddPowerPage'
import { SETTINGS_NAV_ITEMS } from '../../../src/cards-collection/freelancer/renderer/settings/nav-items'

const rows = (states: Record<string, string> = {}) => ['slack', 'teams', 'whatsapp', 'agentwork'].map((id) => ({
  id, name: { slack: 'Slack', teams: 'Microsoft Teams', whatsapp: 'WhatsApp', agentwork: 'AgentWork' }[id], icon: '🔌', group: 'full-control', state: states[id] ?? 'not-added'
}))
const view = (gated: boolean, states: Record<string, string> = {}) => ({ ok: true, value: { projectId: 'p1', gated, powers: rows(states) } })
const project: any = { id: 'p1', name: 'Acme' }

let powersList: ReturnType<typeof vi.fn>, powersSet: ReturnType<typeof vi.fn>
beforeEach(() => {
  powersList = vi.fn().mockResolvedValue(view(false))
  powersSet = vi.fn().mockResolvedValue(view(true, { slack: 'added' }))
  ;(window as any).api = { collections: { powersList, powersSet, scrapingView: vi.fn().mockResolvedValue({ ok: true, value: { projectId: 'p1', overrides: {}, groups: {}, domains: {} } }), scrapingSites: vi.fn().mockResolvedValue({ ok: true, value: [] }), scrapingToggle: vi.fn() } }
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('Add Power page', () => {
  it('is its own page, no longer a section of the project settings', () => {
    const keys = SETTINGS_NAV_ITEMS.map((i) => i.key as string)
    expect(keys).not.toContain('powers')
    expect(keys).toContain('danger') // nothing else was dropped
    expect(keys).toContain('activity')
  })
  it('shows a loading message, then every suite with its state and a switch', async () => {
    render(<AddPowerPage project={project} />)
    expect(screen.getByRole('status').textContent).toContain('Loading')
    expect(await screen.findByTestId('power-slack')).toBeTruthy()
    expect(screen.getAllByRole('switch')).toHaveLength(4)
    expect(screen.getByLabelText('Slack power').getAttribute('aria-checked')).toBe('false')
    expect(screen.getAllByText('Not added').length).toBe(4)
  })
  it('explains Powers mode on an older card, and that current sites are kept', async () => {
    render(<AddPowerPage project={project} />)
    expect((await screen.findByText(/Powers mode is off/)).textContent).toContain('keeps the sites you already use')
  })
  it('says nothing can be done when the card is gated and no power is on', async () => {
    powersList.mockResolvedValue(view(true))
    render(<AddPowerPage project={project} />)
    expect((await screen.findByText(/No powers are on/)).textContent).toContain('will not act on any website')
  })
  it('switching a power on saves it, shows Saving while waiting, then the confirmed state', async () => {
    let finish!: (v: unknown) => void
    powersSet.mockReturnValue(new Promise((r) => { finish = r }))
    render(<AddPowerPage project={project} />)
    fireEvent.click(await screen.findByLabelText('Slack power'))
    expect(powersSet).toHaveBeenCalledWith({ projectId: 'p1', suiteId: 'slack', enabled: true })
    expect(await screen.findByText('Saving…')).toBeTruthy()
    expect((screen.getByLabelText('Slack power') as HTMLButtonElement).disabled).toBe(true)
    finish(view(true, { slack: 'connected' }))
    expect(await screen.findByText('Connected')).toBeTruthy()
    expect(screen.getByLabelText('Slack power').getAttribute('aria-checked')).toBe('true')
    expect(screen.queryByText(/Powers mode is off/)).toBeNull()
  })
  it('switching a power off sends enabled false', async () => {
    powersList.mockResolvedValue(view(true, { slack: 'connected' }))
    render(<AddPowerPage project={project} />)
    fireEvent.click(await screen.findByLabelText('Slack power'))
    expect(powersSet).toHaveBeenCalledWith({ projectId: 'p1', suiteId: 'slack', enabled: false })
  })
  it('shows a degraded power with its reason', async () => {
    powersList.mockResolvedValue({ ok: true, value: { projectId: 'p1', gated: true, powers: [{ ...rows()[0], state: 'degraded', reason: 'Slack is slow' }] } })
    render(<AddPowerPage project={project} />)
    expect(await screen.findByText('Degraded')).toBeTruthy(); expect(screen.getByText('Slack is slow')).toBeTruthy()
  })
  it('a failed save shows the reason and leaves the switch where it was', async () => {
    powersSet.mockResolvedValue({ ok: false, error: 'Unknown power "x".' })
    render(<AddPowerPage project={project} />)
    fireEvent.click(await screen.findByLabelText('Slack power'))
    expect((await screen.findByRole('alert')).textContent).toContain('Unknown power')
    expect(screen.getByLabelText('Slack power').getAttribute('aria-checked')).toBe('false')
  })
  it('a failed load shows the reason and Try again reloads', async () => {
    powersList.mockResolvedValueOnce({ ok: false, error: 'This project no longer exists.' })
    render(<AddPowerPage project={project} />)
    expect((await screen.findByRole('alert')).textContent).toContain('no longer exists')
    fireEvent.click(screen.getByText('Try again'))
    await waitFor(() => expect(screen.getByTestId('power-slack')).toBeTruthy())
    expect(powersList).toHaveBeenCalledTimes(2)
  })

  describe('the folders of All-Scrapping, as on the disk', () => {
    const catalog = [
      { id: 'domain-001', name: 'Astronomy and cosmos', icon: '🌐', group: 'domains', state: 'not-added', count: 155, section: 'Universe and the Physical World' },
      { id: 'domain-002', name: 'Space exploration and aerospace', icon: '🌐', group: 'domains', state: 'added', count: 120, section: 'Universe and the Physical World' },
      { id: 'leaders-ai-leaders', name: 'AI Leaders', icon: '🌍', group: 'world-leaders', state: 'not-added', count: 30 }
    ]
    const naukri = { id: 'naukri', name: 'Naukri', icon: '💼', group: 'jobportals-scrapper', state: 'not-added' }
    const all = (states: Record<string, string> = {}) => ({ ok: true, value: { projectId: 'p1', gated: true, powers: [...rows(states), naukri, ...catalog] } })
    const open = async () => { powersList.mockResolvedValue(all()); render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack') }
    const tree = () => screen.getByRole('tree')
    const select = (name: string) => fireEvent.click(within(tree()).getByText(name))

    it('shows All-Scrapping at the top, then its six folders in the sidebar, in order', async () => {
      await open()
      expect(screen.getByTestId('all-scrapping-banner').textContent).toMatch(/All-Scrapping/); expect(screen.getByTestId('all-scrapping-banner').textContent).toMatch(/\d+ of \d+ powers on/)
      const top = [...tree().querySelectorAll(':scope > li > ul > li > .powers-node .powers-group-title')].map((n) => n.textContent)
      expect(top).toEqual(['suites-collection', 'domains-scrapper', 'tester-website-scrapers', 'countries-scrapper', 'world-leaders', 'worldcompanies'])
    })
    it('opens on suites-collection / full-control and lists the four suites with switches, the folders inside the suite are not powers', async () => {
      await open()
      expect(screen.getByTestId('folder-view').textContent).toMatch(/All-Scrapping › suites-collection › full-control/)
      expect(screen.getAllByRole('switch')).toHaveLength(4)
      expect(within(tree()).getByText('slack')).toBeTruthy()
    })
    it('shows the real folders of suites-collection and Naukri only under jobportals-scrapper', async () => {
      await open(); select('suites-collection')
      const inside = [...screen.getByTestId('folder-view').querySelectorAll('.powers-folder .powers-open b')].map((n) => n.textContent)
      expect(inside).toEqual(['_template', 'automation-flows', 'full-control', 'jobportals-scrapper', 'leads-scrapper'])
      select('jobportals-scrapper'); expect(screen.getByTestId('power-naukri')).toBeTruthy(); expect(screen.queryByTestId('power-slack')).toBeNull()
      fireEvent.click(screen.getByLabelText('Naukri power')); expect(powersSet).toHaveBeenCalledWith({ projectId: 'p1', suiteId: 'naukri', enabled: true })
    })
    it('a suite is one item: its page has its switch and what it is for, and no files or main, renderer, shared folders', async () => {
      await open(); select('slack')
      const view = screen.getByTestId('folder-view')
      expect(within(view).getByLabelText('Slack power')).toBeTruthy()
      expect(view.querySelectorAll('.powers-folder').length).toBe(0); expect(view.textContent).not.toMatch(/suite\.json|Inside this folder/)
      expect(within(view).getByTestId('suite-info').textContent).toMatch(/session/); expect(within(view).getByTestId('suite-info').textContent).toMatch(/send-messages/)
      expect(within(tree()).queryByText('renderer')).toBeNull(); expect(within(tree()).queryByText('main')).toBeNull()
    })
    it('tester-website-scrapers opens the scraper control page', async () => {
      await open(); select('tester-website-scrapers'); expect(screen.getByTestId('open-scrapers')).toBeTruthy(); expect(screen.getByTestId('folder-view').textContent).not.toMatch(/shared-website-scraper/)
    })
    it('domains-scrapper lists its 13 group folders and its engine; the domains are inside their groups, each with a switch', async () => {
      await open(); select('domains-scrapper')
      const inside = [...screen.getByTestId('folder-view').querySelectorAll('.powers-folder .powers-open b')].map((n) => n.textContent)
      expect(inside).toHaveLength(14); expect(inside.slice(0, 3)).toEqual(['01-universe-and-the-physical-world', '02-life-on-earth', '03-health-and-the-human-body']); expect(inside.slice(-2)).toEqual(['13-trending', 'sites']); expect(inside).toContain('06-technology')
      expect(inside).not.toContain('domains')
      fireEvent.click(screen.getByText('01-universe-and-the-physical-world', { selector: '.powers-open b' }))
      expect(screen.getByTestId('group-domains')).toBeTruthy()
      expect(screen.getByTestId('folder-view').textContent).toMatch(/All-Scrapping › domains-scrapper › 01-universe-and-the-physical-world/)
      expect(screen.getByTestId('domain-1')).toBeTruthy(); expect(within(screen.getByTestId('group-domains')).getAllByRole('switch').length).toBeGreaterThan(5)
    })
    it('a group folder in the tree shows how many of its domains are on', async () => {
      powersList.mockResolvedValue(all()); render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack')
      select('domains-scrapper')
      const group = within(tree()).getByText('01-universe-and-the-physical-world').closest('.powers-node') as HTMLElement
      expect(group.textContent).toMatch(/1\/2/)
    })
    it('world-leaders lists the 23 fields with switches, and a field lists its people', async () => {
      await open(); select('world-leaders')
      expect(screen.getByTestId('folder-view').textContent).toMatch(/Inside this folder\s*23/)
      fireEvent.click(screen.getByLabelText('AI Leaders power')); expect(powersSet).toHaveBeenCalledWith({ projectId: 'p1', suiteId: 'leaders-ai-leaders', enabled: true })
      fireEvent.click(screen.getByText('AI Leaders', { selector: '.powers-open b' }))
      const view = screen.getByTestId('folder-view'); expect(view.textContent).toMatch(/Inside this folder\s*30/); expect(view.textContent).toMatch(/sam-altman/)
      expect(view.textContent).toMatch(/CEO of OpenAI/)
    })
    it('folders can be folded, and a folder with powers shows how many are on', async () => {
      powersList.mockResolvedValue(all({ slack: 'connected', teams: 'added' })); render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack')
      const fc = within(tree()).getByText('full-control').closest('.powers-node') as HTMLElement
      expect(fc.textContent).toMatch(/2\/4/)
      fireEvent.click(within(tree()).getByLabelText('Fold full-control')); expect(within(tree()).queryByText('slack')).toBeNull()
      fireEvent.click(within(tree()).getByLabelText('Unfold full-control')); expect(within(tree()).getByText('slack')).toBeTruthy()
    })
    it('the crumbs go back up the path', async () => {
      await open(); select('slack')
      fireEvent.click(within(screen.getByLabelText('Folder path')).getByText('full-control'))
      expect(screen.getByTestId('folder-view').textContent).toMatch(/All-Scrapping › suites-collection › full-control/); expect(screen.getAllByRole('switch')).toHaveLength(4)
    })
  })
})
