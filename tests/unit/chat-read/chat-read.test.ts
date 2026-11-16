import { describe, expect, it, vi } from 'vitest'
import {
  chatTokenStatus, clampLimit, isDisplayable, loadChatMessages, selectChatPage, toChatMessage, type ChatReadEnv
} from '../../../src/main/dashboard/chat-read'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const row = (ts: string) => ({ msg: { ts, text: 't' + ts } as any, channelId: 'C1', channelName: 'ops' })

describe('paging', () => {
  const rows = ['1', '2', '3', '4', '5'].map(row)
  it('returns the newest slice and says there is more before it', () => {
    const r = selectChatPage(rows, undefined, 2)
    expect(r.page.map((x) => x.msg.ts)).toEqual(['4', '5'])
    expect(r).toMatchObject({ hasMore: true, nextBeforeTs: '4' })
  })
  it('pages backwards with beforeTs and ends cleanly', () => {
    const r = selectChatPage(rows, '4', 5)
    expect(r.page.map((x) => x.msg.ts)).toEqual(['1', '2', '3'])
    expect(r).toMatchObject({ hasMore: false, nextBeforeTs: null })
  })
  it('clamps the limit to 1..200 and defaults to 50', () => {
    expect([clampLimit(undefined), clampLimit(0), clampLimit(-5), clampLimit(9999), clampLimit(7.9)]).toEqual([50, 1, 1, 200, 7])
  })
  it('hides empty text and Slack housekeeping events', () => {
    expect(isDisplayable({ ts: '1', text: 'hi' } as any)).toBe(true)
    for (const bad of [{ text: '' }, { text: '  ' }, { text: 'x', subtype: 'message_changed' }, { text: 'x', subtype: 'channel_join' }]) {
      expect(isDisplayable({ ts: '1', ...bad } as any)).toBe(false)
    }
  })
})

describe('toChatMessage', () => {
  const project = { name: 'Acme', selfUserId: 'U_ME' } as any
  const make = (msg: any, context: any = null) => toChatMessage(project, { channelId: 'C1', channelName: 'ops' }, { ts: '1700000000.000100', ...msg }, context, 'client')
  it('marks my own messages (self id, "You", "me", "bot") and names them Me', () => {
    for (const user of ['U_ME', 'You', 'me', 'bot']) expect(make({ user, text: 'x' })).toMatchObject({ isMine: true, userName: 'Me' })
  })
  it('names an auto-reply Cosmic AI and treats it as mine', () => {
    expect(make({ user: 'U_OTHER', text: 'Thanks for reaching out, I received your message' })).toMatchObject({ isMine: true, userName: 'Cosmic AI' })
  })
  it('uses the context name for another person, else the raw name, else Contact for Slack ids', () => {
    const ctx = { names: new Map([['U123', 'Priya']]), selfUserId: null } as any
    expect(make({ user: 'U123', text: 'x' }, ctx)).toMatchObject({ isMine: false, userName: 'Priya', userId: 'U123' })
    expect(make({ user: 'Ravi', text: 'x' })).toMatchObject({ userName: 'Ravi' })
    expect(make({ user: 'U999', text: 'x' }).userName).toBe('U999')
    expect(make({ text: 'x' }).userName).toBe('Contact')
  })
  it('gives an ISO time from the Slack ts', () => {
    expect(make({ user: 'x', text: 'x' }).atIso).toBe(new Date(1700000000 * 1000).toISOString())
  })
})

const delta = (id: string, msgs: any[]) => ({ channel: { id, name: id }, messages: msgs })
function env(over: Partial<ChatReadEnv> = {}, stored: Record<string, any> = {}): ChatReadEnv & { loads: string[] } {
  const loads: string[] = []
  const project = { id: 'p1', profileId: 'prof', teamId: 'T1', name: 'P', sources: [] } as any
  return {
    loads,
    projectFor: async (id) => (id === 'p1' ? project : null),
    workspaceFor: async () => ({ source: 'client', profileId: 'prof', teamId: 'T1', token: null, monitors: [{ channelId: 'C1', channelName: 'ops' }, { channelId: 'C2', channelName: 'dev (you)' }] }),
    workspaceContext: async () => ({ at: 0, names: new Map(), selfUserId: null, scopes: null }),
    deltaStore: { load: async (p: string, t: string, c: string) => { loads.push(`${p}/${t}/${c}`); return stored[`${t}/${c}`] ?? null } } as any,
    ...over
  }
}

