// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ScopeAgentChat } from '../../src/renderer/src/components/agents'

const ask = vi.fn()
const setup = (aiMode: 'cloud' | 'local' = 'cloud', answer: Record<string, unknown> = {}): void => {
  ask.mockReset(); ask.mockResolvedValue({ ok: true, value: { answer: 'reply', steps: [], ai: true, mode: 'fast', ...answer } })
  ;(window as unknown as { api: unknown }).api = { collections: { agentAsk: ask, aiPoolView: async () => ({ ok: true, value: { mode: aiMode, keys: [], stats: { capacityRpm: 0, ready: 0 }, local: null, lastAnswer: null } }), aiPoolSetMode: async () => ({ ok: true }), activityRead: async () => ({ ok: true, value: [] }) } }
}
const box = (): HTMLTextAreaElement => screen.getByRole('textbox') as HTMLTextAreaElement
const type = (v: string): void => { fireEvent.change(box(), { target: { value: v } }) }
const sendKey = (): void => { fireEvent.keyDown(box(), { key: 'Enter' }) }
const mount = (): ReturnType<typeof render> => render(<ScopeAgentChat scope="profile" id="p1" title="x" />)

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
    expect(screen.getByTestId('answer-mode-deep').getAttribute('aria-pressed')).toBe('true')
  })
})
