// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ToolboxConnectorsPage, ToolboxListPage } from '../../src/renderer/src/components/toolbox'
import { COMMON_TABS, isCommonTab } from '../../src/renderer/src/components/smart-ai'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'

const view = (on: boolean) => ({ enabled: true, apis: 2, mcps: 1, tools: ['findApi', 'findMcp', 'connector', 'web', 'deep'].map((key) => ({ key, on, inherited: true })) })
afterEach(cleanup)
const mockApi = (extra: Record<string, unknown> = {}) => { (window as unknown as { api: unknown }).api = { collections: { toolboxView: async () => ({ ok: true, value: view(true) }), toolboxSet: vi.fn(async () => ({ ok: true, value: view(false) })), toolboxRefresh: vi.fn(async () => ({ ok: true, value: { apis: 2, mcps: 1, errors: [] } })), toolboxUpdate: async () => ({ ok: true, value: [] }), toolboxSearch: async () => ({ ok: true, value: { indexedAt: 0, total: 0, categories: [], results: [] } }), ...extra } } }

describe('Toolbox pages', () => {
  it('the three pages are common tabs of every card', () => { for (const t of ['card-toolbox-apis', 'card-toolbox-mcp', 'card-toolbox-connectors']) expect(isCommonTab(t)).toBe(true); expect(COMMON_TABS.tbApis).toBe('card-toolbox-apis') })
  it('the APIs page searches the list, shows entries with links and flips the card switch', async () => {
    const search = vi.fn(async () => ({ ok: true, value: { indexedAt: 1, total: 1, categories: [{ name: 'Animals', count: 1 }], results: [{ id: 'a/cat', name: 'Cat Facts', description: 'Daily cat facts', category: 'Animals', link: 'https://cat.example', score: 1, auth: 'none', https: true }] } }))
    mockApi({ toolboxSearch: search }); useCurrentCard.setState({ ctx: { ...useCurrentCard.getState().ctx, cardId: 'c1', label: 'My card' } })
    render(<ToolboxListPage kind="api" />)
    expect((await screen.findByTestId('toolbox-entry')).textContent).toContain('Cat Facts'); expect(screen.getByText('Cat Facts').getAttribute('href')).toBe('https://cat.example')
    fireEvent.change(screen.getByTestId('toolbox-search'), { target: { value: 'cat' } }); await waitFor(() => expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'api', query: 'cat' })))
    fireEvent.click(await screen.findByTestId('toolbox-page-switch')); await waitFor(() => expect((window as unknown as { api: { collections: { toolboxSet: { mock: { calls: unknown[][] } } } } }).api.collections.toolboxSet.mock.calls[0]![0]).toEqual({ cardKey: 'c1', key: 'findApi', on: false }))
  })
  it('the connectors page tells the truth: not installed, token not saved, writes need approval', async () => {
    mockApi({ toolboxConnectors: async () => ({ ok: true, value: { installed: false, tokenSaved: false, actions: [{ provider: 'github', operation: 'list_issues', read: true }, { provider: 'github', operation: 'create_issue', read: false }] } }) })
    render(<ToolboxConnectorsPage />)
    const st = await screen.findByTestId('connector-status'); expect(st.textContent).toContain('not installed yet'); expect(st.textContent).toContain('not saved')
    expect(screen.getByText(/needs your approval/)).toBeTruthy(); expect(screen.getByText(/read — allowed/)).toBeTruthy()
  })
})

describe('GitHub token form', () => {
  it('saves and removes the token and never shows it back', async () => {
    const tokenFn = vi.fn(async (r: { token?: string; clear?: boolean }) => ({ ok: true, value: { tokenSaved: !r.clear } }))
    mockApi({ toolboxConnectors: async () => ({ ok: true, value: { installed: true, tokenSaved: false, actions: [] } }), toolboxToken: tokenFn })
    render(<ToolboxConnectorsPage />)
    const input = await screen.findByTestId('github-token') as HTMLInputElement; expect(input.type).toBe('password')
    fireEvent.change(input, { target: { value: 'ghp_abcdefgh' } }); fireEvent.click(screen.getByTestId('github-token-save'))
    await waitFor(() => expect(screen.getByTestId('github-token-msg').textContent).toContain('saved')); expect(tokenFn).toHaveBeenCalledWith({ token: 'ghp_abcdefgh' }); expect(input.value).toBe('')
    fireEvent.click(await screen.findByTestId('github-token-clear')); await waitFor(() => expect(screen.getByTestId('github-token-msg').textContent).toContain('removed'))
  })
})

