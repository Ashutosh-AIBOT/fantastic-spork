import { describe, expect, it, vi } from 'vitest'
import { executeAgentAction, type AgentAction, type AgentActionContext } from '../../../src/main/dashboard/agent-actions'
import { setCardPower, setCardPowerStatus } from '../../../src/main/dashboard/card-powers'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const NOW = new Date('2026-11-17T10:00:00Z')
const channel = { id: 'C1', name: 'ops', agentWrite: true }
const project = (powers?: any): any => ({
  id: 'p1', name: 'P', profileId: 'pr', teamId: 'T', powers,
  sources: [{ id: 's1', platform: 'slack', enabled: true, role: 'client', channels: [channel] },
            { id: 's2', platform: 'whatsapp', enabled: true, role: 'client', channels: [{ id: 'W1', name: 'mum', agentWrite: true }] }]
})
const ctx = (p: any, over: Partial<AgentActionContext> = {}): AgentActionContext => ({ projectId: 'p1', project: p, ...over })
const run = (type: AgentAction['type'], p: any, extra: Partial<AgentAction> = {}, over: Partial<AgentActionContext> = {}) =>
  executeAgentAction({ type, ...extra }, ctx(p, over))

describe('Xomni refuses when a power is off', () => {
  it('a card with no powers record keeps working exactly as before', async () => {
    const sendMessage = vi.fn(async () => ({ ok: true, message: { ts: '1' } }))
    const r = await run('send_slack', project(undefined), { targetChannels: ['ops'], text: 'hi' }, { chatService: { sendMessage } as any })
    expect(r.ok).toBe(true); expect(sendMessage).toHaveBeenCalled()
  })
  it('a card with an empty powers record does nothing and says why, with no side effects', async () => {
    const sendMessage = vi.fn(); const syncProject = vi.fn(); const llm = vi.fn()
    const over = { chatService: { sendMessage, loadMessages: vi.fn() } as any, syncEngine: { syncProject } as any, llmGenerate: llm }
    for (const [type, extra] of [['send_slack', { targetChannels: ['ops'], text: 'hi' }], ['read_channel', { channelNameOrId: 'ops' }], ['trigger_scrape', {}],
      ['set_schedule', { intervalMinutes: 15 }], ['generate_ai_reply', { channelNameOrId: 'ops' }], ['chat_only_query', { text: 'summary' }]] as const) {
      const r = await run(type, project({}), extra as any, over)
      expect(r.ok, type).toBe(false); expect(r.replyMarkdown, type).toContain('no powers yet')
    }
    expect(sendMessage).not.toHaveBeenCalled(); expect(syncProject).not.toHaveBeenCalled(); expect(llm).not.toHaveBeenCalled()
  })
  it('help and the capability list still answer on a card with no powers', async () => {
    expect((await run('show_help', project({}))).ok).toBe(true)
    expect((await run('list_capabilities', project({}))).ok).toBe(true)
  })
  it('with only WhatsApp on, a Slack send is refused by name and a WhatsApp send goes through', async () => {
    const sendMessage = vi.fn(async () => ({ ok: true, message: { ts: '1' } }))
    const powers = { whatsapp: { enabled: true, addedAt: NOW.toISOString(), status: 'connected' } }
    const over = { chatService: { sendMessage } as any }
    const slack = await run('send_slack', project(powers), { targetChannels: ['ops'], text: 'hi' }, over)
    expect(slack.ok).toBe(false); expect(slack.replyMarkdown).toContain('Power not added: Slack')
    expect(sendMessage).not.toHaveBeenCalled()
    const wa = await run('send_slack', project(powers), { targetChannels: ['mum'], text: 'hi' }, over)
    expect(wa.ok).toBe(true); expect(sendMessage).toHaveBeenCalledTimes(1)
  })
  it('reading a channel and drafting an AI reply are refused for a power that is off', async () => {
    const powers = { whatsapp: { enabled: true, addedAt: NOW.toISOString(), status: 'added' } }
    const over = { chatService: { loadMessages: vi.fn(), sendMessage: vi.fn() } as any, llmGenerate: vi.fn() }
    expect((await run('read_channel', project(powers), { channelNameOrId: 'ops' }, over)).replyMarkdown).toContain('Power not added: Slack')
    expect((await run('generate_ai_reply', project(powers), { channelNameOrId: 'ops' }, over)).replyMarkdown).toContain('Power not added: Slack')
    expect(over.llmGenerate).not.toHaveBeenCalled()
  })
})

describe('setCardPower / setCardPowerStatus', () => {
  function fakeStore(initial: any) {
    let project = initial
    return { listProjects: async () => [project], upsertProject: vi.fn(async ({ project: p }: any) => { project = p; return p }), get: () => project } as any
  }
  it('turns a known suite on and off and saves the card', async () => {
    const store = fakeStore(project(undefined))
    const on = await setCardPower(store, 'p1', 'slack', true, NOW)
    expect(on.powers?.slack).toMatchObject({ enabled: true, status: 'added' })
    expect(store.upsertProject).toHaveBeenCalledTimes(1)
    const off = await setCardPower(store, 'p1', 'slack', false, NOW)
    expect(off.powers?.slack.enabled).toBe(false)
  })
  it('refuses an unknown suite and an unknown card without saving', async () => {
    const store = fakeStore(project(undefined))
    await expect(setCardPower(store, 'p1', 'not-a-suite', true)).rejects.toThrow('Unknown power')
    await expect(setCardPower(store, 'ghost', 'slack', true)).rejects.toThrow('no longer exists')
    expect(store.upsertProject).not.toHaveBeenCalled()
  })
  it('records the connection status of a power that is on', async () => {
    const store = fakeStore(project({}))
    await setCardPower(store, 'p1', 'slack', true, NOW)
    const p = await setCardPowerStatus(store, 'p1', 'slack', 'error', 'Slack session expired')
    expect(p.powers?.slack).toMatchObject({ status: 'error', reason: 'Slack session expired' })
  })
})

describe('older cards keep their working sites when Powers mode starts', () => {
  function store(p: any) {
    let project = p
    return { listProjects: async () => [project], upsertProject: async ({ project: next }: any) => { project = next; return next } } as any
  }
  const legacy = (): any => ({
    id: 'p1', name: 'P', profileId: 'pr', teamId: 'T',
    sources: [{ id: 'a', platform: 'slack', enabled: true, channels: [] }, { id: 'b', platform: 'whatsapp', enabled: true, channels: [] },
              { id: 'c', platform: 'teams', enabled: false, channels: [] }, { id: 'd', platform: 'mystery', enabled: true, channels: [] }]
  })
  it('turning on a new power also enables the sites the card already used, not disabled or unknown ones', async () => {
    const p = await setCardPower(store(legacy()), 'p1', 'agentwork', true, NOW)
    expect(Object.entries(p.powers!).filter(([, v]) => v.enabled).map(([k]) => k).sort()).toEqual(['agentwork', 'slack', 'whatsapp'])
  })
  it('turning one off keeps the others that already worked', async () => {
    const p = await setCardPower(store(legacy()), 'p1', 'slack', false, NOW)
    expect(p.powers!.slack.enabled).toBe(false); expect(p.powers!.whatsapp.enabled).toBe(true)
  })
  it('a card that already has powers is not touched by this rule', async () => {
    const card = { ...legacy(), powers: {} }
    const p = await setCardPower(store(card), 'p1', 'agentwork', true, NOW)
    expect(Object.keys(p.powers!)).toEqual(['agentwork'])
  })
})

