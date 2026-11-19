import { describe, expect, it, vi } from 'vitest'
import { IpcChannels } from '../../../src/shared/ipc-contract'

const api = vi.hoisted(() => ({ listChannels: vi.fn(async () => [{ id: 'C1' }]), listMessages: vi.fn(async () => [{ ts: '1' }]) }))
vi.mock('../../../src/All-Scrapping/suites-collection/full-control/slack/main/api/slack-api-client', () => api)

import { registerSlackDataIpc } from '../../../src/All-Scrapping/suites-collection/full-control/slack'

function setup(token: string | null) {
  const handlers = new Map<string, (p: any) => Promise<unknown>>()
  const tokenStore: any = { listWorkspaces: vi.fn(async () => [{ teamId: 'T1' }]), tryGet: vi.fn(async () => token) }
  registerSlackDataIpc({ tokenStore, handleInvoke: (ch, h) => void handlers.set(ch, h as any) })
  return { handlers, tokenStore }
}

describe('registerSlackDataIpc', () => {
  it('registers the three channels and lists workspaces of a profile', async () => {
    const { handlers, tokenStore } = setup('xoxb-1')
    expect([...handlers.keys()].sort()).toEqual(
      [IpcChannels.SlackWorkspacesForProfile, IpcChannels.SlackChannelsForWorkspace, IpcChannels.SlackHistoryForChannel].sort()
    )
    expect(await handlers.get(IpcChannels.SlackWorkspacesForProfile)!({ profileId: 'p' })).toEqual([{ teamId: 'T1' }])
    expect(tokenStore.listWorkspaces).toHaveBeenCalledWith('p')
  })

  it('lists channels and history with the stored token', async () => {
    const { handlers } = setup('xoxb-1')
    expect(await handlers.get(IpcChannels.SlackChannelsForWorkspace)!({ profileId: 'p', teamId: 'T1' })).toEqual([{ id: 'C1' }])
    expect(await handlers.get(IpcChannels.SlackHistoryForChannel)!({ profileId: 'p', teamId: 'T1', channelId: 'C1', limit: 5 })).toEqual([{ ts: '1' }])
    expect(api.listMessages).toHaveBeenCalledWith('xoxb-1', 'C1', 5)
  })

  it('answers an empty list when the workspace has no token', async () => {
    const { handlers } = setup(null)
    expect(await handlers.get(IpcChannels.SlackChannelsForWorkspace)!({ profileId: 'p', teamId: 'T1' })).toEqual([])
    expect(await handlers.get(IpcChannels.SlackHistoryForChannel)!({ profileId: 'p', teamId: 'T1', channelId: 'C1' })).toEqual([])
  })
})
