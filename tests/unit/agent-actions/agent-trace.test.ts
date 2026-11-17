import { describe, expect, it, vi } from 'vitest'
import { executeAgentAction } from '../../../src/main/dashboard/agent-actions'
import { traceHub } from '../../../src/main/trace'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const project = (id: string, powers?: any, agentWrite = true): any => ({
  id, companyId: 'co-agent-trace', name: 'P', profileId: 'p', teamId: 'T', powers,
  sources: [{ id: 's', platform: 'slack', enabled: true, role: 'client', channels: [{ id: 'C1', name: 'ops', agentWrite }] }]
})
const events = (id: string) => traceHub.read('co-agent-trace', `card:${id}`)

describe('every Xomni action leaves one trace event', () => {
  it('a successful send is ok, under the card and the global view, with no message text', async () => {
    const chatService = { sendMessage: async () => ({ ok: true, message: { ts: '1' } }) } as any
    await executeAgentAction({ type: 'send_slack', targetChannels: ['ops'], text: 'the secret launch plan' }, { projectId: 'a1', project: project('a1'), chatService })
    expect(events('a1')).toMatchObject([{ event: 'agent.send_slack', outcome: 'ok', controller: 'xomni', cardId: 'a1', companyId: 'co-agent-trace' }])
    expect(JSON.stringify(events('a1'))).not.toContain('secret launch plan')
    expect(traceHub.read('co-agent-trace', 'global').some((e) => e.cardId === 'a1')).toBe(true)
  })
  it('a refusal for a missing agent-write permission is denied', async () => {
    await executeAgentAction({ type: 'generate_ai_reply', channelNameOrId: 'ops' }, { projectId: 'a2', project: project('a2', undefined, false) })
    expect(events('a2')).toMatchObject([{ event: 'agent.generate_ai_reply', outcome: 'denied' }])
  })
  it('a card with no powers is denied with the reason', async () => {
    await executeAgentAction({ type: 'trigger_scrape' }, { projectId: 'a3', project: project('a3', {}) })
    const [e] = events('a3')
    expect(e.outcome).toBe('denied'); expect(e.reason).toContain('no powers yet')
  })
  it('a failure is an error with the real reason', async () => {
    const syncEngine = { syncProject: async () => { throw new Error('Slack is down') } } as any
    await executeAgentAction({ type: 'trigger_scrape' }, { projectId: 'a4', project: project('a4'), syncEngine })
    expect(events('a4')).toMatchObject([{ event: 'agent.trigger_scrape', outcome: 'error' }])
    expect(events('a4')[0].reason).toContain('Slack is down')
  })
  it('help and unknown actions: help is ok, an unknown action writes nothing', async () => {
    await executeAgentAction({ type: 'show_help' }, { projectId: 'a5', project: project('a5') })
    expect(events('a5').map((e) => e.outcome)).toEqual(['ok'])
    await executeAgentAction({ type: 'nope' } as never, { projectId: 'a6', project: project('a6') })
    expect(events('a6')).toEqual([])
  })
  it('another working space never sees these events', async () => {
    await executeAgentAction({ type: 'show_help' }, { projectId: 'a7', project: project('a7') })
    expect(traceHub.read('other-company', 'card:a7')).toEqual([])
  })
})
