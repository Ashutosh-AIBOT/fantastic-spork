import { describe, expect, it } from 'vitest'
import { canApply, classifyAfterClick, classifyJobPage, createNaukriService, type PageSnapshot } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/naukri'
import { parseSearch } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/sites/naukri/main/parse'
import { readFileSync } from 'node:fs'

const snap = (o: Partial<PageSnapshot> = {}): PageSnapshot => ({ url: 'https://www.naukri.com/job-listings-x', title: 'AI Engineer - Naukri.com', text: 'AI Engineer Acme 0-2 years Posted: Just now', buttons: [{ id: 'apply-button', text: 'Apply', disabled: false }, { id: '', text: 'Save', disabled: false }], overlays: [], ...o })

describe('job page before pressing', () => {
  it('ready when signed in and the Apply button is there', () => { expect(classifyJobPage(snap(), true).state).toBe('ready') })
  it('needs sign-in when not signed in', () => { expect(classifyJobPage(snap(), false).state).toBe('login-needed') })
  it('already applied, closed, company site, check, no button', () => {
    expect(classifyJobPage(snap({ buttons: [{ id: '', text: 'Applied', disabled: true }] }), true).state).toBe('already-applied')
    expect(classifyJobPage(snap({ text: 'This job is no longer accepting applications' }), true).state).toBe('closed')
    expect(classifyJobPage(snap({ buttons: [{ id: 'company-site-button', text: 'Apply on company site', disabled: false }] }), true).state).toBe('company-site')
    expect(classifyJobPage(snap({ title: 'Access Denied', text: 'Access Denied' }), true).state).toBe('check')
    expect(classifyJobPage(snap({ buttons: [] }), true).state).toBe('unknown')
  })
})

describe('what Naukri shows after Apply', () => {
  it('applied', () => { expect(classifyAfterClick(snap({ text: 'You have successfully applied to AI Engineer' }), null).state).toBe('applied') })
  it('questions, read but not answered', () => {
    const r = classifyAfterClick(snap({ overlays: [{ cls: 'chatbot_Drawer', text: 'What is your notice period?', inputs: [{ type: 'text', name: 'q1', placeholder: '', label: 'Notice period', options: [] }, { type: 'select', name: 'q2', placeholder: '', label: '', options: ['Yes', 'No'] }], buttons: ['Save'] }] }), null)
    expect(r.state).toBe('questions'); expect(r.questions).toEqual([{ label: 'Notice period', type: 'text', options: [] }, { label: 'q2', type: 'select', options: ['Yes', 'No'] }])
  })
  it('company site, check, and something new (kept in the log)', () => {
    expect(classifyAfterClick(snap(), 'https://jobs.acme.com/apply').state).toBe('company-site')
    expect(classifyAfterClick(snap({ text: 'verify you are human' }), null).state).toBe('check')
    const u = classifyAfterClick(snap({ overlays: [{ cls: 'weird', text: 'Pick a slot', inputs: [], buttons: [] }] }), null); expect(u.state).toBe('unknown'); expect(u.detail).toMatch(/Pick a slot/)
  })
})

describe('the guard says no in plain words', () => {
  const base = { settings: { applyEnabled: true, dailyApplyCap: 15, maxPerHour: 5 }, today: 0, lastHour: 0, alreadyApplied: false, page: { state: 'ready' as const, detail: 'ok' } }
  it('allows when everything is fine', () => { expect(canApply(base)).toEqual({ ok: true }) })
  it('refuses: applying off, already applied, page not ready, daily and hourly limits', () => {
    expect(canApply({ ...base, settings: { ...base.settings, applyEnabled: false } })).toMatchObject({ ok: false, reason: expect.stringMatching(/Applying is off/) })
    expect(canApply({ ...base, alreadyApplied: true })).toMatchObject({ ok: false, reason: expect.stringMatching(/already applied/) })
    expect(canApply({ ...base, page: { state: 'closed', detail: 'This job is closed.' } })).toMatchObject({ ok: false, reason: 'This job is closed.' })
    expect(canApply({ ...base, today: 15 })).toMatchObject({ ok: false, reason: expect.stringMatching(/daily limit of 15/) })
    expect(canApply({ ...base, lastHour: 5 })).toMatchObject({ ok: false, reason: expect.stringMatching(/hourly limit of 5/) })
  })
})

describe('apply log in the service', () => {
  const html = readFileSync('src/All-Scrapping/suites-collection/jobportals-scrapper/sites/naukri/tests/fixtures/search.html', 'utf8')
  it('counts only real sends, per day and per hour, and a sent one counts as applied', async () => {
    const m: Record<string, string> = {}; let t = Date.parse('2026-11-18T10:00:00Z')
    const svc = createNaukriService({ http: { get: async (u) => ({ status: 200, body: html, finalUrl: u, contentType: '' }) }, io: { read: async (k) => m[k] ?? null, write: async (k, x) => { m[k] = x } }, parse: parseSearch, now: () => t })
    await svc.saveSettings({ searches: ['python'], pagesPerSearch: 1, minFit: 0 }); await svc.run('manual')
    const key = (await svc.state()).jobs[0].key
    await svc.recordApply({ key, title: 'x', company: 'y', state: 'questions', detail: 'asked' })
    expect(await svc.applyRoom(key)).toMatchObject({ today: 0, lastHour: 0, alreadyApplied: false })
    t += 1000; await svc.recordApply({ key, title: 'x', company: 'y', state: 'applied', detail: 'sent' })
    expect(await svc.applyRoom(key)).toMatchObject({ today: 1, lastHour: 1, alreadyApplied: true })
    t += 2 * 3600_000; expect(await svc.applyRoom(key)).toMatchObject({ today: 1, lastHour: 0 })
    const s = await svc.state(); expect(s.applyLog.map((e) => e.state)).toEqual(['applied', 'questions']); expect(s.stats.appliedTotal).toBe(1)
  })
})
