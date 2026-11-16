import { describe, expect, it, vi } from 'vitest'
import { executeAgentAction, type AgentAction, type AgentActionContext } from '../../../src/main/dashboard/agent-actions'
import { sendReply } from '../../../src/main/dashboard/agent-actions/send-slack-reply'
import { synthesizeReply } from '../../../src/main/dashboard/agent-actions/ai-reply-text'
import { helpTitle } from '../../../src/main/dashboard/agent-actions/help-text'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const act = (over: Partial<AgentAction>): AgentAction => ({ type: 'send_slack', ...over })
const card = (reply: string): any => JSON.parse(/ACTION_CARD: (.*) -->/.exec(reply)![1])
const project = (channels: any[], extra: any = {}): any => ({
  id: 'p1', name: 'P', profileId: 'pr', teamId: 'T',
  sources: [{ id: 's1', platform: 'slack', enabled: true, role: 'client', workspaceName: 'Acme', channels }], ...extra
})
const ch = (over = {}) => ({ id: 'C1', name: 'ops', agentWrite: true, ...over })
const ctx = (p: any, over: Partial<AgentActionContext> = {}): AgentActionContext => ({ projectId: 'p1', project: p, ...over })

describe('executeAgentAction', () => {
  it('leaves an unknown action unhandled', async () => {
    expect(await executeAgentAction({ type: 'nope' } as never, ctx(project([])))).toEqual({ handled: false, ok: false, replyMarkdown: '' })
  })
  it('dispatches every known action type to a handler', async () => {
    for (const type of ['send_slack', 'read_channel', 'trigger_scrape', 'set_schedule', 'list_capabilities', 'show_help', 'generate_ai_reply', 'chat_only_query'] as const) {
      expect((await executeAgentAction({ type }, ctx(project([ch()])))).handled).toBe(true)
    }
  })
})

describe('send to channels', () => {
  const chat = (res: any) => ({ sendMessage: vi.fn(async () => res) }) as any
  it('asks for a destination and text when either is missing', async () => {
    const r = await executeAgentAction(act({ targetChannels: ['ops'] }), ctx(project([ch()]), { chatService: chat({ ok: true }) }))
    expect(r).toMatchObject({ ok: false }); expect(r.replyMarkdown).toContain('Please specify')
  })
  it('never sends to a channel without agent write, and says it is locked', async () => {
    const chatService = chat({ ok: true })
    const r = await executeAgentAction(act({ targetChannels: ['ops'], text: 'hi' }), ctx(project([ch({ agentWrite: false })]), { chatService }))
    expect(chatService.sendMessage).not.toHaveBeenCalled()
    expect(r).toMatchObject({ ok: false }); expect(card(r.replyMarkdown).type).toBe('permission_denied')
  })
  it('sends with isAgent true and reports the delivery card', async () => {
    const chatService = chat({ ok: true, message: { ts: '1.2' } })
    const r = await executeAgentAction(act({ targetChannels: ['#ops'], text: 'hello' }), ctx(project([ch()]), { chatService }))
    expect(chatService.sendMessage).toHaveBeenCalledWith({ projectId: 'p1', channelId: 'C1', text: 'hello', isAgent: true })
    expect(r.ok).toBe(true); expect(card(r.replyMarkdown)).toMatchObject({ type: 'slack_dispatch', ok: true })
  })
  it('a send that throws is reported as failed, not thrown', async () => {
    const chatService = { sendMessage: vi.fn(async () => { throw new Error('offline') }) } as any
    const r = await executeAgentAction(act({ targetChannels: ['ops'], text: 'x' }), ctx(project([ch()]), { chatService }))
    expect(r.ok).toBe(false); expect(r.replyMarkdown).toContain('offline')
  })
})

describe('sendReply combinations', () => {
  const a = act({})
  const d = { id: 'C1', name: 'ops', ts: '1' }
  it('partial delivery mentions failed, locked and not found next to the delivered one', () => {
    const r = sendReply(a, 'hi', { delivered: [d], locked: [{ id: 'C2', name: 'dev' }], failed: [{ id: 'C3', name: 'qa', error: 'boom' }], notFound: ['ghost'] })
    expect(r.ok).toBe(true)
    for (const s of ['#ops', 'Failed for #qa', 'Permission Locked for #dev', 'Not Found', '#ghost']) expect(r.replyMarkdown).toContain(s)
  })
  it('all failed, all not found, all locked each give their own refusal', () => {
    expect(sendReply(a, 'x', { delivered: [], locked: [], failed: [{ id: 'C', name: 'qa', error: 'e' }], notFound: [] }).replyMarkdown).toContain('Dispatch Failed')
    expect(sendReply(a, 'x', { delivered: [], locked: [], failed: [], notFound: ['g'] }).replyMarkdown).toContain('Could not find')
    expect(card(sendReply(a, 'x', { delivered: [], locked: [{ id: 'C', name: 'qa' }], failed: [], notFound: [] }).replyMarkdown).type).toBe('permission_denied')
  })
})

