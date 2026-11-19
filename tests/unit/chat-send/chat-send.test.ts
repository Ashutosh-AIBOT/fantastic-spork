import { describe, expect, it, vi } from 'vitest'
import { findChannel, findMonitor, findSourceWithChannel, sendChatMessage, type ChatSendEnv } from '../../../src/main/dashboard/chat-send'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const readers = vi.hoisted(() => ({ wa: [] as any[], teams: [] as any[], waSelect: [true] as boolean[], postOk: true }))
vi.mock('../../../src/All-Scrapping/suites-collection/full-control/whatsapp/main/reader/whatsapp-reader-view', () => ({
  WhatsAppReaderView: class {
    calls: string[] = []
    constructor(public o: any) { readers.wa.push(this) }
    async initialize() { this.calls.push('init') }
    async selectChat() { this.calls.push('select'); return readers.waSelect.length > 1 ? readers.waSelect.shift()! : readers.waSelect[0] }
    async postMessage(id: string, text: string, name?: string) { this.calls.push(`post:${id}:${text}:${name}`); return readers.postOk }
    dispose() { this.calls.push('dispose') }
  }
}))
vi.mock('../../../src/All-Scrapping/suites-collection/full-control/teams/main/reader/teams-reader-view', () => ({
  TeamsReaderView: class {
    calls: string[] = []
    constructor(public o: any) { readers.teams.push(this) }
    async initialize() { this.calls.push('init') }
    async postMessage(id: string, text: string) { this.calls.push(`post:${id}:${text}`); return readers.postOk }
    dispose() { this.calls.push('dispose') }
  }
}))

const channel = (over = {}) => ({ id: 'CH1', name: 'ops', agentWrite: true, ...over })
const project = (platform: string, channels = [channel()]) => ({
  id: 'p1', profileId: 'prof', teamId: 'T1', name: 'P',
  sources: [{ id: 's1', platform, kind: 'browser', role: 'client', enabled: true, profileId: 'prof', workspaceId: '', channels }]
}) as any

function env(p: any, over: Partial<ChatSendEnv> = {}): ChatSendEnv & { appended: any[] } {
  const appended: any[] = []
  return {
    appended,
    projectFor: async (id) => (id === p?.id ? p : null),
    workspaceFor: async () => null, workspaceContext: async () => ({ at: 0, names: new Map(), selfUserId: null, scopes: null }),
    scopesFor: async () => null, pollerFactory: () => ({}) as any,
    deltaStore: { appendMessages: async (x: any) => { appended.push(x) } } as any,
    log: () => undefined, toChatMessage: (() => ({})) as any, invalidateActivityCache: vi.fn(), views: {}, ...over
  }
}
const send = (e: ChatSendEnv, extra = {}) => sendChatMessage(e, { projectId: 'p1', channelId: 'ops', text: 'hello', ...extra } as any)

describe('validation', () => {
  it('refuses empty or blank text and a missing project', async () => {
    expect(await send(env(project('whatsapp')), { text: '   ' })).toMatchObject({ ok: false, code: 'invalid_text' })
    expect(await send(env(project('whatsapp')), { projectId: 'nope' })).toMatchObject({ ok: false, code: 'not_connected' })
  })
  it('names the platform in the length error (4000 chars)', async () => {
    const long = 'x'.repeat(4001)
    expect((await send(env(project('whatsapp')), { text: long })).error).toContain('WhatsApp messages are limited to 4000')
    expect((await send(env(project('teams')), { text: long })).error).toContain('Teams messages')
    expect((await send(env(project('slack')), { text: long })).error).toContain('Slack messages')
    expect((await send(env(project('whatsapp')), { text: 'x'.repeat(4000) })).code).not.toBe('invalid_text')
  })
})

describe('WhatsApp', () => {
  it('opens the chat, posts, records it locally, releases a reader it created', async () => {
    readers.wa.length = 0; readers.waSelect = [true]; readers.postOk = true
    const e = env(project('whatsapp'))
    const res = await send(e)
    expect(res).toMatchObject({ ok: true, message: { channelId: 'CH1', channelName: 'ops', userName: 'You', text: 'hello', isMine: true } })
    expect(readers.wa[0].calls).toEqual(['init', 'select', 'post:CH1:hello:ops', 'dispose'])
    expect(e.appended[0]).toMatchObject({ profileId: 'prof', teamId: 'default', channelId: 'CH1', source: 'client' })
    expect(e.invalidateActivityCache).toHaveBeenCalledWith('p1')
  })
  it('retries opening the chat once, then reports it cannot open the conversation', async () => {
    vi.useFakeTimers(); readers.wa.length = 0; readers.waSelect = [false]
    const p = send(env(project('whatsapp')))
    await vi.advanceTimersByTimeAsync(400)
    expect(await p).toMatchObject({ ok: false, code: 'browser_error', error: 'Could not open conversation with ops on WhatsApp Web.' })
    expect(readers.wa[0].calls.filter((c: string) => c === 'select')).toHaveLength(2)
    expect(readers.wa[0].calls).toContain('dispose')
    vi.useRealTimers()
  })
  it('does not dispose a view it did not create, and does not initialise it', async () => {
    readers.wa.length = 0; readers.waSelect = [true]; readers.postOk = true
    const res = await send(env(project('whatsapp'), { views: { find: () => ({}) as any } }))
    expect(res.ok).toBe(true)
    expect(readers.wa[0].calls).toEqual(['select', 'post:CH1:hello:ops'])
  })
  it('reports a failed post and stores nothing', async () => {
    readers.wa.length = 0; readers.waSelect = [true]; readers.postOk = false
    const e = env(project('whatsapp'))
    expect(await send(e)).toMatchObject({ ok: false, code: 'browser_error', error: 'Failed to post message to WhatsApp Web.' })
    expect(e.appended).toEqual([])
    readers.postOk = true
  })
})

