import { describe, expect, it } from 'vitest'
import { applyPrefs, applyPrefsCached, judgeJob, roleOf, yearsOf } from '../../src/shared/job-filter'
import { ALL_ROLES, ROLE_GROUPS } from '../../src/shared/job-roles'
import { DEFAULT_JOBS, defaultControl, OWNER_ID } from '../../src/shared/scraper-control'
import type { FeedItem } from '../../src/shared/report-feed'

const P = { ...DEFAULT_JOBS, roles: ['AI Engineer', 'Generative AI Engineer', 'Python Developer', 'AI/ML Engineer', 'Full Stack Developer'], maxYears: 1 }
const job = (o: Partial<FeedItem> = {}) => ({ title: 'Generative AI Engineer', snippet: '', org: 'Acme', location: 'Pune', remote: false, ...o })

describe('roles-list.txt in the app', () => {
  it('has the 7 groups in priority order, AI / Generative AI first', () => {
    expect(ROLE_GROUPS).toHaveLength(7); expect(ROLE_GROUPS[0]!.title).toBe('AI / Generative AI roles'); expect(ROLE_GROUPS[0]!.roles[0]).toBe('AI Engineer')
    expect(ALL_ROLES.length).toBeGreaterThan(100); expect(ALL_ROLES).toContain('RAG Engineer')
  })
  it('the owner starts with all those roles at 0-1 years; another person starts with no filter', () => {
    expect(defaultControl(OWNER_ID).jobs).toMatchObject({ maxYears: 1, roles: expect.arrayContaining(['AI Engineer']) }); expect(defaultControl('vp-person-x').jobs).toMatchObject({ roles: [], maxYears: 40 })
  })
})

describe('what role a title is', () => {
  it('whole phrase, or every meaningful word', () => {
    expect(roleOf('Senior Generative AI Engineer (Remote)', P.roles)).toBe('Generative AI Engineer')
    expect(roleOf('ML and AI Engineer', P.roles)).toBe('AI/ML Engineer'); expect(roleOf('Full-Stack Developer', P.roles)).toBe('Full Stack Developer')
    expect(roleOf('Sales Manager', P.roles)).toBeNull(); expect(roleOf('Chief Engineer, Ships', P.roles)).toBeNull()
  })
})

describe('years a job asks for', () => {
  it('ranges, plus, minimum, "N years of experience"; nothing usable gives null', () => {
    expect([yearsOf('1-3 Yrs'), yearsOf('3+ years'), yearsOf('Minimum 5 years'), yearsOf('2 years of experience'), yearsOf('Fresh grads welcome'), yearsOf('0 - 1 yrs')]).toEqual([[1, 3], [3, 99], [5, 99], [2, 2], null, [0, 1]])
  })
})

describe('one job against your choices', () => {
  it('keeps a job whose minimum years you have, hides one that asks for more', () => {
    expect(judgeJob(job({ experience: '0-2 Yrs' }), P)).toMatchObject({ keep: true }); expect(judgeJob(job({ experience: '1-3 Yrs' }), P)).toMatchObject({ keep: true })
    expect(judgeJob(job({ experience: '3-5 Yrs' }), P)).toEqual({ keep: false, reason: 'experience' }); expect(judgeJob(job({ snippet: 'We need 5+ years in ML' }), P)).toEqual({ keep: false, reason: 'experience' })
  })
  it('hides Senior/Lead titles when it does not say the years; keeps and marks a job that says nothing', () => {
    expect(judgeJob(job({ title: 'Senior AI Engineer' }), P)).toEqual({ keep: false, reason: 'seniority' })
    expect(judgeJob(job(), P)).toMatchObject({ keep: true, note: 'experience not stated', role: 'Generative AI Engineer' })
    expect(judgeJob(job({ title: 'Senior AI Engineer' }), { ...P, maxYears: 6 })).toMatchObject({ keep: true }) // a senior person sees seniors
  })
  it('hides level II / III / IV titles for a 0-1 year person, but not Intern or Associate', () => {
    expect(judgeJob(job({ title: 'AI Engineer II' }), { ...P, maxYears: 1 })).toEqual({ keep: false, reason: 'seniority' })
    expect(judgeJob(job({ title: 'Python Developer III' }), { ...P, maxYears: 1 })).toEqual({ keep: false, reason: 'seniority' })
    expect(judgeJob(job({ title: 'AI Engineer I' }), { ...P, maxYears: 1 })).toMatchObject({ keep: true })
    expect(judgeJob(job({ title: 'AI Engineer II' }), { ...P, maxYears: 3 })).toMatchObject({ keep: true })
  })
  it('not your role, skip words, remote-only, places', () => {
    expect(judgeJob(job({ title: 'Truck Driver' }), P)).toEqual({ keep: false, reason: 'role' })
    expect(judgeJob(job(), { ...P, skipWords: ['acme'] })).toEqual({ keep: false, reason: 'skip' })
    expect(judgeJob(job(), { ...P, remoteOnly: true })).toEqual({ keep: false, reason: 'remote' })
    expect(judgeJob(job({ location: 'Berlin' }), { ...P, places: ['Pune'] })).toEqual({ keep: false, reason: 'place' }); expect(judgeJob(job({ location: 'Berlin', remote: true }), { ...P, places: ['Pune'] }).keep).toBe(true)
  })
  it('counts what was hidden and why, and marks the kept ones', () => {
    const items = [job({ experience: '0-1 Yrs' }), job({ title: 'Truck Driver' }), job({ experience: '6 Yrs' }), job()].map((j, i) => ({ id: String(i), url: '', source: '', salary: null, postedAt: null, seenAt: 0, score: null, why: [] as string[], applied: false, ...j })) as FeedItem[]
    const r = applyPrefs(items, P)
    expect(r.items).toHaveLength(2); expect(r.hidden).toMatchObject({ role: 1, experience: 1 }); expect(r.items[1]!.note).toBe('experience not stated'); expect(r.items[0]!.why[0]).toBe('Role: Generative AI Engineer')
  })
})

describe('speed (B-15): the roles are prepared once, the result is kept per feed and per choices', () => {
  const titles = ['Generative AI Engineer', 'Senior Backend Developer', 'Truck Driver', 'ML and AI Engineer', 'Python Developer II', 'Marketing Manager']
  const feed = Array.from({ length: 60 }, (_, i) => ({ ...job({ title: `${titles[i % titles.length]}` }), id: String(i), why: [] as string[] })) as unknown as FeedItem[]
  it('gives the same answer for the same title on every call (prepared roles do not change the result)', () => {
    const first = titles.map((t) => roleOf(t, P.roles)); const again = titles.map((t) => roleOf(t, P.roles)); expect(again).toEqual(first)
    expect(roleOf('ML and AI Engineer', P.roles)).toBe('AI/ML Engineer'); expect(roleOf('Truck Driver', P.roles)).toBeNull()
  })
  it('the same feed and the same choices return the very same result object; a changed choice or a new feed does not', () => {
    const a = applyPrefsCached(feed, P); expect(applyPrefsCached(feed, { ...P })).toBe(a)
    expect(applyPrefsCached(feed, { ...P, maxYears: 5 })).not.toBe(a); expect(applyPrefsCached([...feed], P)).not.toBe(a)
    expect(a.items.length).toBe(applyPrefs(feed, P).items.length)
  })
})