import { SourcePanel } from '../../src/renderer/src/components/toolbox'
describe('Source panel', () => {
  const src = (over: Record<string, unknown> = {}) => ({ name: 'public-apis', sha: 'abcdef123456', checkedAt: 1, status: 'checked', inUseSha: undefined, risk: 'medium', summary: 'ok to use', needsLicenseConfirm: false, ok: true, items: [{ id: 'obfuscation', status: 'pass', detail: 'clean' }], ...over })
  it('downloads and checks, shows the checks, and only approves a passing version', async () => {
    const calls: Array<{ action: string }> = []
    mockApi({ toolboxUpdate: async (r: { action: string }) => { calls.push(r); return { ok: true, value: [r.action === 'list' ? src({ checkedAt: 0, sha: '' }) : src()] } } })
    render(<SourcePanel name="public-apis" />)
    await waitFor(() => expect(screen.getByTestId('source-inuse').textContent).toContain('none yet')); expect(screen.queryByTestId('source-approve')).toBeNull()
    fireEvent.click(screen.getByTestId('source-check')); await waitFor(() => expect(screen.getByTestId('source-risk').textContent).toContain('abcdef12'))
    fireEvent.click(screen.getByText('Show checks')); expect(screen.getByTestId('source-checks').textContent).toContain('obfuscation')
    fireEvent.click(screen.getByTestId('source-approve')); await waitFor(() => expect(calls.at(-1)!.action).toBe('approve'))
  })
  it('a failed check cannot be approved; a changed licence needs the tick', async () => {
    mockApi({ toolboxUpdate: async () => ({ ok: true, value: [src({ ok: false, risk: 'high' })] }) })
    const a = render(<SourcePanel name="public-apis" />); expect((await screen.findByTestId('source-approve') as HTMLButtonElement).disabled).toBe(true); a.unmount()
    mockApi({ toolboxUpdate: async () => ({ ok: true, value: [src({ needsLicenseConfirm: true })] }) }); render(<SourcePanel name="public-apis" />)
    const btn = await screen.findByTestId('source-approve') as HTMLButtonElement; expect(btn.disabled).toBe(true); fireEvent.click(screen.getByTestId('source-license').querySelector('input')!); expect(btn.disabled).toBe(false)
  })
})

describe('Gateway box', () => {
  it('shows the state and starts the gateway', async () => {
    const gw = vi.fn(async (r: { action: string }) => ({ ok: true, value: { image: true, running: r.action === 'start' } }))
    mockApi({ toolboxConnectors: async () => ({ ok: true, value: { installed: true, tokenSaved: true, gateway: { image: true, running: false }, actions: [] } }), toolboxGateway: gw })
    render(<ToolboxConnectorsPage />)
    expect((await screen.findByTestId('gateway-state')).textContent).toContain('ready'); fireEvent.click(screen.getByTestId('gateway-start'))
    await waitFor(() => expect(screen.getByTestId('gateway-state').textContent).toContain('running')); expect(gw).toHaveBeenCalledWith({ action: 'start' })
  })
})

describe('List page shows everything', () => {
  it('shows the total, category counts, filters and pages cleanly with 25/50/100 page sizes', async () => {
    const entry = (i: number) => ({ id: `a/${i}`, name: `Api ${i}`, description: 'd', category: 'Animals', link: `https://a${i}.com`, score: 0, auth: 'none', https: true })
    const search = vi.fn(async (r: { offset?: number; limit?: number }) => {
      const off = r.offset ?? 0
      const lim = r.limit ?? 50
      return {
        ok: true,
        value: {
          indexedAt: 1,
          total: 120,
          categories: [{ name: 'Animals', count: 100 }, { name: 'Weather', count: 20 }],
          results: Array.from({ length: Math.max(0, Math.min(lim, 120 - off)) }, (_v, i) => entry(off + i))
        }
      }
    })
    mockApi({ toolboxSearch: search }); render(<ToolboxListPage kind="api" />)
    await waitFor(() => expect(screen.getByTestId('toolbox-count').textContent).toContain('120 found · showing 1–50'))
    expect((screen.getByTestId('toolbox-category') as HTMLSelectElement).textContent).toContain('Weather (20)'); expect(screen.getAllByTestId('toolbox-entry')).toHaveLength(50)
    expect(screen.getByTestId('paged-rows-page').textContent).toBe('Page 1 of 3 · 120 items')
    fireEvent.click(screen.getByText('Next →'))
    await waitFor(() => expect(screen.getByTestId('toolbox-count').textContent).toContain('120 found · showing 51–100'))
    fireEvent.change(screen.getByTestId('paged-rows-size'), { target: { value: '25' } })
    await waitFor(() => expect(screen.getAllByTestId('toolbox-entry')).toHaveLength(25))
    expect(screen.getByTestId('paged-rows-page').textContent).toBe('Page 1 of 5 · 120 items')
    fireEvent.change(screen.getByTestId('toolbox-auth'), { target: { value: 'none' } }); await waitFor(() => expect(search).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'api', auth: 'none', offset: 0 })))
  })
})
