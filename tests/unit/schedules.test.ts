import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cadenceText, isDue, nextRunOf, validateSchedule } from '../../src/shared/schedules'
import { UserScheduleStore } from '../../src/main/schedules/user-store'
import { listSystemJobs, type SystemJobSources } from '../../src/main/schedules/system-jobs'
import { fireDue } from '../../src/main/schedules'
import { approvalBelongsTo } from '../../src/renderer/src/lib/cards/card-permissions'

const seg = (level: string, id: string) => ({ level: level as never, id, name: id })
const EARTH = [seg('L1', 'L1:the-void'), seg('L2', 'L2:v1'), seg('L3', 'L3:mw'), seg('L4', 'L4:o'), seg('L5', 'L5:sol'), seg('L6', 'L6:earth')]
const INDIA = [...EARTH, seg('L7', 'L7:india')]
const MARS = [...EARTH.slice(0, 5), seg('L6', 'L6:mars')]

describe('schedule maths (local time)', () => {
  it('next run of daily, weekly and once', () => {
    const now = new Date(2026, 10, 27, 10, 0) // Friday 10:00
    expect(nextRunOf({ type: 'daily', time: '09:00' }, now)).toEqual(new Date(2026, 10, 28, 9, 0))
    expect(nextRunOf({ type: 'daily', time: '11:30' }, now)).toEqual(new Date(2026, 10, 27, 11, 30))
    expect(nextRunOf({ type: 'weekly', day: 0, time: '03:00' }, now)).toEqual(new Date(2026, 10, 29, 3, 0))
    expect(nextRunOf({ type: 'weekly', day: 5, time: '10:00' }, now)).toEqual(new Date(2026, 11, 4, 10, 0))
    expect(nextRunOf({ type: 'once', at: new Date(2026, 10, 1).toISOString() }, now)).toBeNull()
    expect(cadenceText({ type: 'weekly', day: 1, time: '08:00' })).toBe('every Monday 08:00')
  })
  it('is due once after its time passed, even after a long sleep; paused never is', () => {
    const base = { cadence: { type: 'daily' as const, time: '09:00' }, enabled: true, createdAt: new Date(2026, 10, 20, 12).toISOString(), lastFiredAt: null }
    expect(isDue(base, new Date(2026, 10, 21, 8, 59))).toBe(false)
    expect(isDue(base, new Date(2026, 10, 27, 10))).toBe(true)
    expect(isDue({ ...base, lastFiredAt: new Date(2026, 10, 27, 9, 0, 30).toISOString() }, new Date(2026, 10, 27, 10))).toBe(false)
    expect(isDue({ ...base, enabled: false }, new Date(2026, 10, 27, 10))).toBe(false)
  })
  it('refuses schedules the runner could not honour', () => {
    const now = new Date(2026, 10, 27)
    expect(validateSchedule({ title: ' ', cadence: { type: 'daily', time: '09:00' } }, now)).toMatch(/name/)
    expect(validateSchedule({ title: 'x', cadence: { type: 'daily', time: '25:00' } }, now)).toMatch(/HH:MM/)
    expect(validateSchedule({ title: 'x', cadence: { type: 'weekly', day: 9, time: '09:00' } }, now)).toMatch(/day/)
    expect(validateSchedule({ title: 'x', cadence: { type: 'once', at: '2020-01-01T00:00:00Z' } }, now)).toMatch(/future/)
  })
})

