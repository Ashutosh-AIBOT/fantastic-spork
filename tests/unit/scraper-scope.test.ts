import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { planScope, readOwned, runScopePlan, type ReadableSite } from '../../src/main/scraper-control/apply-scope'
import { OWNER_ID, SYSTEM_ID, defaultControl, type FamilyId, type ProfileControl } from '../../src/shared/scraper-control'

const site = (id: string, status = 'pending', kind: 'job' | 'source' = 'source'): ReadableSite => ({ id, kind, status })
const readable: ReadableSite[] = [...Array.from({ length: 120 }, (_, i) => site(`ld-${i}`)), site('ld-linkonly', 'tool'), ...Array.from({ length: 5 }, (_, i) => site(`es-${i}`)), site('wc-a'), site('jb-a'), site('news-a'), site('arbeitnow', 'custom', 'job')]
const ctl = (p: string, fam: Partial<Record<FamilyId, boolean>>, grants: string[] = []): ProfileControl => { const d = defaultControl(p); return { ...d, families: { jobs: false, news: false, companies: false, events: false, leads: false, ...fam }, grants } }

describe('what the controller switches on in the scrapers', () => {
  it('Leads on ⇒ exactly the readable ld- sites (not link-only ones), 50 at a time; the owner defaults (jobs+news) switch nothing', () => {
    const none = planScope({ controls: { [OWNER_ID]: defaultControl(OWNER_ID) }, readable, isOn: () => false, owned: [] }); expect(none.enable).toEqual([]); expect(none.needed).toBe(0)
    const p = planScope({ controls: { [OWNER_ID]: ctl(OWNER_ID, { leads: true }) }, readable, isOn: () => false, owned: [] })
    expect(p.enable).toHaveLength(50); expect(p.enable.every((id) => /^ld-\d+$/.test(id))).toBe(true); expect(p.needed).toBe(120); expect(p.pending).toBe(70); expect(p.owned).toEqual(p.enable)
  })
  it('the next call continues where it stopped; sites already on (by hand) are not taken over', () => {
    const on = new Set(['ld-0', 'ld-1']); const p = planScope({ controls: { [OWNER_ID]: ctl(OWNER_ID, { leads: true }) }, readable, isOn: (id) => on.has(id), owned: [] })
    expect(p.enable).not.toContain('ld-0'); expect(p.owned).not.toContain('ld-0'); expect(p.needed).toBe(120)
  })
  it('two profiles both want Events: one switches off ⇒ stay on; both off ⇒ the controller\'s sites go off, hand-switched ones stay on', () => {
    const c1 = { [OWNER_ID]: ctl(OWNER_ID, { events: true }), 'vp-person-t': ctl('vp-person-t', { events: true }) }
    const on = new Set(['es-0', 'es-1', 'es-2']); const owned = ['es-1', 'es-2'] // es-0 was switched on by hand
    expect(planScope({ controls: { ...c1, [OWNER_ID]: ctl(OWNER_ID, {}) }, readable, isOn: (id) => on.has(id), owned }).disable).toEqual([])
    const off = planScope({ controls: { [OWNER_ID]: ctl(OWNER_ID, {}), 'vp-person-t': ctl('vp-person-t', {}) }, readable, isOn: (id) => on.has(id), owned })
    expect(off.disable.sort()).toEqual(['es-1', 'es-2']); expect(off.owned).toEqual([])
  })
  it('a grant to the scrapers\' own profile opens its families for the one who was granted', () => {
    const controls = { [OWNER_ID]: ctl(OWNER_ID, {}, [SYSTEM_ID]), [SYSTEM_ID]: ctl(SYSTEM_ID, { companies: true }) }
    expect(planScope({ controls, readable, isOn: () => false, owned: [] }).enable).toEqual(['wc-a'])
  })
  it('news and the job sites are never switched on by the controller (thousands of sites)', () => {
    const p = planScope({ controls: { [OWNER_ID]: ctl(OWNER_ID, { news: true, jobs: true }) }, readable, isOn: () => false, owned: [] }); expect(p.enable).toEqual([])
  })
})

describe('running a plan against the scope', () => {
  it('switches in chunks, remembers what it switched on, and switches those off again later', async () => {
    const f = join(mkdtempSync(join(tmpdir(), 'sc-')), 'owned.json'); const on = new Set<string>(); const calls: Array<[number, boolean]> = []
    const access = { isOn: (id: string) => on.has(id), toggleMany: async (ids: string[], v: boolean) => { calls.push([ids.length, v]); for (const i of ids) v ? on.add(i) : on.delete(i) } }
    const big: ReadableSite[] = Array.from({ length: 1200 }, (_, i) => site(`wc-${i}`))
    const a = await runScopePlan({ controls: { [OWNER_ID]: ctl(OWNER_ID, { companies: true }) }, readable: big, access, ownedFile: f, batch: 1100 })
    expect(calls).toEqual([[500, true], [500, true], [100, true]]); expect(a.pending).toBe(100); expect(readOwned(f)).toHaveLength(1100); expect(on.size).toBe(1100)
    const b = await runScopePlan({ controls: { [OWNER_ID]: ctl(OWNER_ID, { companies: true }) }, readable: big, access, ownedFile: f, batch: 1100 }); expect(b.enable).toHaveLength(100); expect(on.size).toBe(1200)
    const c = await runScopePlan({ controls: { [OWNER_ID]: ctl(OWNER_ID, {}) }, readable: big, access, ownedFile: f }); expect(c.disable).toHaveLength(1200); expect(on.size).toBe(0); expect(readOwned(f)).toEqual([])
  })
  it('a damaged or hostile owned file is ignored (only plain site ids are accepted)', async () => {
    const f = join(mkdtempSync(join(tmpdir(), 'sc-')), 'owned.json'); require('node:fs').writeFileSync(f, JSON.stringify({ owned: ['ok-1', '../../x', 5, 'A B'] })); expect(readOwned(f)).toEqual(['ok-1'])
    require('node:fs').writeFileSync(f, '{bad'); expect(readOwned(f)).toEqual([])
  })
})
