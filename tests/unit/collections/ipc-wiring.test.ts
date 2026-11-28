import { describe, expect, it, vi } from 'vitest'

const handlers = vi.hoisted(() => new Map<string, (event: unknown, arg: any) => any>())
vi.mock('electron', () => ({ BrowserWindow: { getAllWindows: () => [] }, app: { getPath: () => '/tmp' }, safeStorage: { isEncryptionAvailable: () => true, encryptString: (s: string) => Buffer.from(s), decryptString: (b: Buffer) => b.toString() }, ipcMain: { handle: (c: string, f: any) => handlers.set(c, f) } }))

describe('registerCollectionsIpc', () => {
  it('registers every channel, starts the Slack agent for a card whose power is on, and follows power changes', async () => {
    const { registerCollectionsIpc } = await import('../../../src/main/collections')
    const { IpcChannels } = await import('../../../src/shared/ipc-contract')
    const { formatAddress } = await import('../../../src/shared/a2a')
    const projects: any[] = [
      { id: 'on', companyId: 'co', name: 'A', profileId: 'p', teamId: 'T', powers: { slack: { enabled: true, addedAt: 'x', status: 'added' } }, sources: [] },
      { id: 'legacy', companyId: 'co', name: 'B', profileId: 'p', teamId: 'T', sources: [] },
      { id: 'empty', companyId: 'co', name: 'C', profileId: 'p', teamId: 'T', powers: {}, sources: [] }
    ]
    const monitorStore = { listProjects: async () => projects, upsertProject: async ({ project }: any) => { projects[projects.findIndex((p) => p.id === project.id)] = project; return project } }
    const { agents } = registerCollectionsIpc({ monitorStore, chatService: { sendMessage: vi.fn(), loadMessages: vi.fn() } as any, dashboardRoot: '/tmp/collections-test' })
    for (const k of ['CollectionsPowersList', 'CollectionsPowersSet', 'CollectionsTraceRead', 'CollectionsTabKeysList', 'CollectionsTabKeySet'] as const) {
      expect(handlers.has(IpcChannels[k]), k).toBe(true)
    }
    await new Promise((r) => setTimeout(r, 20))
    expect(agents.addresses().sort()).toEqual([formatAddress('slack', 'legacy'), formatAddress('slack', 'on')].sort())
    const call = (channel: string, arg: unknown) => handlers.get(channel)!({}, arg)
    await call(IpcChannels.CollectionsPowersSet, { projectId: 'empty', suiteId: 'slack', enabled: true })
    expect(agents.get(formatAddress('slack', 'empty'))).toBeDefined()
    await call(IpcChannels.CollectionsPowersSet, { projectId: 'empty', suiteId: 'slack', enabled: false })
    expect(agents.get(formatAddress('slack', 'empty'))).toBeUndefined()
    const list = await call(IpcChannels.CollectionsPowersList, 'on')
    expect(list).toMatchObject({ ok: true, value: { gated: true } })
  }, 60_000)
})
