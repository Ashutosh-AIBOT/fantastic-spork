// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { suiteControlFor, tabAddress } from '../../../src/renderer/src/layout/platform-control'
import { SuiteControlHost, useActivePlatformControl } from '../../../src/renderer/src/layout/suite-controls'
import { useSuiteControlStore } from '../../../src/renderer/src/lib/suite-control-store'
import { createSuiteRegistry, BUILTIN_SUITES } from '../../../src/shared/suites'
import type { DashboardProject } from '../../../src/shared/dashboard-contract'

const project = { id: 'p1', name: 'Acme' } as unknown as DashboardProject
const card = { topbarMode: 'card', hasProject: true }

describe('suiteControlFor: chat platforms keep their exact control', () => {
  it.each([
    ['slack', 'Slack Control'],
    ['teams', 'Teams Control'],
    ['c:teams', 'Teams Control'],
    ['whatsapp', 'WhatsApp Control'],
    ['c:whatsapp', 'WhatsApp Control']
  ])('%s -> %s (platform modal)', (tab, label) => {
    const c = suiteControlFor({ ...card, basicActiveTab: tab })
    expect(c).toMatchObject({ kind: 'platform', label })
  })
})

describe('suiteControlFor: AgentWork and other panel suites', () => {
  it('the AgentWork preset tab opens the AgentWork panel when the layout includes it (Option 2)', () => {
    expect(suiteControlFor({ ...card, basicActiveTab: 'c:preset:agentwork', layout: 'extended' })).toMatchObject({
      kind: 'panel',
      platform: 'agentwork',
      label: 'AgentWork Control'
    })
  })

  it('Option 1 has no AgentWork tab, so no control', () => {
    expect(suiteControlFor({ ...card, basicActiveTab: 'c:preset:agentwork', layout: 'standard' })).toBeNull()
  })

  it('a profile link that points at the portal is recognised by its address', () => {
    const links = [{ id: 'l1', url: 'https://agents.excellencetechnologies.in/home' }, { id: 'l2', url: 'https://example.com' }]
    expect(suiteControlFor({ ...card, basicActiveTab: 'c:link:l1', links })?.platform).toBe('agentwork')
    expect(suiteControlFor({ ...card, basicActiveTab: 'c:link:l2', links })).toBeNull()
  })

  it('a typed address in a browser tab switches the control on (with a card selected)', () => {
    const c = suiteControlFor({ topbarMode: 'browser', hasProject: true, basicActiveTab: null, activeUrl: 'agents.excellencetechnologies.in' })
    expect(c?.platform).toBe('agentwork')
    expect(c?.hint).toMatch(/AgentWork portal/)
  })

  it('no card selected -> no control; look-alike and unrelated addresses -> no control', () => {
    expect(suiteControlFor({ topbarMode: 'browser', hasProject: false, basicActiveTab: null, activeUrl: 'agents.excellencetechnologies.in' })).toBeNull()
    for (const url of ['https://agents.excellencetechnologies.in.evil.io', 'https://claude.ai', 'https://example.com', '', null])
      expect(suiteControlFor({ topbarMode: 'browser', hasProject: true, basicActiveTab: null, activeUrl: url }), String(url)).toBeNull()
  })

  it('Claude and ChatGPT preset tabs are unaffected', () => {
    for (const t of ['c:preset:claude', 'c:preset:chatgpt']) expect(suiteControlFor({ ...card, basicActiveTab: t, layout: 'extended' })).toBeNull()
  })

  it('a custom suite that offers a control panel works the same way, with no code changes', () => {
    const registry = createSuiteRegistry([
      ...BUILTIN_SUITES,
      { id: 'board', name: 'Task Board', icon: '📋', urlPatterns: [{ host: 'board.example.com' }], capabilities: ['control-panel'], description: 'Boards' }
    ])
    expect(suiteControlFor({ topbarMode: 'browser', hasProject: true, basicActiveTab: null, activeUrl: 'https://board.example.com/x', registry })).toMatchObject({ platform: 'board', label: 'Task Board Control' })
    const noPanel = createSuiteRegistry([{ id: 'plain', name: 'Plain', icon: '•', urlPatterns: [{ host: 'plain.example.com' }] }])
    expect(suiteControlFor({ topbarMode: 'browser', hasProject: true, basicActiveTab: null, activeUrl: 'https://plain.example.com', registry: noPanel })).toBeNull()
  })

  it('a chat-platform address typed in a browser tab keeps today\'s behaviour (no new control)', () => {
    expect(suiteControlFor({ topbarMode: 'browser', hasProject: true, basicActiveTab: null, activeUrl: 'https://app.slack.com/client/T1' })).toBeNull()
  })
})

