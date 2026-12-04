// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardCommonPage, isCommonTab, withCommonRows } from '../../src/renderer/src/components/smart-ai'
import { WorkspaceFrame } from '../../src/renderer/src/components/smart-ai/report/WorkspaceFrame'
import { useWorkspaceStore } from '../../src/renderer/src/lib/workspace/use-workspace'
import type { WorkItem, WorkItemMeta } from '../../src/shared/workspace'

const item = (o: Partial<WorkItem> = {}): WorkItem => ({ id: 'paper', kind: 'newspaper', title: 'Morning paper', icon: '📰', format: 'html', body: '<b data-bind="goal.headline"></b>', createdBy: 'hermes', createdAt: 1, updatedAt: 2, pinTo: ['all'], ...o })
const meta = (i: WorkItem): WorkItemMeta => { const { body, ...m } = i; return { ...m, bytes: body.length } }
const list = vi.fn(); const get = vi.fn(); const save = vi.fn(); const del = vi.fn()
beforeEach(() => {
  list.mockReset().mockResolvedValue({ ok: true, value: [meta(item())] }); get.mockReset().mockResolvedValue({ ok: true, value: item() })
  save.mockReset().mockResolvedValue({ ok: true, value: item() }); del.mockReset().mockResolvedValue({ ok: true, value: true })
  useWorkspaceStore.setState({ items: [] })
  Object.assign(window, { api: { collections: { workspaceList: list, workspaceGet: get, workspaceSave: save, workspaceDelete: del, reportWorkDay: async () => ({ ok: true, value: { events: [] } }), reportWorkRecent: async () => ({ ok: true, value: [] }), reportFeed: async () => ({ ok: false, error: 'x' }) }, people: { data: async () => ({ ok: true, value: { values: {}, entries: [] } }) } } })
})
afterEach(cleanup)

describe('Xomni Workspace', () => {
  it('is its own sidebar group on every card, All items first, then one row per pinned item', () => {
    const g = withCommonRows([{ id: 'start', title: 'Start', items: [] }], 'x', () => undefined, { pending: 0, failedJobs: 0, errorsToday: 0, workspace: [{ id: 'card-ws:paper', title: 'Morning paper', icon: '📰' }] }, 'p').find((x) => x.id === 'xomni-workspace')!
    expect(g.title).toMatch(/Xomni Workspace/); expect(g.items.map((i) => i.label)).toEqual(['All items', 'Skills & Evolution', 'Issues & Improvements', 'Agent Files', 'Morning paper'])
    expect(isCommonTab('card-workspace') && isCommonTab('card-ws:paper')).toBe(true)
  })
  it('lists the items, lets you choose where each shows, and deletes only after a second click', async () => {
    render(<CardCommonPage tab="card-workspace" />)
    expect(await screen.findByTestId('ws-item-paper')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Sidebar row of Morning paper'), { target: { value: 'none' } })
    await waitFor(() => expect(save).toHaveBeenCalledWith({ id: 'paper', pinTo: [] }))
    fireEvent.click(screen.getByTestId('ws-delete-paper')); expect(del).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('ws-confirm-paper')); await waitFor(() => expect(del).toHaveBeenCalledWith('paper'))
  })
  it('says what to do when it is empty, and opens an item inside the page with a way back', async () => {
    list.mockResolvedValue({ ok: true, value: [] }); render(<CardCommonPage tab="card-workspace" />)
    expect((await screen.findByTestId('ws-empty')).textContent).toMatch(/Ask Xomni/); cleanup()
    list.mockResolvedValue({ ok: true, value: [meta(item())] }); render(<CardCommonPage tab="card-workspace" />)
    fireEvent.click(await screen.findByTestId('ws-open-paper')); expect(await screen.findByTestId('ws-frame')).toBeTruthy()
    fireEvent.click(screen.getByTestId('ws-back')); expect(await screen.findByTestId('ws-item-paper')).toBeTruthy()
  })
  it('an item page runs in a sandbox with scripts only and no way into the app', async () => {
    render(<CardCommonPage tab="card-ws:paper" />)
    const f = await screen.findByTestId('ws-frame') as HTMLIFrameElement
    expect(f.getAttribute('sandbox')).toBe('allow-scripts'); expect(f.getAttribute('sandbox')).not.toMatch(/same-origin|top-navigation|forms|popups/)
    expect(f.getAttribute('srcdoc')).toContain("default-src 'none'")
  })
  it('a deleted item says so instead of showing an empty frame', async () => {
    get.mockResolvedValue({ ok: false, error: 'No such item.' }); render(<CardCommonPage tab="card-ws:gone" />)
    expect((await screen.findByTestId('ws-missing')).textContent).toMatch(/deleted/)
  })
})

describe('the frame bridge', () => {
  const ask = (frame: HTMLIFrameElement, key: string, source: unknown = frame.contentWindow): void => { act(() => { window.dispatchEvent(new MessageEvent('message', { data: { cosmic: 'get', id: 7, key }, source: source as Window })) }) }
  it('answers allowed names with real values, anything else with null, and ignores other windows', () => {
    render(<WorkspaceFrame item={item()} data={{ 'goal.headline': 'Protect my family', 'goal.stage.1.pct': 40, 'secret.key': 'sk-123' }} />)
    const f = screen.getByTestId('ws-frame') as HTMLIFrameElement; const post = vi.spyOn(f.contentWindow!, 'postMessage')
    ask(f, 'goal.headline'); expect(post).toHaveBeenLastCalledWith({ cosmic: 'value', id: 7, value: 'Protect my family' }, '*')
    ask(f, 'goal.stage.1.pct'); expect(post).toHaveBeenLastCalledWith({ cosmic: 'value', id: 7, value: 40 }, '*')
    ask(f, 'secret.key'); expect(post).toHaveBeenLastCalledWith({ cosmic: 'value', id: 7, value: null }, '*')
    post.mockClear(); ask(f, 'goal.headline', window); expect(post).not.toHaveBeenCalled()
  })
})

describe('making an item by hand (B-11)', () => {
  it('New item sends the title, kind, Markdown body and "every card"; an empty title is not sent', async () => {
    render(<CardCommonPage tab="card-workspace" />)
    fireEvent.click(await screen.findByTestId('ws-new')); fireEvent.click(screen.getByTestId('ws-new-save')); expect(save).not.toHaveBeenCalled(); expect((await screen.findByTestId('ws-new-error')).textContent).toMatch(/title/i)
    fireEvent.change(screen.getByTestId('ws-new-title'), { target: { value: 'My plan' } }); fireEvent.change(screen.getByTestId('ws-new-kind'), { target: { value: 'report' } }); fireEvent.change(screen.getByTestId('ws-new-body'), { target: { value: '# Plan\n- one' } })
    fireEvent.click(screen.getByTestId('ws-new-save'))
    await waitFor(() => expect(save).toHaveBeenCalledWith({ title: 'My plan', kind: 'report', format: 'md', body: '# Plan\n- one', pinTo: ['all'] }))
  })
  it('the Today newspaper starter makes an HTML item bound to real values', async () => {
    render(<CardCommonPage tab="card-workspace" />); fireEvent.click(await screen.findByTestId('ws-new')); fireEvent.click(screen.getByTestId('ws-starter-paper'))
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.objectContaining({ title: 'Today newspaper', kind: 'newspaper', format: 'html', pinTo: ['all'] })))
  })
})