describe('read, scrape, schedule', () => {
  it('reads from the client side, falls back to ours, and says when nothing is stored', async () => {
    const loadMessages = vi.fn(async (_q: any) => ({ messages: [] }))
    const r = await executeAgentAction({ type: 'read_channel', channelNameOrId: 'ops' }, ctx(project([ch()]), { chatService: { loadMessages } as any }))
    expect(loadMessages.mock.calls.map((c: any) => c[0].source)).toEqual(['client', 'ours'])
    expect(r.replyMarkdown).toContain('No stored messages')
  })
  it('lists newest messages and caps the count at 20', async () => {
    const loadMessages = vi.fn(async (_q: any) => ({ messages: [{ userName: 'Ravi', text: 'hey', ts: '1', atIso: '2026-01-01T10:00:00Z' }] }))
    const r = await executeAgentAction({ type: 'read_channel', channelNameOrId: 'ops', count: 999 }, ctx(project([ch()]), { chatService: { loadMessages } as any }))
    expect(loadMessages.mock.calls[0][0].limit).toBe(20)
    expect(r.replyMarkdown).toContain('**Ravi**')
  })
  it('scrape reports new messages and refreshes the activity cache; says so when there is no engine', async () => {
    const invalidateActivityCache = vi.fn()
    const r = await executeAgentAction({ type: 'trigger_scrape' }, ctx(project([ch()]), { syncEngine: { syncProject: async () => ({ newMessageCount: 3 }) } as any, chatService: { invalidateActivityCache } as any }))
    expect(r.replyMarkdown).toContain('3 new message'); expect(invalidateActivityCache).toHaveBeenCalledWith('p1')
    expect((await executeAgentAction({ type: 'trigger_scrape' }, ctx(project([])))).replyMarkdown).toContain('unavailable')
  })
  it('refuses a schedule when no store is available and changes nothing', async () => {
    const r = await executeAgentAction({ type: 'set_schedule', intervalMinutes: 15 }, ctx(project([ch()])))
    expect(r.ok).toBe(false); expect(r.replyMarkdown).toContain('Nothing was changed')
  })
})

describe('help and private answers', () => {
  it('help counts accounts, channels, write-authorised and auto-reply channels', async () => {
    const r = await executeAgentAction({ type: 'show_help', platform: 'whatsapp' }, ctx(project([ch(), ch({ id: 'C2', name: 'dev', agentWrite: false, autoReply: true })])))
    expect(r.replyMarkdown).toContain('WhatsApp Web Smart Dispatch')
    expect(r.replyMarkdown).toContain('1 connected account(s) · 2 channel(s) monitored · 1 write-authorized · 1 auto-reply enabled')
    expect(helpTitle()).toContain('Automation Cheatsheet')
  })
  it('a private question never sends anything', async () => {
    const sendMessage = vi.fn()
    const r = await executeAgentAction({ type: 'chat_only_query', channelNameOrId: 'ops', text: 'summary?' }, ctx(project([ch()]), { chatService: { loadMessages: async () => ({ messages: [] }), sendMessage } as any, llmGenerate: async () => 'Here is the summary' }))
    expect(r.replyMarkdown).toBe('Here is the summary'); expect(sendMessage).not.toHaveBeenCalled()
  })
  it('a failing model is reported in the reply, not thrown', async () => {
    const r = await executeAgentAction({ type: 'chat_only_query', text: 'x' }, ctx(project([ch()]), { llmGenerate: async () => { throw new Error('quota') } }))
    expect(r.replyMarkdown).toContain('Could not generate AI response: quota')
  })
  it('AI reply: falls back to the persona template when the model fails', async () => {
    const out = await synthesizeReply(ctx(project([]), { llmGenerate: async () => { throw new Error('down') } }), 'friendly', 'ops', 'say hi', [])
    expect(typeof out).toBe('string'); expect(out.length).toBeGreaterThan(0)
  })
  it('AI reply: refuses a channel without agent write before drafting anything', async () => {
    const llm = vi.fn()
    const r = await executeAgentAction({ type: 'generate_ai_reply', channelNameOrId: 'ops' }, ctx(project([ch({ agentWrite: false })]), { llmGenerate: llm }))
    expect(llm).not.toHaveBeenCalled(); expect(card(r.replyMarkdown).type).toBe('permission_denied')
  })
})
