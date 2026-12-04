// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ScopeAgentChat } from '../../src/renderer/src/components/agents'
import { RightSidebarControls } from '../../src/renderer/src/components/smart-ai/RightSidebarControls'

const ask = vi.fn()
const setup = (aiMode: 'cloud' | 'local' = 'cloud', answer: Record<string, unknown> = {}): void => {
  ask.mockReset(); ask.mockResolvedValue({ ok: true, value: { answer: 'reply', steps: [], ai: true, mode: 'fast', ...answer } })
  ;(window as unknown as { api: unknown }).api = { collections: { agentAsk: ask, aiPoolView: async () => ({ ok: true, value: { mode: aiMode, keys: [], stats: { capacityRpm: 0, ready: 0 }, local: null, lastAnswer: null } }), aiPoolSetMode: async () => ({ ok: true }), activityRead: async () => ({ ok: true, value: [] }) } }
}
const box = (): HTMLTextAreaElement => document.querySelector('textarea') as HTMLTextAreaElement
const type = (v: string): void => { fireEvent.change(box(), { target: { value: v } }) }
const sendKey = (): void => { fireEvent.keyDown(box(), { key: 'Enter' }) }
const mount = (): ReturnType<typeof render> => render(<><RightSidebarControls scope="profile" id="p1" title="x" /><ScopeAgentChat scope="profile" id="p1" title="x" /></>)

beforeEach(() => { try { localStorage.clear() } catch { /* none */ } })
afterEach(cleanup)

describe('answer mode bar and / commands', () => {
  it('typing / lists the four modes first, then budget, api, mcp', async () => {
    setup(); mount(); type('/')
    const names = (await screen.findAllByRole('option').catch(() => [])).map((o) => o.textContent ?? '')
    const text = names.join('|').toLowerCase()
    const order = ['/fast', '/toolkit', '/deep', '/timeline', '/budget', '/api', '/mcp'].map((k) => text.indexOf(k))
    expect(order.every((n) => n >= 0)).toBe(true); expect([...order].sort((a, b) => a - b)).toEqual(order)
  })
  it('picking /deep sets the Deep chip and does not send text; /budget 5m sets 5 min', async () => {
    setup(); mount(); type('/deep'); sendKey()
    await waitFor(() => expect(screen.getByTestId('answer-mode-deep').getAttribute('aria-pressed')).toBe('true'))
    expect(ask).not.toHaveBeenCalled(); expect(box().value).toBe('')
    type('/budget 5m'); sendKey()
    await waitFor(() => expect(screen.getByTestId('answer-mode-deep').textContent).toContain('5 min'))
  })
  it('the chosen mode survives unmount and mount', async () => {
    setup(); const a = mount(); fireEvent.click(screen.getByTestId('answer-mode-toolkit')); a.unmount(); mount()
    expect(screen.getByTestId('answer-mode-toolkit').getAttribute('aria-pressed')).toBe('true')
  })
  it('Deep and Timeline are disabled with the reason in the Local AI mode', async () => {
    setup('local'); mount()
    await waitFor(() => expect((screen.getByTestId('answer-mode-deep') as HTMLButtonElement).disabled).toBe(true))
    expect(screen.getByTestId('answer-mode-timeline').getAttribute('title')).toContain('cloud')
  })
  it('sending asks with mode fast and no slash text; /api sends toolkit with a tool hint', async () => {
    setup(); mount(); type('hello'); sendKey()
    await waitFor(() => expect(ask).toHaveBeenCalledWith({ scope: 'profile', id: 'p1', message: 'hello', mode: 'fast' }))
    type('/api free weather data'); sendKey()
    await waitFor(() => expect(ask).toHaveBeenLastCalledWith(expect.objectContaining({ message: 'free weather data', mode: 'toolkit', toolHint: 'api' })))
  })
  it('a weak fast answer offers Research deeper, which switches the chip to Deep', async () => {
    setup('cloud', { weak: true }); mount(); type('hello'); sendKey()
    fireEvent.click(await screen.findByTestId('research-deeper'))
    await waitFor(() => expect(screen.getByTestId('answer-mode-deep').getAttribute('aria-pressed')).toBe('true'))
  })
})

describe('research progress and timeline', () => {
  it('shows steps with times while researching, a Stop button, the partial label and the timeline', async () => {
    let push: (e: unknown) => void = () => undefined; const cancel = vi.fn(async () => ({ ok: true, value: true }))
    let finish: (v: unknown) => void = () => undefined
    setup(); const api = (window as unknown as { api: { collections: Record<string, unknown> } }).api.collections
    api.onResearchProgress = (cb: (e: unknown) => void) => { push = cb; return () => undefined }; api.researchCancel = cancel
    api.agentAsk = () => new Promise((r) => { finish = r })
    mount(); fireEvent.click(screen.getByTestId('answer-mode-deep')); type('what happened'); sendKey()
    await waitFor(() => expect(screen.getByTestId('agent-typing')).toBeTruthy())
    push({ jobId: 'j1', scope: 'profile', id: 'p1', state: 'running', step: { n: 1, action: 'search_rag', startedAt: Date.UTC(2026, 10, 28, 11, 0, 0), endedAt: Date.UTC(2026, 10, 28, 11, 0, 1), ok: true, note: '' } })
    expect((await screen.findByTestId('research-step')).textContent).toContain('16:30:00'); fireEvent.click(screen.getByTestId('research-stop')); expect(cancel).toHaveBeenCalledWith('j1')
    finish({ ok: true, value: { answer: 'x', steps: [], ai: true, mode: 'timeline', partial: { reason: 'The time budget ended.', at: 1 }, timeline: [{ dateLabel: '20 Nov 2026', eventAt: 1, event: 'It began', source: 'a.com', url: 'https://a.com/x', sourceDate: null, fetchedAt: Date.UTC(2026, 10, 28, 11, 0, 5) }] } })
    expect((await screen.findByTestId('partial-label')).textContent).toContain('time budget'); expect(screen.getByTestId('timeline').textContent).toContain('IST')
  })
})