describe('Teams', () => {
  it('posts without opening a chat first and records under teams-home', async () => {
    readers.teams.length = 0; readers.postOk = true
    const e = env(project('teams'))
    expect((await send(e)).ok).toBe(true)
    expect(readers.teams[0].calls).toEqual(['init', 'post:CH1:hello', 'dispose'])
    expect(e.appended[0].teamId).toBe('teams-home')
  })
})

describe('agent permission on browser platforms', () => {
  it('blocks an agent send when agentWrite is off, and lets a person send', async () => {
    const p = project('whatsapp', [channel({ agentWrite: false })])
    expect(await send(env(p), { isAgent: true })).toMatchObject({ ok: false, code: 'permission_denied' })
    readers.waSelect = [true]; readers.postOk = true
    expect((await send(env(p))).ok).toBe(true)
  })
  it('a thrown reader error becomes a browser_error result, never an exception', async () => {
    readers.wa.length = 0
    const res = await send(env(project('whatsapp'), { views: { find: () => { throw new Error('view crashed') } } }))
    expect(res).toMatchObject({ ok: false, code: 'browser_error', error: 'view crashed' })
  })
})

describe('Slack routing', () => {
  it('says the team workspace is not connected when no workspace resolves', async () => {
    expect(await send(env(project('slack')))).toMatchObject({ ok: false, code: 'not_connected' })
  })
  it('says the channel is not watched when the workspace has no such monitor or channel', async () => {
    const e = env(project('slack', []), { workspaceFor: async () => ({ source: 'client', profileId: 'prof', teamId: 'T1', token: 't', monitors: [] }) })
    expect(await send(e)).toMatchObject({ ok: false, code: 'channel_not_found' })
  })
  it('sends with the token, stores the message locally and returns it', async () => {
    const postMessage = vi.fn(async () => ({ ts: '1.2', channelId: 'CH1' }))
    const e = env(project('slack'), {
      workspaceFor: async () => ({ source: 'client', profileId: 'prof', teamId: 'T1', token: 'tok', monitors: [{ channelId: 'CH1', channelName: 'ops' }] }),
      pollerFactory: () => ({ postMessage }) as any, toChatMessage: ((_p: any, row: any, msg: any) => ({ ...row, ts: msg.ts, text: msg.text })) as any
    })
    expect(await send(e)).toMatchObject({ ok: true, message: { channelId: 'CH1', ts: '1.2', text: 'hello' } })
    expect(postMessage).toHaveBeenCalledWith({ token: 'tok', channelId: 'CH1', text: 'hello' })
    expect(e.appended[0]).toMatchObject({ channelId: 'CH1', messages: [{ ts: '1.2', text: 'hello' }] })
  })
  it('an agent send is blocked before anything is posted when agentWrite is off', async () => {
    const postMessage = vi.fn()
    const e = env(project('slack', [channel({ agentWrite: false })]), {
      workspaceFor: async () => ({ source: 'client', profileId: 'prof', teamId: 'T1', token: 'tok', monitors: [{ channelId: 'CH1', channelName: 'ops' }] }),
      pollerFactory: () => ({ postMessage }) as any
    })
    expect(await send(e, { isAgent: true })).toMatchObject({ ok: false, code: 'permission_denied' })
    expect(postMessage).not.toHaveBeenCalled()
  })
})

describe('channel matching', () => {
  const src = { channels: [{ id: 'C08ABC', name: 'Ops-Room' }] } as any
  it('matches by id, #name, name, any case', () => {
    for (const ref of ['C08ABC', '#ops-room', 'OPS-ROOM', '@ops-room']) expect(findChannel(src, ref)?.id).toBe('C08ABC')
    expect(findChannel(src, 'other')).toBeUndefined()
    expect(findChannel(undefined, 'x')).toBeUndefined()
  })
  it('only enabled sources count when asked; disabled stale duplicates are skipped', () => {
    const sources = [{ enabled: false, channels: [{ id: 'C1', name: 'a' }] }, { enabled: true, channels: [{ id: 'C1', name: 'a' }] }] as any
    expect(findSourceWithChannel(sources, 'C1', true)).toBe(sources[1])
    expect(findSourceWithChannel(sources, 'C1')).toBe(sources[0])
  })
  it('a bare # never matches a monitor that has no name', () => {
    expect(findMonitor([{ channelId: 'C1' }], '#')).toBeUndefined()
    expect(findMonitor([{ channelId: 'C1', channelName: 'Ops' }], '#ops')?.channelId).toBe('C1')
  })
})
