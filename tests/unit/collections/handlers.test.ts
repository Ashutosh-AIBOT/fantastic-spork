import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCollectionsHandlers } from '../../../src/main/collections/handlers'
import { TabKeyStore } from '../../../src/main/dashboard/tab-key-store'
import { TraceBuffer } from '../../../src/shared/trace'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const vault = { encrypt: (s: string) => `enc:${s}`, decrypt: (c: string) => c.slice(4) }
let dir: string
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'collh-')) })
afterEach(async () => { await rm(dir, { recursive: true, force: true }) })

function setup(projects: any[] = [{ id: 'card1', companyId: 'co_a', name: 'P', profileId: 'p', teamId: 'T' }]) {
  const store = { listProjects: async () => projects, upsertProject: vi.fn(async ({ project }: any) => { const i = projects.findIndex((p) => p.id === project.id); projects[i] = project; return project }) } as any
  const trace = new TraceBuffer()
  const changed = vi.fn()
  const h = createCollectionsHandlers({ monitorStore: store, tabKeys: new TabKeyStore(dir, vault), trace, onPowersChanged: changed })
  return { h, trace, changed, projects, store }
}
const ev = (over: any = {}) => ({ id: Math.random().toString(), ts: new Date().toISOString(), event: 'slack.send_message', outcome: 'ok', durationMs: 5, companyId: 'co_a', cardId: 'card1', suiteId: 'slack', ...over })

describe('powers', () => {
  it('lists every known suite; a legacy card is not gated and every row is not-added', async () => {
    const r = await setup().h.powersList('card1')
    expect(r).toMatchObject({ ok: true, value: { projectId: 'card1', gated: false } })
    if (!r.ok) throw new Error()
    expect(r.value.powers.filter((p) => p.group !== 'domains' && p.group !== 'world-leaders' && p.group !== 'jobs' && p.group !== 'leads' && p.group !== 'world').map((p) => p.id).sort()).toEqual(['agentwork', 'naukri', 'notebooklm', 'slack', 'teams', 'whatsapp'])
    expect(r.value.powers.filter((p) => p.group === 'domains')).toHaveLength(101)
    expect(r.value.powers.filter((p) => p.group === 'world-leaders')).toHaveLength(23)
    expect(r.value.powers.filter((p) => p.group === 'jobs').map((p) => p.id)).toEqual(['jobs-ai-and-tech-career-pages', 'jobs-job-portals', 'jobs-remote-jobs', 'jobs-sarkari-jobs'])
    expect(r.value.powers.filter((p) => p.group === 'leads')).toHaveLength(7)
    expect(r.value.powers.filter((p) => p.group === 'world')).toHaveLength(54)
    expect(new Set(r.value.powers.map((p) => p.state))).toEqual(new Set(['not-added']))
    expect(r.value.powers.find((p) => p.id === 'domain-001')).toMatchObject({ name: 'Astronomy and cosmos', group: 'domains', count: 155 })
    expect(Object.fromEntries(r.value.powers.filter((p) => p.group !== 'domains' && p.group !== 'world-leaders' && p.group !== 'jobs' && p.group !== 'leads' && p.group !== 'world').map((p) => [p.id, p.group]))).toEqual({ slack: 'full-control', teams: 'full-control', whatsapp: 'full-control', agentwork: 'full-control', naukri: 'jobs-scrapper', notebooklm: 'automation-flows' })
  })
  it('switching a power on gates the card, shows the state, and tells the agents to follow', async () => {
    const { h, changed } = setup()
    const r = await h.powersSet({ projectId: 'card1', suiteId: 'slack', enabled: true })
    if (!r.ok) throw new Error(r.error)
    expect(r.value.gated).toBe(true)
    expect(r.value.powers.find((p) => p.id === 'slack')).toMatchObject({ state: 'added' })
    expect(r.value.powers.find((p) => p.id === 'teams')?.state).toBe('not-added')
    expect(changed).toHaveBeenCalledTimes(1)
    expect(changed.mock.calls[0][0].powers.slack.enabled).toBe(true)
  })
  it('switching it off shows not-added again but the card stays gated', async () => {
    const { h } = setup()
    await h.powersSet({ projectId: 'card1', suiteId: 'slack', enabled: true })
    const r = await h.powersSet({ projectId: 'card1', suiteId: 'slack', enabled: false })
    expect(r).toMatchObject({ ok: true, value: { gated: true } })
  })
  it('a domain and a field of world leaders can be switched on; unknown ones cannot', async () => {
    const { h } = setup()
    for (const id of ['domain-001', 'domain-100', 'leaders-ai-leaders']) expect(await h.powersSet({ projectId: 'card1', suiteId: id, enabled: true }), id).toMatchObject({ ok: true })
    const r = await h.powersSet({ projectId: 'card1', suiteId: 'domain-007', enabled: true })
    if (!r.ok) throw new Error(r.error)
    expect(r.value.powers.filter((p) => p.state === 'added').map((p) => p.id).sort()).toEqual(['domain-001', 'domain-007', 'domain-100', 'leaders-ai-leaders'])
    expect(await h.powersSet({ projectId: 'card1', suiteId: 'domain-101', enabled: true })).toMatchObject({ ok: false })
    expect(await h.powersSet({ projectId: 'card1', suiteId: 'leaders-nobody', enabled: true })).toMatchObject({ ok: false })
  })
  it('refuses an unknown suite, an unknown card and garbage input without changing anything', async () => {
    const { h, changed, store } = setup()
    expect(await h.powersSet({ projectId: 'card1', suiteId: 'nope', enabled: true })).toMatchObject({ ok: false })
    expect(await h.powersSet({ projectId: 'ghost', suiteId: 'slack', enabled: true })).toMatchObject({ ok: false, error: expect.stringContaining('no longer exists') })
    expect(await h.powersSet(undefined as never)).toMatchObject({ ok: false })
    expect(changed).not.toHaveBeenCalled(); expect(store.upsertProject).not.toHaveBeenCalled()
  })
})

