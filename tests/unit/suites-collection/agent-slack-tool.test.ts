import { afterEach, describe, expect, it, vi } from 'vitest'
import { AgentSlackTool } from '../../../src/All-Scrapping/suites-collection/full-control/slack'

vi.mock('../../../src/main/logging', () => ({ log: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }))

function make(over: { loadMessages?: any; sendMessage?: any; syncProject?: any } = {}) {
  const deps: any = {
    chatService: {
      loadMessages: over.loadMessages ?? vi.fn(async () => ({
        messages: [{ ts: '1', userName: 'Ann', userId: 'U1', text: 'hi', isMine: true, channelName: 'gen' }]
      })),
      sendMessage: over.sendMessage ?? vi.fn(async () => ({ ok: true, message: { ts: '9.1' } }))
    },
    syncEngine: { syncProject: over.syncProject ?? vi.fn(async () => ({ newMessageCount: 3 })) },
    historyStore: {}, deltaStore: {}, profileStore: {}
  }
  return { tool: new AgentSlackTool(deps), deps }
}

describe('AgentSlackTool', () => {
  afterEach(() => vi.useRealTimers())

  it('reads messages with the user name, channel name and own flag', async () => {
    const { tool, deps } = make()
    const res = await tool.readChannelMessages('p1', 'C1', 5)
    expect(deps.chatService.loadMessages).toHaveBeenCalledWith({ projectId: 'p1', channelId: 'C1', source: 'client', limit: 5 })
    expect(res).toEqual({ ok: true, channelId: 'C1', channelName: 'gen', messages: [{ ts: '1', user: 'Ann', text: 'hi', isMine: true }] })
  })

  it('returns the error text when reading fails', async () => {
    const { tool } = make({ loadMessages: vi.fn(async () => { throw new Error('boom') }) })
    expect(await tool.readChannelMessages('p1', 'C1')).toEqual({ ok: false, messages: [], error: 'boom' })
  })

  it('writes as the agent and reports ts, or the failure reason', async () => {
    const ok = make()
    expect(await ok.tool.writeChannelMessage('p1', 'C1', 'yo')).toEqual({ ok: true, ts: '9.1' })
    expect(ok.deps.chatService.sendMessage).toHaveBeenCalledWith({ projectId: 'p1', channelId: 'C1', text: 'yo', source: 'client', isAgent: true })
    const bad = make({ sendMessage: vi.fn(async () => ({ ok: false })) })
    expect(await bad.tool.writeChannelMessage('p1', 'C1', 'yo')).toEqual({ ok: false, error: 'Failed to post message' })
    const thrown = make({ sendMessage: vi.fn(async () => { throw new Error('x') }) })
    expect(await thrown.tool.writeChannelMessage('p1', 'C1', 'yo')).toEqual({ ok: false, error: 'x' })
  })

  it('triggers a scrape and reports the new message count', async () => {
    const { tool } = make()
    expect(await tool.triggerScrapeNow('p1')).toEqual({ ok: true, newMessagesCount: 3 })
    const bad = make({ syncProject: vi.fn(async () => { throw new Error('nope') }) })
    expect(await bad.tool.triggerScrapeNow('p1')).toEqual({ ok: false, error: 'nope' })
  })

  it('schedules a repeating scrape, replaces it, and stops on disable or destroy', () => {
    vi.useFakeTimers()
    const { tool, deps } = make()
    tool.setSchedule({ projectId: 'p1', intervalMinutes: 1, enabled: true })
    vi.advanceTimersByTime(60_000)
    expect(deps.syncEngine.syncProject).toHaveBeenCalledTimes(1)
    tool.setSchedule({ projectId: 'p1', intervalMinutes: 1, enabled: false })
    vi.advanceTimersByTime(120_000)
    expect(deps.syncEngine.syncProject).toHaveBeenCalledTimes(1)
    tool.setSchedule({ projectId: 'p1', intervalMinutes: 1, enabled: true })
    tool.destroy()
    vi.advanceTimersByTime(120_000)
    expect(deps.syncEngine.syncProject).toHaveBeenCalledTimes(1)
  })
})
