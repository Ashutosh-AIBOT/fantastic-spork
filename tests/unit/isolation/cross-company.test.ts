import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRequest, formatAddress } from '../../../src/shared/a2a'
import { partitionFor } from '../../../src/shared/isolation'
import { TraceBuffer } from '../../../src/shared/trace'
import { createCollectionsHandlers } from '../../../src/main/collections/handlers'
import { TabKeyStore } from '../../../src/main/dashboard/tab-key-store'
import { createTraceHub } from '../../../src/main/trace/hub'
import { ChildAgents, delegate } from '../../../src/xomni'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

/** Two companies; each has a card with the SAME ids (worst case). Nothing may cross between them. */
const vault = { encrypt: (s: string) => `enc:${s}`, decrypt: (c: string) => c.slice(4) }
let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'xco-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

const card = (companyId: string, id: string, extra: any = {}): any => ({ id, companyId, name: 'P', profileId: 'p', teamId: 'T', sources: [], ...extra })

describe('sessions', () => {
  it('the same card and tab in two working spaces never share a session name', () => {
    const a = partitionFor({ kind: 'card-tab', companyId: 'co_a', cardId: 'card1', tabId: 'slack' })
    const b = partitionFor({ kind: 'card-tab', companyId: 'co_b', cardId: 'card1', tabId: 'slack' })
    expect(a).not.toBe(b)
  })
})

describe('trace and powers through the real handlers', () => {
  function world() {
    const projects = [card('co_a', 'card1'), card('co_b', 'card2')]
    const store = { listProjects: async () => projects, upsertProject: async ({ project }: any) => { projects[projects.findIndex((p) => p.id === project.id)] = project; return project } } as any
    const trace = new TraceBuffer()
    const hub = createTraceHub({ log: () => undefined })
    const h = createCollectionsHandlers({ monitorStore: store, tabKeys: new TabKeyStore(dir, vault), trace: hub.buffer, onPowersChanged: () => undefined })
    return { h, hub, trace, projects }
  }
  it('a card reads only its own events; the global view only its own working space', async () => {
    const { h, hub } = world()
    await hub.run({ event: 'send', companyId: 'co_a', cardId: 'card1' }, async () => 1)
    await hub.run({ event: 'send', companyId: 'co_b', cardId: 'card2' }, async () => 1)
    const a = await h.traceRead({ scope: 'card', projectId: 'card1' }); const b = await h.traceRead({ scope: 'card', projectId: 'card2' })
    expect(a.ok && a.value.map((e) => e.companyId)).toEqual(['co_a']); expect(b.ok && b.value.map((e) => e.companyId)).toEqual(['co_b'])
    const ga = await h.traceRead({ scope: 'global', companyId: 'co_a' })
    expect(ga.ok && ga.value.every((e) => e.companyId === 'co_a')).toBe(true)
  })
  it('powers and tab keys of one card are invisible from another', async () => {
    const { h, projects } = world()
    await h.powersSet({ projectId: 'card1', suiteId: 'slack', enabled: true })
    expect(projects.find((p) => p.id === 'card1')?.powers?.slack.enabled).toBe(true)
    expect(projects.find((p) => p.id === 'card2')?.powers).toBeUndefined()
    await h.tabKeySet({ projectId: 'card1', tabId: 'tabA', key: 'k1' })
    expect((await h.tabKeysList('card2') as any).value).toEqual([])
    expect((await h.tabKeysList('card1') as any).value).toHaveLength(1)
  })
})

describe('agents', () => {
  it('a request from one card to another card\'s agent is refused before the agent runs', async () => {
    const hub = createTraceHub({ log: () => undefined }); const agents = new ChildAgents(); const handler = vi.fn(async () => ({ status: 'ok' as const }))
    agents.register(formatAddress('slack', 'card2'), handler)
    const r = await delegate(createRequest({ from: formatAddress('xomni', 'card1'), to: formatAddress('slack', 'card2'), intent: 'send_message' }, 'x', new Date()), { agents, run: hub.run, companyId: 'co_a' })
    expect(r.status).toBe('denied'); expect(handler).not.toHaveBeenCalled()
  })
  it('removing a card removes only its agents', () => {
    const agents = new ChildAgents(); const ok = async () => ({ status: 'ok' as const })
    agents.register(formatAddress('slack', 'card1'), ok); agents.register(formatAddress('slack', 'card2'), ok)
    agents.removeCard('card1')
    expect(agents.addresses()).toEqual([formatAddress('slack', 'card2')])
  })
})
