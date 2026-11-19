import { describe, expect, it } from 'vitest'
import { DEFAULT_GRANTS, applyGuard, detectChallenge, jobKey, mergeJobs, planFill, refusalFor, type ApplicantProfile, type FillRule, type FormField, type IndexedJob, type JobItem } from '../../../src/All-Scrapping/suites-collection/jobportals-scrapper/shared-jobportal'

const job = (title: string, company: string, location: string, site = 'a'): JobItem => ({ title, url: `https://${site}.com/${title}`, publishedAt: null, snippet: '', sourceId: site, siteId: site, hash: `${site}-${title}`, fetchedAt: '', company, location, remote: false, salaryText: null, postedAt: null, applyUrl: '' })

describe('permissions and the apply guard', () => {
  it('searching and reading are on by default, applying is off', () => {
    expect(DEFAULT_GRANTS).toEqual({ 'search-jobs': true, 'read-jobs': true, 'apply-jobs': false })
    expect(refusalFor(DEFAULT_GRANTS, 'search_jobs', 'Internshala')).toBeNull()
    expect(refusalFor(DEFAULT_GRANTS, 'apply_job', 'Internshala')).toMatch(/apply jobs is off/)
  })
  it('apply needs the permission, a cap above zero and room left today', () => {
    const on = { ...DEFAULT_GRANTS, 'apply-jobs': true }
    expect(applyGuard({ grants: DEFAULT_GRANTS, cap: 5, appliedToday: 0, portalName: 'P' })).toMatchObject({ ok: false })
    expect(applyGuard({ grants: on, cap: 0, appliedToday: 0, portalName: 'P' })).toMatchObject({ ok: false, reason: expect.stringMatching(/limit is 0/) })
    expect(applyGuard({ grants: on, cap: 5, appliedToday: 5, portalName: 'P' })).toMatchObject({ ok: false, reason: expect.stringMatching(/limit of 5/) })
    expect(applyGuard({ grants: on, cap: 5, appliedToday: 4, portalName: 'P' })).toEqual({ ok: true })
  })
})

describe('challenge detector', () => {
  const page = (text: string, title = 'Jobs'): { url: string; title: string; text: string } => ({ url: 'https://x.com/jobs', title, text })
  it('stops on captchas, bot checks and blocks, never on a normal page', () => {
    expect(detectChallenge(page('Please complete the captcha to continue'))).toBe('captcha')
    expect(detectChallenge(page('', 'Just a moment...'))).toBe('bot-check')
    expect(detectChallenge(page('Python developer jobs in Pune. 120 results'))).toBeNull()
  })
  it('knows a portal\'s own hints and a short login wall', () => {
    expect(detectChallenge(page('Security verification'), [/security verification/i])).toBe('bot-check')
    expect(detectChallenge(page('Login to continue'), [], /login to continue/i)).toBe('login-wall')
    expect(detectChallenge(page('Login to continue '.repeat(400)), [], /login to continue/i)).toBeNull()
  })
})

describe('fill planner', () => {
  const profile: ApplicantProfile = { fullName: 'Asha Rao', email: 'asha@example.com', phone: '', headline: 'Python developer', location: 'Pune', links: { github: 'https://github.com/asha' }, answers: { 'notice period': '30 days' } }
  const rules: FillRule[] = [{ match: /full name|^name$/i, from: 'fullName' }, { match: /e-?mail/i, from: 'email' }, { match: /phone|mobile/i, from: 'phone' }, { match: /github/i, from: 'github' }, { match: /notice/i, from: { answer: 'notice period' } }, { match: /cover|why/i, from: 'coverNote' }]
  const f = (id: string, label: string, type: FormField['type'], required = true, options?: string[]): FormField => ({ id, label, name: id, type, required, options })
  it('fills what the profile knows, with where each value came from', () => {
    const plan = planFill([f('n', 'Full name', 'text'), f('e', 'Email', 'email'), f('g', 'GitHub', 'text', false), f('np', 'Notice period', 'text')], profile, rules)
    expect(plan.fills.map((x) => [x.label, x.value, x.source])).toEqual([['Full name', 'Asha Rao', 'fullName'], ['Email', 'asha@example.com', 'email'], ['GitHub', 'https://github.com/asha', 'github'], ['Notice period', '30 days', 'answer: notice period']])
    expect(plan.blockers).toEqual([])
  })
  it('blocks a required field it cannot fill and says why; optional unknown fields stay empty', () => {
    const plan = planFill([f('p', 'Mobile number', 'tel'), f('x', 'Expected CTC', 'text'), f('o', 'Anything else', 'text', false)], profile, rules)
    expect(plan.blockers).toEqual([{ fieldId: 'p', label: 'Mobile number', reason: 'Your profile has no value for this yet.' }, { fieldId: 'x', label: 'Expected CTC', reason: 'The app does not know this question; answer it yourself.' }])
    expect(plan.fills).toEqual([])
  })
  it('never fills files, and checks a choice against the options', () => {
    const plan = planFill([f('r', 'Resume', 'file'), f('s', 'Notice period', 'select', true, ['Immediate', '15 days', '60 days'])], profile, rules)
    expect(plan.blockers.map((b) => b.reason)).toEqual(['Attach your resume yourself; the app never uploads files for you.', '"30 days" is not one of the choices.'])
  })
  it('uses the cover note when a field asks for one', () => {
    expect(planFill([f('c', 'Why do you want this job?', 'textarea')], profile, rules, 'I build Python services.').fills[0]).toMatchObject({ value: 'I build Python services.', source: 'coverNote' })
  })
})

describe('merged job index', () => {
  const now = (n: number): string => `2026-11-1${n}T00:00:00Z`
  it('gives the same job from two portals one key and remembers both', () => {
    expect(jobKey(job('Python Developer', 'Acme Pvt. Ltd.', 'Pune, India'))).toBe(jobKey(job('python developer', 'ACME PVT LTD', 'pune')))
    let idx: IndexedJob[] = mergeJobs([], [job('Python Developer', 'Acme', 'Pune', 'a')], 'a', now(1))
    idx = mergeJobs(idx, [job('Python Developer', 'Acme', 'Pune', 'b')], 'b', now(2))
    expect(idx).toHaveLength(1)
    expect(idx[0]).toMatchObject({ seenOn: ['a', 'b'], firstSeen: now(1), lastSeen: now(2), closed: false })
  })
  it('closes a job only this portal listed after three runs without it, and reopens it if it returns', () => {
    let idx = mergeJobs([], [job('QA Engineer', 'Zed', 'Delhi', 'a')], 'a', now(1))
    for (let i = 2; i <= 3; i++) idx = mergeJobs(idx, [], 'a', now(i))
    expect(idx[0]).toMatchObject({ missedRuns: 2, closed: false })
    idx = mergeJobs(idx, [], 'a', now(4))
    expect(idx[0]).toMatchObject({ missedRuns: 3, closed: true })
    idx = mergeJobs(idx, [job('QA Engineer', 'Zed', 'Delhi', 'a')], 'a', now(5))
    expect(idx[0]).toMatchObject({ missedRuns: 0, closed: false })
  })
  it('a job another portal still lists is not closed by one portal missing it', () => {
    let idx = mergeJobs([], [job('SRE', 'Q', 'Pune', 'a')], 'a', now(1))
    idx = mergeJobs(idx, [job('SRE', 'Q', 'Pune', 'b')], 'b', now(2))
    for (let i = 3; i <= 6; i++) idx = mergeJobs(idx, [], 'a', now(i))
    expect(idx[0]!.closed).toBe(false)
  })
})
