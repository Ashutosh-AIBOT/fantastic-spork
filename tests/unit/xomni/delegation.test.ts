import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRequest, formatAddress } from '../../../src/shared/a2a'
import { createTraceHub } from '../../../src/main/trace/hub'
import { ChildAgents, delegate, mentionChoices, routeMention } from '../../../src/xomni/delegation'

const NOW = new Date('2026-11-17T10:00:00Z')
const xomni = formatAddress('xomni', 'card1')
const slack = formatAddress('slack', 'card1')
const request = (over: Record<string, unknown> = {}) => createRequest({ from: xomni, to: slack, intent: 'send_message', permission: 'send-messages', ...over } as never, 'a1', NOW)

let hub: ReturnType<typeof createTraceHub>
let agents: ChildAgents
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW); hub = createTraceHub({ log: () => undefined }); agents = new ChildAgents() })
afterEach(() => { vi.useRealTimers() })

const deps = (extra: Record<string, unknown> = {}) => ({ agents, run: hub.run, companyId: 'co', ...extra })
const events = () => hub.read('co', 'card:card1')

describe('delegate: every request gets exactly one reply and one trace event', () => {
  it('ok: the child agent answers and the reply comes back to Xomni', async () => {
    agents.register(slack, async () => ({ status: 'ok', result: { ts: '1.2' } }))
    const r = await delegate(request(), deps())
    expect(r).toMatchObject({ corr: 'a1', from: slack, to: xomni, status: 'ok', result: { ts: '1.2' } })
    expect(events()).toMatchObject([{ event: 'a2a.send_message', outcome: 'ok', corr: 'a1', suiteId: 'slack', cardId: 'card1', companyId: 'co' }])
  })
  it('denied by the child agent: reply and trace both say denied with the reason', async () => {
    agents.register(slack, async () => ({ status: 'denied', reason: 'channel not allowed' }))
    expect(await delegate(request(), deps())).toMatchObject({ status: 'denied', reason: 'channel not allowed' })
    expect(events()).toMatchObject([{ outcome: 'denied', reason: 'channel not allowed' }])
  })
  it('error returned by the child agent', async () => {
    agents.register(slack, async () => ({ status: 'error', reason: 'Slack is down' }))
    expect(await delegate(request(), deps())).toMatchObject({ status: 'error', reason: 'Slack is down' })
    expect(events().map((e) => e.outcome)).toEqual(['error'])
  })
  it('a child agent that throws becomes an error reply, never an exception', async () => {
    agents.register(slack, async () => { throw new Error('crashed') })
    expect(await delegate(request(), deps())).toMatchObject({ status: 'error', reason: 'crashed' })
    expect(events().map((e) => e.outcome)).toEqual(['error'])
  })
  it('no agent registered: an error reply that names the address', async () => {
    const r = await delegate(request(), deps())
    expect(r).toMatchObject({ status: 'error' }); expect(r.reason).toContain(slack)
  })
})

describe('refusals before the child agent runs', () => {
  it('the power check denies and the child agent is never called', async () => {
    const handler = vi.fn(async () => ({ status: 'ok' as const }))
    agents.register(slack, handler)
    const r = await delegate(request(), deps({ check: () => 'Power not added: Slack.' }))
    expect(r).toMatchObject({ status: 'denied', reason: 'Power not added: Slack.' })
    expect(handler).not.toHaveBeenCalled()
    expect(events().map((e) => e.outcome)).toEqual(['denied'])
  })
  it('a request that crosses cards is denied', async () => {
    agents.register(formatAddress('slack', 'card2'), async () => ({ status: 'ok' }))
    const r = await delegate(request({ to: formatAddress('slack', 'card2') }), deps())
    expect(r.status).toBe('denied'); expect(r.reason).toContain('cannot cross cards')
  })
  it('a malformed request is denied, not thrown', async () => {
    const r = await delegate({ ...request(), intent: '' }, deps())
    expect(r.status).toBe('denied')
  })
})

describe('deadline and cancel', () => {
  it('a child agent that is too slow ends with a timeout reply at the deadline, and is told to stop', async () => {
    let stopped = false
    agents.register(slack, (_r, signal) => new Promise(() => { signal.addEventListener('abort', () => { stopped = true }) }))
    const p = delegate(request({ deadlineMs: 5000 }), deps())
    await vi.advanceTimersByTimeAsync(5000)
    expect(await p).toMatchObject({ status: 'timeout' })
    expect(stopped).toBe(true); expect(events().map((e) => e.outcome)).toEqual(['timeout'])
  })
  it('cancel from outside gives a cancelled reply and one cancelled event', async () => {
    const c = new AbortController()
    agents.register(slack, () => new Promise(() => undefined))
    const p = delegate(request(), deps({ signal: c.signal }))
    c.abort()
    expect(await p).toMatchObject({ status: 'cancelled' }); expect(events().map((e) => e.outcome)).toEqual(['cancelled'])
  })
  it('the reply carries how long it took', async () => {
    agents.register(slack, async () => { await new Promise((r) => setTimeout(r, 70)); return { status: 'ok' } })
    const p = delegate(request(), deps()); await vi.advanceTimersByTimeAsync(70)
    expect((await p).durationMs).toBe(70)
  })
})

describe('registry and mentions', () => {
  it('refuses a second agent at the same address and removes on unregister', () => {
    const off = agents.register(slack, async () => ({ status: 'ok' }))
    expect(() => agents.register(slack, async () => ({ status: 'ok' }))).toThrow('already registered')
    off(); expect(agents.get(slack)).toBeUndefined()
    expect(() => agents.register(slack, async () => ({ status: 'ok' }))).not.toThrow()
  })
  it('removeCard drops only that card', () => {
    agents.register(slack, async () => ({ status: 'ok' })); agents.register(formatAddress('slack', 'card2'), async () => ({ status: 'ok' }))
    agents.removeCard('card1')
    expect(agents.addresses()).toEqual([formatAddress('slack', 'card2')])
  })
  it('routes @slack only when that card has a Slack agent, and strips the mention', () => {
    agents.register(slack, async () => ({ status: 'ok' }))
    expect(routeMention('@slack tell #ops hi', 'card1', agents)).toEqual({ address: slack, rest: 'tell #ops hi' })
    expect(routeMention('@slack hi', 'card2', agents)).toBeNull()
    expect(routeMention('@teams hi', 'card1', agents)).toBeNull()
    expect(routeMention('no mention', 'card1', agents)).toBeNull()
    expect(routeMention('@slack hi', 'bad id!', agents)).toBeNull()
  })
  it('@ offers only the mentions this card can reach', () => {
    agents.register(slack, async () => ({ status: 'ok' })); agents.register(formatAddress('whatsapp', 'card1'), async () => ({ status: 'ok' })); agents.register(formatAddress('teams', 'card2'), async () => ({ status: 'ok' }))
    expect(mentionChoices('card1', agents)).toEqual(['slack', 'whatsapp'])
  })
})