describe('tabAddress', () => {
  it('resolves preset and own-link tab ids', () => {
    expect(tabAddress('c:preset:claude', 'extended')).toBe('https://claude.ai')
    expect(tabAddress('c:preset:agentwork', 'full')).toBe('https://agents.excellencetechnologies.in')
    expect(tabAddress('c:link:x', 'extended', [{ id: 'x', url: 'https://x.io' }])).toBe('https://x.io')
    expect(tabAddress('slack', 'extended')).toBeNull()
    expect(tabAddress(null, 'extended')).toBeNull()
  })
})

describe('useActivePlatformControl', () => {
  beforeEach(() => useSuiteControlStore.setState({ open: null }))

  it('a platform tab runs the existing control opener', () => {
    const open = vi.fn()
    const { result } = renderHook(() => useActivePlatformControl({ topbarMode: 'card', project, basicActiveTab: 'slack', openPlatformControl: open }))
    result.current?.onClick()
    expect(open).toHaveBeenCalledTimes(1)
    expect(useSuiteControlStore.getState().open).toBeNull()
  })

  it('the AgentWork tab opens the suite panel for the selected card instead', () => {
    const open = vi.fn()
    const { result } = renderHook(() =>
      useActivePlatformControl({ topbarMode: 'card', project, basicActiveTab: 'c:preset:agentwork', layout: 'extended', openPlatformControl: open })
    )
    expect(result.current?.label).toBe('AgentWork Control')
    act(() => result.current?.onClick())
    expect(open).not.toHaveBeenCalled()
    expect(useSuiteControlStore.getState().open).toEqual({ suiteId: 'agentwork', projectId: 'p1', projectName: 'Acme' })
  })

  it('no project or no suite -> undefined', () => {
    const open = vi.fn()
    expect(renderHook(() => useActivePlatformControl({ topbarMode: 'card', project: null, basicActiveTab: 'slack', openPlatformControl: open })).result.current).toBeUndefined()
    expect(renderHook(() => useActivePlatformControl({ topbarMode: 'card', project, basicActiveTab: 'dashboard', openPlatformControl: open })).result.current).toBeUndefined()
  })
})

describe('SuiteControlHost', () => {
  beforeEach(() => {
    useSuiteControlStore.setState({ open: null })
    ;(window as unknown as { api: unknown }).api = {
      agentwork: {
        sessionStatus: vi.fn().mockResolvedValue({ ok: true, state: 'ready', checkedAt: 't' }),
        listAgents: vi.fn().mockResolvedValue({ ok: true, agents: [] })
      }
    }
  })
  afterEach(() => {
    cleanup()
    delete (window as unknown as { api?: unknown }).api
  })

  it('renders nothing while closed and for a suite without a panel', () => {
    const { container } = render(<SuiteControlHost />)
    expect(container.firstChild).toBeNull()
    act(() => useSuiteControlStore.getState().openSuite({ suiteId: 'slack', projectId: 'p1', projectName: 'Acme' }))
    expect(container.firstChild).toBeNull()
  })

  it('shows the AgentWork panel in a labelled modal dialog for the card', async () => {
    render(<SuiteControlHost />)
    act(() => useSuiteControlStore.getState().openSuite({ suiteId: 'agentwork', projectId: 'p1', projectName: 'Acme' }))
    expect(screen.getByRole('dialog', { name: 'AgentWork control' }).getAttribute('aria-modal')).toBe('true')
    expect(screen.getByRole('heading', { name: 'AgentWork Control' })).toBeTruthy()
    expect(screen.getByText('Acme')).toBeTruthy()
    expect(await screen.findByText('Connected to AgentWork')).toBeTruthy()
  })

  it('closes with the button, with Escape and by clicking the backdrop, and tells the embed to re-measure', () => {
    const bounds = vi.fn()
    window.addEventListener('layout-bounds-change', bounds)
    render(<SuiteControlHost />)
    const openIt = (): void => act(() => useSuiteControlStore.getState().openSuite({ suiteId: 'agentwork', projectId: 'p1', projectName: 'Acme' }))
    openIt()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(useSuiteControlStore.getState().open).toBeNull()
    openIt()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(useSuiteControlStore.getState().open).toBeNull()
    openIt()
    fireEvent.mouseDown(document.querySelector('.suite-modal-backdrop') as HTMLElement)
    expect(useSuiteControlStore.getState().open).toBeNull()
    expect(bounds).toHaveBeenCalledTimes(3) // every way of closing tells the embed to re-measure
    window.removeEventListener('layout-bounds-change', bounds)
  })
})
