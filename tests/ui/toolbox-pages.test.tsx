// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ToolboxConnectorsPage, ToolboxListPage } from '../../src/renderer/src/components/toolbox'
import { COMMON_TABS, isCommonTab } from '../../src/renderer/src/components/smart-ai'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'

const view = (on: boolean) => ({ enabled: true, apis: 2, mcps: 1, tools: ['findApi', 'findMcp', 'connector', 'web', 'deep'].map((key) => ({ key, on, inherited: true })) })
afterEach(cleanup)
const mockApi = (extra: Record<string, unknown> = {}) => { (window as unknown as { api: unknown }).api = { collections: { toolboxView: async () => ({ ok: true, value: view(true) }), toolboxSet: vi.fn(async () => ({ ok: true, value: view(false) })), toolboxRefresh: vi.fn(async () => ({ ok: true, value: { apis: 2, mcps: 1, errors: [] } })), ...extra } } }

describe('Toolbox pages', () => {
  it('the three pages are common tabs of every card', () => { for (const t of ['card-toolbox-apis', 'card-toolbox-mcp', 'card-toolbox-connectors']) expect(isCommonTab(t)).toBe(true); expect(COMMON_TABS.tbApis).toBe('card-toolbox-apis') })
  it('the APIs page searches the list, shows entries with links and flips the card switch', async () => {
    const search = vi.fn(async () => ({ ok: true, value: { indexedAt: 1, results: [{ id: 'a/cat', name: 'Cat Facts', description: 'Daily cat facts', category: 'Animals', link: 'https://cat.example', score: 1, auth: 'none', https: true }] } }))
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
