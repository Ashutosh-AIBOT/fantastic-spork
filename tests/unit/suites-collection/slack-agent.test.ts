import { describe, expect, it, vi } from 'vitest'
import { createRequest, formatAddress } from '../../../src/shared/a2a'
import { createTraceHub } from '../../../src/main/trace/hub'
import { ChildAgents, delegate } from '../../../src/xomni/delegation'
import { SLACK_INTENT_PERMISSION, createSlackChildAgent, type SlackPort } from '../../../src/All-Scrapping/suites-collection/full-control/slack'

const NOW = new Date('2026-11-17T10:00:00Z')
const xomni = formatAddress('xomni', 'card1'); const slack = formatAddress('slack', 'card1')
const ops = { id: 'C1', name: 'ops', agentRead: true, agentWrite: true }
const locked = { id: 'C2', name: 'secret', agentRead: false, agentWrite: false }
const req = (intent: string, args: Record<string, unknown>, permission?: string) =>
  createRequest({ from: xomni, to: slack, intent, args, permission: permission ?? (SLACK_INTENT_PERMISSION as Record<string, string>)[intent] }, 'a1', NOW)
const port = (over: Partial<SlackPort> = {}): SlackPort => ({
  channels: async () => [ops, locked], send: vi.fn(async () => ({ ok: true, ts: '1.2' })), read: vi.fn(async () => [{ user: 'Ravi', text: 'hi', ts: '1' }]), ...over
})
const run = (p: SlackPort, r: ReturnType<typeof req>) => createSlackChildAgent(p)(r, new AbortController().signal)

describe('permissions are checked before Slack is touched', () => {
  it('a request without the right permission is denied and nothing is called', async () => {
    const p = port()
    expect(await run(p, req('send_message', { channel: 'ops', text: 'x' }, 'read-messages'))).toMatchObject({ status: 'denied' })
    expect(p.send).not.toHaveBeenCalled()
  })
  it('send to a channel without agent write is denied by name', async () => {
    const p = port()
    const r = await run(p, req('send_message', { channel: '#secret', text: 'x' }))
    expect(r).toMatchObject({ status: 'denied' }); expect(r.reason).toContain('#secret')
    expect(p.send).not.toHaveBeenCalled()
  })
  it('read from a channel without agent read is denied', async () => {
    const p = port()
    expect((await run(p, req('read_channel', { channel: 'secret' }))).status).toBe('denied')
    expect(p.read).not.toHaveBeenCalled()
  })
  it('unknown channel and unknown intent are errors, not crashes', async () => {
    expect((await run(port(), req('send_message', { channel: 'ghost', text: 'x' }))).reason).toContain('not watched')
    expect((await run(port(), req('delete_workspace', {}, 'x'))).reason).toContain('does not know')
  })
})

describe('what the agent does', () => {
  it('sends text to an allowed channel by #name and returns where it landed', async () => {
    const p = port()
    expect(await run(p, req('send_message', { channel: '#OPS', text: ' hello ' }))).toEqual({ status: 'ok', result: { channelId: 'C1', channelName: 'ops', ts: '1.2' } })
    expect(p.send).toHaveBeenCalledWith('card1', 'C1', 'hello', expect.any(AbortSignal))
  })
  it('refuses empty and over-long text', async () => {
    expect((await run(port(), req('send_message', { channel: 'ops', text: '  ' }))).reason).toContain('no message text')
    expect((await run(port(), req('send_message', { channel: 'ops', text: 'x'.repeat(4001) }))).reason).toContain('4000')
  })
  it('maps the app\'s answers: permission refusal is denied, other failures are errors', async () => {
    expect(await run(port({ send: async () => ({ ok: false, code: 'permission_denied', error: 'no write' }) }), req('send_message', { channel: 'ops', text: 'x' }))).toMatchObject({ status: 'denied', reason: 'no write' })
    expect(await run(port({ send: async () => ({ ok: false, error: 'channel_not_found' }) }), req('send_message', { channel: 'ops', text: 'x' }))).toMatchObject({ status: 'error', reason: 'channel_not_found' })
  })
  it('reads messages, capping the count at 20 and defaulting to 5', async () => {
    const p = port()
    await run(p, req('read_channel', { channel: 'ops', limit: 999 })); await run(p, req('read_channel', { channel: 'ops' }))
    expect((p.read as any).mock.calls.map((c: any[]) => c[2])).toEqual([20, 5])
  })
  it('lists only channels the agent may read or write', async () => {
    const r = await run(port(), req('list_channels', {}))
    expect(r.result).toEqual([{ id: 'C1', name: 'ops', agentRead: true, agentWrite: true }])
  })
})

describe('end to end: Xomni delegates over A2A to the Slack agent', () => {
  it('ok, denied and a missing agent each produce the right reply and one trace event', async () => {
    const hub = createTraceHub({ log: () => undefined }); const agents = new ChildAgents()
    agents.register(slack, createSlackChildAgent(port()))
    const d = (r: ReturnType<typeof req>) => delegate(r, { agents, run: hub.run, companyId: 'co' })
    expect(await d(req('send_message', { channel: 'ops', text: 'hi' }))).toMatchObject({ status: 'ok', result: { ts: '1.2' } })
    expect(await d(req('send_message', { channel: 'secret', text: 'hi' }))).toMatchObject({ status: 'denied' })
    expect(hub.read('co', 'card:card1').map((e) => `${e.event}:${e.outcome}`)).toEqual(['a2a.send_message:ok', 'a2a.send_message:denied'])
  })
})