describe('loadChatMessages', () => {
  const m = (ts: string, text = 'hello') => ({ ts, text, user: 'Ravi' })
  it('returns an empty page for an unknown project or missing workspace', async () => {
    expect(await loadChatMessages(env(), { projectId: 'nope' } as any)).toEqual({ messages: [], nextBeforeTs: null, hasMore: false })
    expect((await loadChatMessages(env({ workspaceFor: async () => null }), { projectId: 'p1' } as any)).messages).toEqual([])
  })
  it('merges all watched channels, sorted by time, hiding housekeeping events', async () => {
    const e = env({}, { 'T1/C1': delta('C1', [m('3'), m('1'), { ts: '2', text: 'x', subtype: 'message_deleted' }]), 'T1/C2': delta('C2', [m('2')]) })
    const res = await loadChatMessages(e, { projectId: 'p1' } as any)
    expect(res.messages.map((x) => x.ts)).toEqual(['1', '2', '3'])
  })
  it('limits to the requested page and reports hasMore', async () => {
    const e = env({}, { 'T1/C1': delta('C1', ['1', '2', '3'].map((t) => m(t))) })
    const res = await loadChatMessages(e, { projectId: 'p1', channelId: 'C1', limit: 2 } as any)
    expect(res).toMatchObject({ hasMore: true, nextBeforeTs: '2' })
    expect(res.messages.map((x) => x.ts)).toEqual(['2', '3'])
  })
  it('finds a channel typed as #name, and one typed without the "(you)" suffix', async () => {
    const e = env({}, { 'T1/C1': delta('C1', [m('1')]), 'T1/C2': delta('C2', [m('2')]) })
    expect((await loadChatMessages(e, { projectId: 'p1', channelId: '#OPS' } as any)).messages.map((x) => x.channelId)).toEqual(['C1'])
    expect((await loadChatMessages(e, { projectId: 'p1', channelId: 'dev' } as any)).messages.map((x) => x.channelId)).toEqual(['C2'])
  })
  it('falls back to a stored channel that is not in the watched list, then to a fuzzy name match', async () => {
    const e1 = env({}, { 'T1/Cxyz': delta('Cxyz', [m('1')]) })
    expect((await loadChatMessages(e1, { projectId: 'p1', channelId: 'Cxyz' } as any)).messages).toHaveLength(1)
    const e2 = env({}, { 'T1/C1': delta('C1', [m('1')]) })
    expect((await loadChatMessages(e2, { projectId: 'p1', channelId: 'ops-room' } as any)).messages.map((x) => x.channelId)).toEqual(['C1'])
  })
  it('looks for WhatsApp messages under the alternate workspace id when the first is empty', async () => {
    const e = env({
      projectFor: async () => ({ id: 'p1', profileId: 'prof', teamId: '', name: 'P', sources: [{ platform: 'whatsapp', profileId: 'prof', workspaceId: '', channels: [{ id: 'W1', name: 'Mum' }] }] }) as any,
      workspaceFor: async () => ({ source: 'client', profileId: 'prof', teamId: '', token: null, monitors: [{ channelId: 'W1', channelName: 'Mum' }] })
    }, { 'whatsapp-web/W1': delta('W1', [m('1', 'hi mum')]) })
    expect((await loadChatMessages(e, { projectId: 'p1' } as any)).messages[0].text).toBe('hi mum')
    expect(e.loads).toEqual(['prof/default/W1', 'prof/whatsapp-web/W1'])
  })
  it('still returns messages when the name lookup fails', async () => {
    const e = env({ workspaceFor: async () => ({ source: 'client', profileId: 'prof', teamId: 'T1', token: 'tok', monitors: [{ channelId: 'C1', channelName: 'ops' }] }), workspaceContext: async () => { throw new Error('slack down') } }, { 'T1/C1': delta('C1', [m('1')]) })
    expect((await loadChatMessages(e, { projectId: 'p1' } as any)).messages).toHaveLength(1)
  })
})

describe('chatTokenStatus', () => {
  const project = { id: 'p1', tokenSource: 'oauth', teamName: 'Acme', teamId: 'T1' } as any
  const mk = (token: string | null, scopes: string[] | null) => ({ projectFor: async (id: string) => (id === 'p1' ? project : null), tokenFor: async () => token, scopesFor: async () => scopes })
  it('unknown project, no token, and the three scope cases', async () => {
    expect(await chatTokenStatus(mk('t', []), 'x')).toMatchObject({ connected: false, source: 'none', canSend: null })
    expect(await chatTokenStatus(mk(null, null), 'p1')).toMatchObject({ connected: false, source: 'oauth', teamName: 'Acme', canSend: false })
    expect(await chatTokenStatus(mk('xoxb-FAKEFAKEFAKE0000', ['chat:write']), 'p1')).toMatchObject({ connected: true, canSend: true, missingWriteScope: false })
    expect(await chatTokenStatus(mk('xoxb-FAKEFAKEFAKE0000', ['channels:read']), 'p1')).toMatchObject({ canSend: false, missingWriteScope: true })
    expect(await chatTokenStatus(mk('xoxb-FAKEFAKEFAKE0000', null), 'p1')).toMatchObject({ canSend: null, missingWriteScope: false })
  })
  it('never returns the raw token', async () => {
    expect(JSON.stringify(await chatTokenStatus(mk('xoxb-FAKEFAKEFAKE0000', []), 'p1'))).not.toContain('xoxb-FAKEFAKEFAKE0000')
  })
})
