// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useChatSession } from '../../src/renderer/src/components/agents/use-chat-session'
import { INTERRUPTED, markInterrupted, MAX_PARALLEL, runLimited, settleStored } from '../../src/renderer/src/lib/chats/jobs'
import { convKey, getConv, latestConvId, listConvs, saveConv, summaryOf, sysDayId } from '../../src/renderer/src/lib/chats/conversations'

const k = convKey('card', 'p9')
const user = (text: string, id = 1) => ({ id, mine: true, text })
const bot = (text: string, id = 2) => ({ id, mine: false, text })

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('each mode has its own chats; System has one per day', () => {
  it('chats are listed per mode; a chat saved without a mode is a Chat', () => {
    saveConv(k, 'n1', [user('hello')], 1000)
    saveConv(k, 'g1', [user('earn money')], 2000, 'goals')
    saveConv(k, 'sys-2026-11-28', [user('what ran?'), bot('**Morning routine ran**\nall fine')], 3000, 'system')
    expect(listConvs(k, 'normal').map((c) => c.id)).toEqual(['n1'])
    expect(listConvs(k, 'goals').map((c) => c.id)).toEqual(['g1'])
    expect(listConvs(k, 'system').map((c) => c.id)).toEqual(['sys-2026-11-28'])
    expect(listConvs(k)).toHaveLength(3)
    expect(latestConvId(k, 'goals')).toBe('g1')
  })
  it('a System day: titled by its date, with a one-line summary of how it went', () => {
    saveConv(k, 'sys-2026-11-28', [user('what ran?'), bot('**Morning routine ran**\nall fine')], 3000, 'system')
    const c = getConv(k, 'sys-2026-11-28')!
    expect(c.title).toBe('System · 2026-11-28'); expect(c.summary).toBe('Morning routine ran')
    expect(summaryOf([user('q'), { ...bot('Working…', 3), job: { mode: 'system', status: 'working' } }])).toBe('')
    expect(sysDayId(new Date(2026, 10, 9))).toBe('sys-2026-11-09')
  })
  it('switching mode opens that mode\'s latest chat; System opens today\'s; New chat in System stays on today', () => {
    saveConv(k, 'g1', [user('goal one')], 5000, 'goals')
    const { result } = renderHook(() => useChatSession('card', 'p9'))
    expect(result.current.mode).toBe('normal')
    act(() => result.current.setMode('goals')); expect(result.current.session).toBe('g1')
    act(() => result.current.setMode('system')); expect(result.current.session).toBe(sysDayId())
    act(() => result.current.newChat()); expect(result.current.session).toBe(sysDayId())
    act(() => result.current.setMode('normal')); expect(result.current.session).not.toBe('g1'); expect(result.current.session).not.toBe(sysDayId())
    expect(localStorage.getItem('cosmic:chat-mode:p9')).toBe('normal')
  })
})

describe('jobs survive closing the chat and the app, and run at most three at once', () => {
  const job = (id: number, status: 'working' | 'done') => ({ id, mine: false, text: 'Working…', job: { mode: 'goals' as const, status } })
  it('a job still "working" with no live run is shown as interrupted; a live one is left alone', () => {
    const out = markInterrupted([job(5, 'working'), job(6, 'working'), job(7, 'done')], new Set([6]))
    expect(out[0]).toMatchObject({ text: INTERRUPTED, job: { status: 'error' } }); expect(out[1]!.text).toBe('Working…'); expect(out[2]!.job!.status).toBe('done')
  })
  it('a finished job is written into the saved chat even when another chat is open', () => {
    saveConv(k, 'g1', [user('goal'), job(5, 'working')], 1000, 'goals')
    settleStored(k, 'g1', 5, '**Goal** done', 'done', 'goals')
    expect(getConv(k, 'g1')!.msgs[1]).toMatchObject({ text: '**Goal** done', job: { status: 'done' } })
    settleStored(k, 'nope', 5, 'x', 'done', 'goals') // an unknown chat is ignored
  })
  it('at most MAX_PARALLEL jobs run together; the rest wait and still finish', async () => {
    let now = 0, peak = 0; const gates: Array<() => void> = []
    const task = () => runLimited(async () => { now++; peak = Math.max(peak, now); await new Promise<void>((r) => gates.push(r)); now-- })
    const all = Promise.all([task(), task(), task(), task(), task()])
    await new Promise((r) => setTimeout(r, 10))
    expect(now).toBe(MAX_PARALLEL); expect(MAX_PARALLEL).toBe(3)
    while (gates.length) { gates.shift()!(); await new Promise((r) => setTimeout(r, 5)) }
    await all
    expect(peak).toBe(3); expect(now).toBe(0)
  })
})

describe('the mode switch lives in the chat list, behind a toggle button, just above "+ New chat", not in the chat itself', () => {
  it('Xomni of a Smart AI card: a "Mode" button reveals Chat / Goals / System inside the left list; the chat area has none', async () => {
    const { render, screen, waitFor, fireEvent } = await import('@testing-library/react')
    const { vi } = await import('vitest')
    const { SmartAiXomni } = await import('../../src/renderer/src/components/smart-ai/SmartAiXomni')
    Object.assign(window, { api: { collections: { agentTraces: vi.fn().mockResolvedValue({ ok: true, value: [] }), activityRead: vi.fn().mockResolvedValue({ ok: true, value: [] }), dayBrainState: vi.fn().mockResolvedValue({ ok: true, value: { draft: null } }) } } })
    render(<SmartAiXomni project={{ id: 'vp-ashutosh-card-profilehome', name: 'Profile Home' } as never} />)
    const left = screen.getByTestId('smart-ai-left')
    expect(screen.queryByTestId('mode-switch')).toBeNull() // hidden until the toggle is clicked
    fireEvent.click(screen.getByTestId('mode-toggle'))
    const sw = screen.getAllByTestId('mode-switch'); expect(sw).toHaveLength(1); expect(left.contains(sw[0]!)).toBe(true)
    const kids = [...left.querySelectorAll('[data-testid="mode-toggle"], [data-testid="mode-switch"], [data-testid="new-chat"]')].map((e) => e.getAttribute('data-testid'))
    expect(kids).toEqual(['mode-toggle', 'mode-switch', 'new-chat'])
    expect(screen.getByTestId('smart-ai-xomni').contains(left)).toBe(true)
    // choosing System/Goals from the sidebar switches the chat (starters appear in the right controls, not left), and closes the picker again
    fireEvent.click(screen.getByTestId('mode-system'))
    expect(screen.queryByTestId('mode-switch')).toBeNull()
    await waitFor(() => expect(screen.getByTestId('quick-digest')).toBeTruthy())
    expect(left.contains(screen.getByTestId('quick-digest'))).toBe(false)
    fireEvent.click(screen.getByTestId('mode-toggle'))
    fireEvent.click(screen.getByTestId('mode-goals'))
    expect(localStorage.getItem('cosmic:chat-mode:vp-ashutosh-card-profilehome')).toBe('goals')
  })
})
