import { describe, expect, it, vi } from 'vitest'
import { postViaDirectApiOrBrowser, type DirectDispatchParams } from '../../../src/main/dashboard/direct-dispatch-helper'
import { traceHub } from '../../../src/main/trace'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const params = (over: Record<string, unknown> = {}, cardId = 'card-trace-1'): DirectDispatchParams =>
  ({
    project: { id: cardId, companyId: 'co-trace', profileId: '', teamId: '', name: 'P' },
    browserSource: { platform: 'slack', profileId: '', workspaceId: '' },
    monitor: { channelId: 'C123', channelName: 'ops' },
    text: 'the secret plan nvapi-FAKEFAKEFAKE0000 and more text',
    source: 'manual', workspace: {}, deltaStore: {} as never, toChatMessage: vi.fn(),
    ...over
  }) as unknown as DirectDispatchParams

describe('Slack send leaves a trace', () => {
  it('a refused send (no write permission) is logged as denied under its card, working space and the global view', async () => {
    const res = await postViaDirectApiOrBrowser(params({}, 'card-trace-denied'))
    expect(res.ok).toBe(false)
    const card = traceHub.read('co-trace', 'card:card-trace-denied')
    expect(card).toHaveLength(1)
    expect(card[0]).toMatchObject({ event: 'slack.send_message', outcome: 'denied', suiteId: 'slack-full-control', controller: 'slack', cardId: 'card-trace-denied' })
    expect(traceHub.read('co-trace', 'global').some((e) => e.cardId === 'card-trace-denied')).toBe(true)
    expect(traceHub.read('another-company', 'card:card-trace-denied')).toEqual([])
  })
  it('never stores the message text or secrets, only its length and channel', async () => {
    await postViaDirectApiOrBrowser(params({}, 'card-trace-redact'))
    const stored = JSON.stringify(traceHub.read('co-trace', 'card:card-trace-redact'))
    expect(stored).not.toContain('secret plan')
    expect(stored).not.toContain('nvapi-FAKEFAKEFAKE0000')
    expect(stored).toContain('"chars":')
  })
  it('a send cancelled before it starts is logged as cancelled and does not run', async () => {
    const c = new AbortController(); c.abort()
    await expect(postViaDirectApiOrBrowser(params({}, 'card-trace-cancel'), c.signal)).rejects.toBeTruthy()
    expect(traceHub.read('co-trace', 'card:card-trace-cancel').map((e) => e.outcome)).toEqual(['cancelled'])
  })
})
