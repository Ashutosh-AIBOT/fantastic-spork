import { describe, expect, it } from 'vitest'
import { powerHealth, type HealthSource } from '../../../src/shared/powers'
import { createCollectionsHandlers } from '../../../src/main/collections/handlers'
import { vi } from 'vitest'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const src = (over: Partial<HealthSource> = {}): HealthSource => ({ platform: 'slack', enabled: true, workspaceName: 'Acme', status: 'connected', ...over })

describe('powerHealth', () => {
  it('no account for the site yet: added, with where to add one', () => {
    expect(powerHealth([], 'slack')).toMatchObject({ status: 'added' })
    expect(powerHealth([src({ platform: 'teams' })], 'slack').reason).toContain('Sources')
    expect(powerHealth(undefined, 'slack').status).toBe('added')
  })
  it('a disabled source does not count', () => {
    expect(powerHealth([src({ enabled: false })], 'slack').status).toBe('added')
  })
  it('connected, or no status recorded, with no failed read is connected', () => {
    expect(powerHealth([src()], 'slack')).toEqual({ status: 'connected' })
    expect(powerHealth([src({ status: undefined })], 'slack').status).toBe('connected')
  })
  it('each login problem is an error that says what to do', () => {
    expect(powerHealth([src({ status: 'needs-login' })], 'slack')).toEqual({ status: 'error', reason: 'Sign in again to Acme.' })
    expect(powerHealth([src({ status: 'challenge' })], 'slack').reason).toContain('security check')
    expect(powerHealth([src({ status: 'adapter-broken' })], 'slack').reason).toContain('needs an update')
  })
  it('running is connecting; paused is degraded', () => {
    expect(powerHealth([src({ status: 'running' })], 'slack').status).toBe('connecting')
    expect(powerHealth([src({ status: 'paused' })], 'slack')).toMatchObject({ status: 'degraded', reason: 'Acme is paused.' })
  })
  it('a failed or partial last read is degraded and keeps the real error text', () => {
    expect(powerHealth([src({ lastScrapeStatus: 'error', lastScrapeError: 'rate limited' })], 'slack')).toEqual({ status: 'degraded', reason: 'rate limited' })
    expect(powerHealth([src({ lastScrapeStatus: 'error' })], 'slack').reason).toContain('failed')
    expect(powerHealth([src({ lastScrapeStatus: 'partial' })], 'slack').reason).toContain('partial')
    expect(powerHealth([src({ lastScrapeStatus: 'success' })], 'slack').status).toBe('connected')
  })
  it('several accounts: some in trouble is degraded and counts them; all in trouble is an error', () => {
    const mixed = powerHealth([src(), src({ status: 'needs-login', workspaceName: 'Beta' })], 'slack')
    expect(mixed.status).toBe('degraded'); expect(mixed.reason).toContain('1 of 2 accounts need attention')
    expect(powerHealth([src({ status: 'needs-login' }), src({ status: 'challenge' })], 'slack').status).toBe('error')
  })
  it('only accounts of that site are looked at', () => {
    expect(powerHealth([src({ platform: 'whatsapp', status: 'needs-login' }), src()], 'slack').status).toBe('connected')
  })
})

describe('the Add Power view shows live health for powers that are on', () => {
  const project: any = {
    id: 'p1', profileId: 'p', teamId: 'T', name: 'P',
    powers: { slack: { enabled: true, addedAt: 'x', status: 'added' }, whatsapp: { enabled: false, addedAt: 'x', status: 'added' } },
    sources: [{ ...src({ status: 'needs-login' }), id: 's', channels: [] }, { platform: 'whatsapp', enabled: true, status: 'needs-login', channels: [] }]
  }
  it('a power that is on gets its health and reason; a power that is off stays not-added whatever its source says', async () => {
    const h = createCollectionsHandlers({ monitorStore: { listProjects: async () => [project], upsertProject: vi.fn() } as any, tabKeys: {} as any, trace: {} as any, onPowersChanged: vi.fn() })
    const r = await h.powersList('p1')
    if (!r.ok) throw new Error(r.error)
    expect(r.value.powers.find((p) => p.id === 'slack')).toMatchObject({ state: 'error', reason: 'Sign in again to Acme.' })
    expect(r.value.powers.find((p) => p.id === 'whatsapp')).toMatchObject({ state: 'not-added' })
    expect(r.value.powers.find((p) => p.id === 'teams')).toMatchObject({ state: 'not-added' })
  })
})
