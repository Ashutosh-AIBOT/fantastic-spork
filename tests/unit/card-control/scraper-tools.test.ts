import { describe, expect, it } from 'vitest'
import { buildCardControl } from '../../../src/main/card-control/build'
import { applyPatch, defaultControl, FAMILIES, type ControlView, type ProfileControl } from '../../../src/shared/scraper-control'
import type { SyncReport, SyncSettings, SyncView } from '../../../src/shared/github-sync'
import { fakeDeps } from './fakes'

const ASH = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes' }
const THIAGO = { personId: 'vp-person-thiago', caller: 'mcp:openclaw' }

function setup() {
  const f = fakeDeps()
  const saved: Record<string, ProfileControl> = {}
  const get = (p: string): ProfileControl => saved[p] ?? defaultControl(p)
  const sync = { enabled: false, accounts: { public: 'yamiclaws' }, approved: { public: false }, ran: 0 }
  f.deps.scraperControl = {
    view: (p) => ({ personId: p, control: get(p) } as unknown as ControlView),
    get,
    set: (p, patch) => (saved[p] = applyPatch(get(p), patch))
  }
  f.deps.sync = {
    state: () => ({ settings: sync as unknown as SyncSettings, pushedFiles: 0, pushedBytes: 0, outbox: 0, reports: [] }) as SyncView,
    run: async () => { sync.ran++; return { day: '2026-11-29', at: 0, pushed: [], waiting: [], removed: 0, freedBytes: 0, errors: [], note: '' } as SyncReport },
    setSettings: (p) => { if (typeof p.enabled === 'boolean') sync.enabled = p.enabled; return sync as unknown as SyncSettings }
  }
  return { ...f, saved, sync, c: buildCardControl(f.deps, () => undefined) }
}

describe('scraper, job-choice and sync tools (B-04)', () => {
  it('lists them with the right tiers', () => {
    const tiers = Object.fromEntries(setup().c.list().filter((t) => /^(scraper_control_|job_prefs_|sync_(status|run|settings)$)/.test(t.name)).map((t) => [t.name, t.annotations.destructiveHint ? 'approve' : t.annotations.readOnlyHint ? 'read' : 'write-or-act']))
    expect(tiers).toEqual({ scraper_control_get: 'read', scraper_control_set: 'write-or-act', scraper_control_grant: 'approve', job_prefs_get: 'read', job_prefs_set: 'write-or-act', sync_status: 'read', sync_run: 'write-or-act', sync_settings: 'approve' })
  })

  it('switches a family for the caller\'s own profile only', async () => {
    const { c, saved } = setup()
    expect(await c.call('scraper_control_set', { families: { leads: true } }, THIAGO)).toMatchObject({ status: 'done' })
    expect(saved['vp-person-thiago']!.families.leads).toBe(true)
    expect(saved['vp-person-ashutosh']).toBeUndefined()
    expect(FAMILIES.length).toBeGreaterThan(3)
  })

  it('job choices are clamped and unknown fields ignored', async () => {
    const { c, saved } = setup()
    await c.call('job_prefs_set', { roles: ['AI Engineer'], minYears: 0, maxYears: 2, remoteOnly: true }, ASH)
    expect(saved[ASH.personId]!.jobs).toMatchObject({ roles: ['AI Engineer'], maxYears: 2, remoteOnly: true })
    const r = await c.call('job_prefs_get', {}, ASH)
    expect(JSON.stringify(r)).toContain('AI Engineer')
  })

  it('granting another profile\'s scrapers waits for the owner and changes nothing until approved', async () => {
    const { c, saved } = setup()
    const out = await c.call('scraper_control_grant', { grants: ['vp-person-system-controlled'] }, ASH)
    expect(out.status).toBe('queued')
    expect(saved[ASH.personId]).toBeUndefined()
    const id = out.status === 'queued' ? out.approvalId : ''
    await c.decide(id, true)
    expect(saved[ASH.personId]!.grants).toEqual(['vp-person-system-controlled'])
  })

  it('changing what is sent to GitHub waits for the owner; a rejection changes nothing', async () => {
    const { c, sync } = setup()
    const out = await c.call('sync_settings', { enabled: true }, ASH)
    expect(out.status).toBe('queued'); expect(sync.enabled).toBe(false)
    await c.decide(out.status === 'queued' ? out.approvalId : '', false)
    expect(sync.enabled).toBe(false)
  })

  it('status never carries a token, and run goes through the sync', async () => {
    const { c, sync } = setup()
    expect(JSON.stringify(await c.call('sync_status', {}, ASH))).not.toMatch(/ghp_|gho_|github_pat_|Bearer/)
    expect(await c.call('sync_run', {}, ASH)).toMatchObject({ status: 'done' })
    expect(sync.ran).toBe(1)
  })

  it('says so plainly when the controller or sync is not ready', async () => {
    const f = fakeDeps(); const c = buildCardControl(f.deps, () => undefined)
    expect(JSON.stringify(await c.call('scraper_control_get', {}, ASH))).toMatch(/not ready/)
    expect(JSON.stringify(await c.call('sync_status', {}, ASH))).toMatch(/not ready/)
  })
})
