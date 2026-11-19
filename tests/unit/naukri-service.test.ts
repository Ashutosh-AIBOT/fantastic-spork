import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createNaukriService, cleanSettings, DEFAULT_SETTINGS } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/naukri'
import { parseSearch } from '../../src/All-Scrapping/suites-collection/jobportals-scrapper/sites/naukri/main/parse'

const html = readFileSync('src/All-Scrapping/suites-collection/jobportals-scrapper/sites/naukri/tests/fixtures/search.html', 'utf8')
const mem = (seed: Record<string, string> = {}) => { const m = { ...seed }; return { m, io: { read: async (k: string) => m[k] ?? null, write: async (k: string, t: string) => { m[k] = t } } } }
const profile = JSON.stringify({ match: { wanted: ['python', 'ai'], skills: ['Python', 'SQL'], experienceYears: 2, locations: [], remoteOk: true } })
const okHttp = (calls: string[]) => ({ get: async (u: string) => { calls.push(u); return { status: 200, body: html, finalUrl: u, contentType: 'text/html' } } })

describe('naukri service', () => {
  it('runs every search page, saves the jobs, scores them, logs the run', async () => {
    const { io, m } = mem({ 'job-profile.json': profile }); const calls: string[] = []; let t = Date.parse('2026-11-18T10:00:00Z')
    const svc = createNaukriService({ http: okHttp(calls), io, parse: parseSearch, now: () => (t += 1000) })
    await svc.saveSettings({ searches: ['python-developer', 'data-scientist'], pagesPerSearch: 2, minFit: 0 })
    const log = await svc.run('manual')
    expect(calls).toHaveLength(4)
    expect(calls[0]).toContain('python-developer-jobs?jobAge=1&sort=f')
    expect(calls[1]).toContain('python-developer-jobs-2?')
    expect(log).toMatchObject({ trigger: 'manual', scanned: 6, fresh: 6, blocked: null })
    const s = await svc.state()
    expect(s.jobs).toHaveLength(6)
    expect(s.profileReady).toBe(true)
    expect(s.runs).toHaveLength(1)
    expect(JSON.parse(m['naukri/state.json']).jobs).toHaveLength(6)
    const again = await svc.run('manual')
    expect(again?.fresh).toBe(0)
  })
  it('stops at a check, says so, and does not wipe saved jobs', async () => {
    const { io } = mem(); let n = 0
    const http = { get: async (u: string) => (++n === 1 ? { status: 200, body: html, finalUrl: u, contentType: '' } : { status: 403, body: '', finalUrl: u, contentType: '' }) }
    const svc = createNaukriService({ http, io, parse: parseSearch })
    const log = await svc.run('manual')
    expect(log?.blocked).toMatch(/check/)
    expect((await svc.state()).jobs.length).toBe(6)
  })
  it('refuses a second run at the same time', async () => {
    const { io } = mem(); let release = () => {}
    const http = { get: () => new Promise<never>(() => {}) }
    const svc = createNaukriService({ http: http as never, io, parse: parseSearch })
    void svc.run('manual'); await new Promise((r) => setTimeout(r, 5)); release()
    expect(await svc.run('manual')).toBeNull()
  })
  it('scheduler runs only when on and due', async () => {
    const { io } = mem(); let t = Date.parse('2026-11-18T10:00:00Z'); const calls: string[] = []
    const svc = createNaukriService({ http: okHttp(calls), io, parse: parseSearch, now: () => t })
    await svc.saveSettings({ enabled: false, searches: ['python'], pagesPerSearch: 1 })
    expect(await svc.tick()).toBe(false)
    await svc.saveSettings({ enabled: true, everyMinutes: 60 })
    expect(await svc.tick()).toBe(true)
    await new Promise((r) => setTimeout(r, 10))
    t += 30 * 60_000; expect(await svc.tick()).toBe(false)
    t += 31 * 60_000; expect(await svc.tick()).toBe(true)
  })
  it('cleans settings: ranges, safe search words, schedule on and apply off by default', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ enabled: true, applyEnabled: false })
    const c = cleanSettings({ everyMinutes: 5, pagesPerSearch: 99, searches: ['Python Dev!', '../x', ''], dailyApplyCap: 500 }, DEFAULT_SETTINGS)
    expect(c).toMatchObject({ everyMinutes: 30, pagesPerSearch: 4, searches: ['python-dev', 'x'], dailyApplyCap: 50 })
  })
  it('tells the screens on every step and shows progress while running', async () => {
    const { io } = mem(); let changes = 0; const seen: Array<string | undefined> = []
    let svc: ReturnType<typeof createNaukriService>
    const http = { get: async (u: string) => { seen.push((await svc.state()).progress?.label); return { status: 200, body: html, finalUrl: u, contentType: '' } } }
    svc = createNaukriService({ http, io, parse: parseSearch, onChange: () => { changes += 1 } })
    await svc.saveSettings({ searches: ['python', 'data-analyst'], pagesPerSearch: 1 })
    const before = changes
    await svc.run('manual')
    expect(seen).toEqual(['Reading "python" page 1', 'Reading "data-analyst" page 1'])
    expect(changes - before).toBeGreaterThanOrEqual(4)
    expect((await svc.state()).progress).toBeNull()
  })
  it('saves only jobs that fit the profile, and drops the rest', async () => {
    const none = JSON.stringify({ match: { wanted: ['zzzz-no-such-role'], skills: ['zzzz'], experienceYears: 1, locations: [], remoteOk: false } })
    const { io } = mem({ 'job-profile.json': none }); const svc = createNaukriService({ http: okHttp([]), io, parse: parseSearch })
    await svc.saveSettings({ searches: ['python'], pagesPerSearch: 1 })
    const log = await svc.run('manual')
    expect(log).toMatchObject({ scanned: 0, fresh: 0 })
    expect((await svc.state()).jobs).toEqual([])
    await svc.saveSettings({ minFit: 0 }); await svc.run('manual')
    expect((await svc.state()).jobs.length).toBe(6)
  })
  it('turns the schedule on for state saved before schedules were on by default', async () => {
    const old = JSON.stringify({ settings: { ...DEFAULT_SETTINGS, enabled: false }, jobs: [], runs: [] })
    const svc = createNaukriService({ http: okHttp([]), io: mem({ 'naukri/state.json': old }).io, parse: parseSearch })
    expect((await svc.state()).settings.enabled).toBe(true)
  })
  it('counts what was found today and what the person applied to', async () => {
    const { io } = mem({ 'job-profile.json': profile }); let t = Date.parse('2026-11-18T10:00:00Z')
    const svc = createNaukriService({ http: okHttp([]), io, parse: parseSearch, now: () => (t += 1000) })
    await svc.saveSettings({ searches: ['python'], pagesPerSearch: 1, minFit: 0 }); await svc.run('manual')
    let s = await svc.state(); expect(s.stats).toMatchObject({ scrapedToday: 6, scrapedTotal: 6, appliedToday: 0, appliedTotal: 0 })
    await svc.markApplied(s.jobs[0].key, true); s = await svc.state()
    expect(s.stats).toMatchObject({ appliedToday: 1, appliedTotal: 1 }); expect(s.jobs.find((j) => j.appliedAt)?.key).toBe(s.jobs[0].key)
    await svc.markApplied(s.jobs[0].key, false); expect((await svc.state()).stats.appliedTotal).toBe(0)
  })
  it('cleans the auto-apply settings: the gap never inverts, lists are lowercase and unique, auto and AI answers start off', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ autoApply: false, aiAnswers: false, picksPerRound: 5, maxPerHour: 5, gapMinMinutes: 6, gapMaxMinutes: 9, quietEnabled: false })
    const c = cleanSettings({ gapMinMinutes: 12, gapMaxMinutes: 5, picksPerRound: 99, maxPerHour: 99, skipCompanies: ['Bad Corp', 'bad corp', ' '], minApplyFit: 500, quietFrom: 30 }, DEFAULT_SETTINGS)
    expect(c).toMatchObject({ gapMinMinutes: 12, gapMaxMinutes: 12, picksPerRound: 10, maxPerHour: 10, skipCompanies: ['bad corp'], minApplyFit: 100, quietFrom: 23 })
  })
})