describe('user schedules are per card, isolated, and fire once', () => {
  let dir: string; let now: Date; let store: UserScheduleStore
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'sched-')); now = new Date(2026, 10, 27, 8, 0); store = new UserScheduleStore(join(dir, 's.json'), () => now) })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  it('a card lists its own; a parent with "include children" also sees its descendants; never siblings or parents', () => {
    store.add({ cardId: 'L6:earth', cardPath: EARTH, title: 'Earth check', cadence: { type: 'daily', time: '09:00' } })
    store.add({ cardId: 'L7:india', cardPath: INDIA, title: 'India check', cadence: { type: 'daily', time: '09:00' } })
    store.add({ cardId: 'L6:mars', cardPath: MARS, title: 'Mars check', cadence: { type: 'daily', time: '09:00' } })
    expect(store.list({ cardId: 'L6:earth' }).map((s) => s.title)).toEqual(['Earth check'])
    expect(store.list({ cardId: 'L6:earth', path: EARTH, includeChildren: true }).map((s) => s.title)).toEqual(['Earth check', 'India check'])
    expect(store.list({ cardId: 'L7:india', path: INDIA, includeChildren: true }).map((s) => s.title)).toEqual(['India check'])
  })

  it('only the owning card can pause or delete a schedule', () => {
    const s = store.add({ cardId: 'L7:india', cardPath: INDIA, title: 'x', cadence: { type: 'daily', time: '09:00' } })
    expect(() => store.setEnabled('L6:earth', s.id, false)).toThrow(/No such schedule/)
    expect(store.remove('L6:earth', s.id)).toBe(false)
    expect(store.setEnabled('L7:india', s.id, false).enabled).toBe(false)
    expect(store.remove('L7:india', s.id)).toBe(true)
    expect(store.list({ cardId: 'L7:india' })).toEqual([])
  })

  it('fires due schedules once, notifies, and logs on that card only; a once-schedule then turns off', () => {
    store.add({ cardId: 'L6:earth', cardPath: EARTH, title: 'Daily', cadence: { type: 'daily', time: '09:00' } })
    store.add({ cardId: 'L6:earth', cardPath: EARTH, title: 'Once', cadence: { type: 'once', at: new Date(2026, 10, 27, 9, 30).toISOString() } })
    const notes: string[] = []
    now = new Date(2026, 10, 27, 10, 0)
    expect(fireDue(store, (t) => notes.push(t)).map((s) => s.title)).toEqual(['Daily', 'Once'])
    expect(notes).toEqual(['⏰ Daily', '⏰ Once'])
    expect(fireDue(store, () => undefined)).toEqual([])
    expect(store.list({ cardId: 'L6:earth' }).find((s) => s.title === 'Once')?.enabled).toBe(false)
  })
})

describe('system jobs come from the real last results', () => {
  const src = (over: Partial<SystemJobSources> = {}): SystemJobSources => ({
    now: () => new Date('2026-11-27T10:00:00Z'), morningReport: () => null, lastAutoScan: () => null, lastFullAt: () => null, intelAgeDays: () => null,
    activity: () => ({ purge: null, clock: null }), ...over
  })
  it('nothing ran yet: every job says so, and the Full scan is due now', () => {
    const jobs = listSystemJobs(src())
    expect(jobs.map((j) => j.id)).toEqual(['morning-routine', 'vault-backup', 'auto-mini', 'weekly-full', 'threat-intel', 'activity-purge', 'clock-check'])
    expect(jobs.every((j) => j.lastOutcome === 'never')).toBe(true)
    expect(jobs.find((j) => j.id === 'weekly-full')?.detail).toBe('due now')
  })
  it('reads outcomes: HIGH on the last auto Mini, stale intel, an unverified clock', () => {
    const jobs = listSystemJobs(src({
      lastAutoScan: () => ({ at: Date.parse('2026-11-27T08:00:00Z'), mode: 'mini', counts: { critical: 0, high: 1 } }),
      intelAgeDays: () => 5,
      activity: () => ({ purge: { at: Date.parse('2026-11-27T07:00:00Z'), ok: true }, clock: { checkedAt: Date.parse('2026-11-27T09:30:00Z'), skewMs: null } })
    }))
    const by = (id: string) => jobs.find((j) => j.id === id)!
    expect(by('auto-mini').lastOutcome).toBe('warn')
    expect(by('threat-intel')).toMatchObject({ lastOutcome: 'warn', detail: '5 days old' })
    expect(by('activity-purge').lastOutcome).toBe('ok')
    expect(by('clock-check')).toMatchObject({ lastOutcome: 'warn', detail: 'time not verified (offline)' })
  })
})

describe('Permissions: which card a request belongs to', () => {
  const a = { personId: 'vp-person-ashutosh', args: { cardId: 'vp-ashutosh-card-freelance-1' } }
  it('the card it acts on, the person\'s Profile Home and Identity, and The Void; nobody else', () => {
    expect(approvalBelongsTo({ cardId: 'vp-ashutosh-card-freelance-1', level: 'L12' }, a)).toBe(true)
    expect(approvalBelongsTo({ cardId: 'vp-ashutosh-card-content-1', level: 'L12' }, a)).toBe(false)
    expect(approvalBelongsTo({ cardId: 'vp-ashutosh-card-profilehome', level: 'L11' }, a)).toBe(true)
    expect(approvalBelongsTo({ cardId: 'vp-thiago-card-profilehome', level: 'L11' }, a)).toBe(false)
    expect(approvalBelongsTo({ cardId: 'L8:vp-person-ashutosh', level: 'L8' }, a)).toBe(true)
    expect(approvalBelongsTo({ cardId: 'L8:vp-person-thiago', level: 'L8' }, a)).toBe(false)
    expect(approvalBelongsTo({ cardId: 'L1:the-void', level: 'L1' }, a)).toBe(true)
    expect(approvalBelongsTo({ cardId: 'L6:earth', level: 'L6' }, a)).toBe(false)
  })
})
