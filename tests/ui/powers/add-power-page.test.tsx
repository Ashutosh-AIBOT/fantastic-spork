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
  ;(window as any).api = { collections: { powersList, powersSet } }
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
  it('the scrapers open their page and the other power types are honestly empty', async () => {
    render(<AddPowerPage project={project} />)
    await screen.findByTestId('power-slack')
    fireEvent.click(screen.getByText('Website Data Scrapers'))
    expect(screen.getByTestId('open-scrapers')).toBeTruthy()
    for (const title of ['Content Flow Automation', 'Leads Scrapers']) {
      fireEvent.click(screen.getByText(title))
      expect(screen.getByText(/Nothing here yet/)).toBeTruthy()
      expect(screen.queryAllByRole('switch')).toHaveLength(0)
    }
    fireEvent.click(screen.getByText('Full Website Automatic Controller'))
    expect(screen.getAllByRole('switch')).toHaveLength(4)
  })

  describe('sections follow the suite folders', () => {
    const mixed = (states: Record<string, string> = {}) => ({ ok: true, value: { projectId: 'p1', gated: true, powers: [...rows(states), { id: 'naukri', name: 'Naukri', icon: '💼', group: 'jobportals-scrapper', state: states.naukri ?? 'not-added' }] } })
    it('lists one section per folder group, with a count on each and "soon" on the empty ones', async () => {
      powersList.mockResolvedValue(mixed({ slack: 'connected', teams: 'added', naukri: 'added' }))
      render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack')
      const names = [...document.querySelectorAll('.powers-group-title')].map((n) => n.textContent)
      expect(names).toEqual(['Full Website Automatic Controller', 'Job Portals', 'Website Data Scrapers', 'Leads Scrapers', 'Content Flow Automation', 'All 100 domains', 'Fields of world leaders'])
      const counts = [...document.querySelectorAll('.powers-count')].map((n) => n.textContent)
      expect(counts).toEqual(['2/4', '1/1', '', 'soon', 'soon', '', ''])
    })
    it('Naukri is only in Job Portals, never under the full controllers', async () => {
      powersList.mockResolvedValue(mixed())
      render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack')
      expect(screen.queryByTestId('power-naukri')).toBeNull(); expect(screen.getAllByRole('switch')).toHaveLength(4)
      fireEvent.click(screen.getByText('Job Portals'))
      expect(screen.getByTestId('power-naukri')).toBeTruthy(); expect(screen.queryByTestId('power-slack')).toBeNull(); expect(screen.getAllByRole('switch')).toHaveLength(1)
      fireEvent.click(screen.getByLabelText('Naukri power')); expect(powersSet).toHaveBeenCalledWith({ projectId: 'p1', suiteId: 'naukri', enabled: true })
    })
    it('a section with no power says so', async () => {
      render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack')
      fireEvent.click(screen.getByText('Job Portals')); expect(screen.getByText('No power in this section yet.')).toBeTruthy()
    })
  })

  describe('three major sections', () => {
    const catalog = [
      { id: 'domain-001', name: 'Astronomy and cosmos', icon: '🌐', group: 'domains', state: 'not-added', count: 155, section: 'Universe and the Physical World' },
      { id: 'domain-002', name: 'Physics', icon: '🌐', group: 'domains', state: 'added', count: 120, section: 'Universe and the Physical World' },
      { id: 'domain-009', name: 'Plants and botany', icon: '🌐', group: 'domains', state: 'not-added', count: 90, section: 'Life on Earth' },
      { id: 'leaders-ai-leaders', name: 'AI Leaders', icon: '🌍', group: 'world-leaders', state: 'not-added', count: 30 },
      { id: 'leaders-top-doctors', name: 'Top Doctors', icon: '🌍', group: 'world-leaders', state: 'not-added', count: 30 }
    ]
    const all = (states: Record<string, string> = {}) => ({ ok: true, value: { projectId: 'p1', gated: true, powers: [...rows(states), ...catalog] } })
    it('the sidebar has the three major sections in order, suites collection first', async () => {
      powersList.mockResolvedValue(all())
      render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack')
      expect([...document.querySelectorAll('.powers-section-title')].map((n) => n.textContent?.replace(/^\S+\s/, ''))).toEqual(['Suites collection', 'Domains scrapper', 'World leaders'])
      expect(within(screen.getByTestId('section-suites-collection')).getAllByRole('button')).toHaveLength(5)
      expect(screen.getByTestId('section-domains-scrapper').textContent).toMatch(/1\/3/); expect(screen.getByTestId('section-world-leaders').textContent).toMatch(/0\/2/)
    })
    it('domains: arranged by their group, searchable, and a switch saves a domain power', async () => {
      powersList.mockResolvedValue(all())
      render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack')
      expect(screen.queryByTestId('power-domain-001')).toBeNull()
      fireEvent.click(screen.getByText('All 100 domains'))
      expect(screen.getByText('Astronomy and cosmos')).toBeTruthy(); expect(screen.getByText('Plants and botany')).toBeTruthy()
      expect([...document.querySelectorAll('.powers-subsection h6')].map((n) => n.textContent?.replace(/\d+$/, '').trim())).toEqual(['Universe and the Physical World', 'Life on Earth'])
      expect(screen.getByText('1 of 3 on')).toBeTruthy(); expect(screen.getByText('155 public sources')).toBeTruthy()
      fireEvent.change(screen.getByLabelText('Search domains'), { target: { value: 'botany' } })
      expect(screen.queryByText('Physics')).toBeNull(); expect(screen.getByText('Plants and botany')).toBeTruthy()
      fireEvent.click(screen.getByLabelText('Plants and botany power')); expect(powersSet).toHaveBeenCalledWith({ projectId: 'p1', suiteId: 'domain-009', enabled: true })
      fireEvent.change(screen.getByLabelText('Search domains'), { target: { value: 'zzzz' } }); expect(screen.getByText('No domain matches.')).toBeTruthy()
    })
    it('world leaders: each field has a switch and a folded list of its public people', async () => {
      powersList.mockResolvedValue(all())
      render(<AddPowerPage project={project} />); await screen.findByTestId('power-slack')
      fireEvent.click(screen.getByText('Fields of world leaders'))
      expect(screen.getByText('AI Leaders')).toBeTruthy(); expect(screen.getByText('Top Doctors')).toBeTruthy()
      expect(screen.getAllByText(/Show the \d+ people/).length).toBe(2); expect(document.body.textContent).toMatch(/Sam Altman — CEO of OpenAI/)
      fireEvent.click(screen.getByLabelText('AI Leaders power')); expect(powersSet).toHaveBeenCalledWith({ projectId: 'p1', suiteId: 'leaders-ai-leaders', enabled: true })
      expect(screen.queryByTestId('power-slack')).toBeNull()
    })
  })
})
