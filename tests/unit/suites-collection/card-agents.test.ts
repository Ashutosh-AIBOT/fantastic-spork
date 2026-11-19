import { describe, expect, it, vi } from 'vitest'
import { createRequest, formatAddress } from '../../../src/shared/a2a'
import { createTraceHub } from '../../../src/main/trace/hub'
import { createSlackPort } from '../../../src/All-Scrapping/suites-collection/full-control/slack'
import { syncCardAgents } from '../../../src/main/dashboard/card-agents'
import { ChildAgents, delegate } from '../../../src/xomni/delegation'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const NOW = new Date('2026-11-17T10:00:00Z')
const project = (powers?: any): any => ({
  id: 'card1', name: 'P', profileId: 'pr', teamId: 'T', powers,
  sources: [
    { id: 's1', platform: 'slack', enabled: true, channels: [{ id: 'C1', name: 'ops', agentRead: true, agentWrite: true }, { id: 'C2', name: 'locked' }] },
    { id: 's2', platform: 'whatsapp', enabled: true, channels: [{ id: 'W1', name: 'mum', agentWrite: true }] },
    { id: 's3', platform: 'slack', enabled: false, channels: [{ id: 'C9', name: 'old', agentWrite: true }] }
  ]
})
const chatService = () => ({
  sendMessage: vi.fn(async (_p: any) => ({ ok: true, message: { ts: '9.9' } })),
  loadMessages: vi.fn(async (_q: any) => ({ messages: [{ userName: 'Ravi', text: 'hey', ts: '1' }] }))
})

describe('createSlackPort', () => {
  it('lists only channels of enabled Slack sources, with their agent flags', async () => {
    const port = createSlackPort({ monitorStore: { listProjects: async () => [project()] }, chatService: chatService() as any })
    expect(await port.channels('card1')).toEqual([{ id: 'C1', name: 'ops', agentRead: true, agentWrite: true }, { id: 'C2', name: 'locked', agentRead: false, agentWrite: false }])
    expect(await port.channels('other')).toEqual([])
  })
  it('sends as an agent through the existing chat service and reads messages', async () => {
    const cs = chatService()
    const port = createSlackPort({ monitorStore: { listProjects: async () => [project()] }, chatService: cs as any })
    expect(await port.send('card1', 'C1', 'hi', new AbortController().signal)).toMatchObject({ ok: true, ts: '9.9' })
    expect(cs.sendMessage).toHaveBeenCalledWith({ projectId: 'card1', channelId: 'C1', text: 'hi', isAgent: true })
    expect(await port.read('card1', 'C1', 5, new AbortController().signal)).toEqual([{ user: 'Ravi', text: 'hey', ts: '1' }])
  })
})

describe('syncCardAgents follows the card powers', () => {
  const setup = (p: any) => {
    const agents = new ChildAgents(); const cs = chatService()
    const slackPort = createSlackPort({ monitorStore: { listProjects: async () => [p] }, chatService: cs as any })
    return { agents, cs, slackPort }
  }
  const slack = formatAddress('slack', 'card1')
  it('a power that is on gets its agent; calling again does not register twice', () => {
    const { agents, slackPort } = setup(project({}))
    const on = project({ slack: { enabled: true, addedAt: NOW.toISOString(), status: 'added' } })
    syncCardAgents(on, { agents, slackPort }); syncCardAgents(on, { agents, slackPort })
    expect(agents.addresses()).toEqual([slack])
  })
  it('switching the power off removes the agent; an empty powers record has none', () => {
    const { agents, slackPort } = setup(project({}))
    syncCardAgents(project({ slack: { enabled: true, addedAt: NOW.toISOString(), status: 'added' } }), { agents, slackPort })
    syncCardAgents(project({ slack: { enabled: false, addedAt: NOW.toISOString(), status: 'added' } }), { agents, slackPort })
    expect(agents.addresses()).toEqual([])
    syncCardAgents(project({}), { agents, slackPort }); expect(agents.addresses()).toEqual([])
  })
  it('an older card without a powers record keeps its Slack agent', () => {
    const { agents, slackPort } = setup(project(undefined))
    syncCardAgents(project(undefined), { agents, slackPort })
    expect(agents.addresses()).toEqual([slack])
  })
  it('end to end: Xomni asks the Slack agent through the real adapter, and a power turned off means no agent to ask', async () => {
    const p = project({ slack: { enabled: true, addedAt: NOW.toISOString(), status: 'connected' } })
    const { agents, cs, slackPort } = setup(p); const hub = createTraceHub({ log: () => undefined })
    syncCardAgents(p, { agents, slackPort })
    const ask = () => delegate(createRequest({ from: formatAddress('xomni', 'card1'), to: slack, intent: 'send_message', permission: 'send-messages', args: { channel: '#ops', text: 'build done' } }, 'a1', NOW), { agents, run: hub.run, companyId: 'co' })
    expect(await ask()).toMatchObject({ status: 'ok', result: { ts: '9.9' } })
    expect(cs.sendMessage).toHaveBeenCalledWith({ projectId: 'card1', channelId: 'C1', text: 'build done', isAgent: true })
    syncCardAgents(project({ slack: { enabled: false, addedAt: NOW.toISOString(), status: 'added' } }), { agents, slackPort })
    const r = await ask()
    expect(r.status).toBe('error'); expect(r.reason).toContain('No agent is registered')
    expect(cs.sendMessage).toHaveBeenCalledTimes(1)
  })
})