describe('trace read', () => {
  it('a card sees only its own events, scoped by the card\'s own working space', async () => {
    const { h, trace } = setup()
    trace.add(ev()); trace.add(ev({ cardId: 'card2' })); trace.add(ev({ companyId: 'co_b' }))
    const r = await h.traceRead({ scope: 'card', projectId: 'card1' })
    if (!r.ok) throw new Error(r.error)
    expect(r.value).toHaveLength(1); expect(r.value[0].cardId).toBe('card1'); expect(r.value[0].companyId).toBe('co_a')
  })
  it('the global view is per working space and never mixes working spaces', async () => {
    const { h, trace } = setup()
    trace.add(ev()); trace.add(ev({ companyId: 'co_b' }))
    const a = await h.traceRead({ scope: 'global', companyId: 'co_a' })
    expect(a.ok && a.value.every((e) => e.companyId === 'co_a')).toBe(true)
    expect(a.ok && a.value).toHaveLength(1)
  })
  it('filters by outcome and suite', async () => {
    const { h, trace } = setup()
    trace.add(ev({ outcome: 'denied' })); trace.add(ev({ outcome: 'ok', suiteId: 'whatsapp' }))
    expect((await h.traceRead({ scope: 'card', projectId: 'card1', outcome: 'denied' }) as any).value).toHaveLength(1)
    expect((await h.traceRead({ scope: 'card', projectId: 'card1', suiteId: 'whatsapp' }) as any).value).toHaveLength(1)
  })
  it('asks for a card or a working space, and reports an unknown card', async () => {
    const { h } = setup()
    expect(await h.traceRead({ scope: 'global' })).toMatchObject({ ok: false })
    expect(await h.traceRead({ scope: 'card', projectId: 'ghost' })).toMatchObject({ ok: false })
    expect(await h.traceRead({ scope: 'x' } as never)).toMatchObject({ ok: false })
  })
})

describe('tab keys', () => {
  it('sets, lists masked, and clears a key; the raw key is never returned', async () => {
    const { h } = setup()
    const set = await h.tabKeySet({ projectId: 'card1', tabId: 'tabA', key: 'nvapi-FAKEFAKE0000abcd' })
    expect(set).toMatchObject({ ok: true, value: [{ tabId: 'tabA', mask: '••••abcd' }] })
    expect(JSON.stringify(set)).not.toContain('FAKEFAKE0000')
    expect((await h.tabKeySet({ projectId: 'card1', tabId: 'tabA', key: null }) as any).value).toEqual([])
  })
  it('refuses an unknown card and an unsafe tab id', async () => {
    const { h } = setup()
    expect(await h.tabKeySet({ projectId: 'ghost', tabId: 't', key: 'k' })).toMatchObject({ ok: false })
    expect(await h.tabKeySet({ projectId: 'card1', tabId: '../x', key: 'k' })).toMatchObject({ ok: false })
    expect(await h.tabKeysList('ghost')).toMatchObject({ ok: false })
  })
})
