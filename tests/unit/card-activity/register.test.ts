import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'

const handlers = new Map<string, (e: unknown, p: unknown) => unknown>()
vi.mock('electron', () => ({ ipcMain: { handle: (ch: string, fn: (e: unknown, p: unknown) => unknown) => handlers.set(ch, fn) }, app: { getPath: () => tmpdir() } }))

const dir = mkdtempSync(join(tmpdir(), 'activity-reg-'))
afterAll(async () => { (await import('../../../src/main/card-activity')).stopCardActivity(); rmSync(dir, { recursive: true, force: true }) })

describe('card activity wiring', () => {
  it('stores renderer batches, copies card log lines and agent calls in, and serves read/cards over IPC', async () => {
    const { registerCardActivity } = await import('../../../src/main/card-activity')
    const { log } = await import('../../../src/main/logging')
    const store = registerCardActivity(dir)
    const call = (ch: string, p?: unknown): Promise<{ ok: boolean; value: unknown }> => Promise.resolve(handlers.get(ch)!({}, p) as { ok: boolean; value: unknown })

    expect((await call('activity:append', [{ t: Date.now(), kind: 'click', cardId: 'vp-ashutosh-card-freelance-1', level: 'L12', target: { text: 'Send' } }])).value).toBe(1)
    log.project('vp-ashutosh-card-freelance-1', 'info', 'sync', 'messages synced')
    log.project('vp-ashutosh-card-profilehome', 'info', 'a2a', 'agent mcp:hermes · run_malware_scan · done')
    log.info('app-wide line without a card')

    expect(store.read({ cardId: 'vp-ashutosh-card-freelance-1' }).map((e) => [e.kind, e.level])).toEqual([['click', 'L12'], ['log', 'L12']])
    expect(store.read({ cardId: 'vp-ashutosh-card-profilehome' })[0]).toMatchObject({ kind: 'agent', level: 'L11', detail: '[info] agent mcp:hermes · run_malware_scan · done' })
    const read = await call('activity:read', { cardId: 'vp-ashutosh-card-freelance-1', kinds: ['click'] })
    expect(read).toMatchObject({ ok: true, value: [{ kind: 'click' }] })
    const cards = (await call('activity:cards')).value as Array<{ cardId: string }>
    expect(cards.map((c) => c.cardId).sort()).toEqual(['vp-ashutosh-card-freelance-1', 'vp-ashutosh-card-profilehome'])
  })
})
