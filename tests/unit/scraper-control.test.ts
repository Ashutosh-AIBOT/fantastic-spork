import { mkdtempSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ControlStore } from '../../src/main/scraper-control/store'
import { readSites } from '../../src/main/scraper-control/sites'
import { OWNER_ID, allowedSites, applyPatch, defaultControl, familyOf, personOfCardId } from '../../src/shared/scraper-control'

describe('families and who owns a card', () => {
  it('tells the family of a site from its id (or its registry kind)', () => {
    expect([familyOf('jb-acme'), familyOf('arbeitnow', 'job'), familyOf('ld-upwork'), familyOf('wc-crunch'), familyOf('es-devpost'), familyOf('bbc-news'), familyOf('tr-hot'), familyOf('cn-india')]).toEqual(['jobs', 'jobs', 'leads', 'companies', 'events', 'news', 'news', 'news'])
    expect([personOfCardId('vp-thiago-card-profilehome'), personOfCardId('L5:sol'), personOfCardId('vp-person-x-1')]).toEqual(['vp-person-thiago', OWNER_ID, OWNER_ID])
  })
  it('the owner starts with Jobs and News on, everyone else with nothing', () => {
    expect(defaultControl(OWNER_ID).families).toMatchObject({ jobs: true, news: true, leads: false })
    expect(Object.values(defaultControl('vp-person-thiago').families).some(Boolean)).toBe(false)
  })
})

describe('patches are clamped and checked', () => {
  it('ignores unknown fields, bad times and wild numbers; max years never below min years', () => {
    const b = defaultControl('p')
    const n = applyPatch(b, { families: { jobs: true, nope: true }, learning: { times: ['9:00', '25:99', '08:15', '08:15'], tokenBudget: 9e9 }, jobs: { minYears: 2, maxYears: 1, roles: ['AI Engineer', 5], remoteOnly: true }, evil: 1 })
    expect(n.families.jobs).toBe(true); expect(Object.keys(n.families)).toHaveLength(5)
    expect(n.learning).toEqual({ times: ['08:15'], tokenBudget: 1_000_000, agent: false })
    expect(applyPatch(b, { learning: { agent: true } }).learning.agent).toBe(true); expect(applyPatch(b, { learning: { agent: 'yes' } }).learning.agent).toBe(false)
    expect(n.jobs).toMatchObject({ minYears: 2, maxYears: 2, roles: ['AI Engineer'], remoteOnly: true })
    expect(applyPatch(b, { learning: { times: ['nope'] } }).learning.times).toEqual(b.learning.times)
  })
})

describe('what a profile may read', () => {
  const ids = ['jb-a', 'ld-b', 'news-c', 'wc-d']
  const controls = { [OWNER_ID]: defaultControl(OWNER_ID), 'vp-person-thiago': defaultControl('vp-person-thiago'), 'vp-world-e': { ...defaultControl('vp-world-e'), families: { ...defaultControl('x').families, leads: true, companies: true } } }
  it('only the switched-on families', () => {
    expect(allowedSites(OWNER_ID, controls, ids)).toEqual(['jb-a', 'news-c']); expect(allowedSites('vp-person-thiago', controls, ids)).toEqual([])
  })
  it('a grant adds what the granting profile has on, and removing the grant removes it', () => {
    const g = { ...controls, 'vp-person-thiago': { ...controls['vp-person-thiago']!, grants: ['vp-world-e'] } }
    expect(allowedSites('vp-person-thiago', g, ids)).toEqual(['ld-b', 'wc-d'])
    expect(allowedSites('vp-person-thiago', controls, ids)).toEqual([])
  })
  it('a profile granted nothing never sees another\'s switches', () => { expect(allowedSites(OWNER_ID, controls, ids)).not.toContain('ld-b') })
})

describe('the store', () => {
  it('saves per person, fills defaults, survives a broken file', () => {
    const f = join(mkdtempSync(join(tmpdir(), 'sc-')), 's', 'settings.json'); const s = new ControlStore(f)
    expect(s.get('p').families.jobs).toBe(false)
    s.set('p', { families: { jobs: true }, jobs: { roles: ['Prompt Engineer'] } }); s.set('q', { families: { leads: true } })
    expect(new ControlStore(f).get('p')).toMatchObject({ families: { jobs: true, leads: false }, jobs: { roles: ['Prompt Engineer'], maxYears: 40 } })
    expect(Object.keys(s.everyone()).sort()).toEqual(['p', 'q'])
    require('node:fs').writeFileSync(f, '{broken'); expect(new ControlStore(f).get('p').families.jobs).toBe(false)
  })
})

describe('reading the scrapers database', () => {
  it('counts sites per family and today\'s items from the run records', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ud-')); const db = new DatabaseSync(join(dir, 'website-scrapers.db'))
    db.exec('CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID')
    const now = new Date(2026, 10, 29, 12).getTime(); const put = db.prepare('INSERT INTO kv VALUES (?, ?)')
    for (const id of ['jb-a', 'jb-b', 'bbc']) put.run(`state/${id}.json`, '{}')
    put.run('runs/jb-a.json', JSON.stringify([{ at: now - 1000, items: 10, newItems: 4, outcome: 'ok' }, { at: now - 3 * 86_400_000, items: 99, newItems: 99, outcome: 'ok' }]))
    put.run('runs/jb-b.json', JSON.stringify([{ at: now - 2000, items: 0, newItems: 0, outcome: 'error' }]))
    db.close()
    const r = readSites(dir, () => undefined, now); const jobs = r.stats.find((s) => s.id === 'jobs')!
    expect(r.ids.sort()).toEqual(['bbc', 'jb-a', 'jb-b'])
    expect(jobs).toMatchObject({ sites: 2, ran: 2, itemsToday: 10, newToday: 4, failedToday: 1 })
    expect(readSites(join(dir, 'none'), () => undefined).ids).toEqual([])
  })
})

import { jobsReport } from '../../src/main/scraper-control/report'
import { DEFAULT_JOBS } from '../../src/shared/scraper-control'
import type { FeedItem } from '../../src/shared/report-feed'
describe('the jobs report (task 2: measure first)', () => {
  it('per day: runs, sites, jobs read, new, failed, seconds per site, and how many new jobs match the choices; plus sites that never ran', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ud-')); const db = new DatabaseSync(join(dir, 'website-scrapers.db'))
    db.exec('CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID')
    const t = new Date(2026, 10, 29, 12).getTime(); const put = db.prepare('INSERT INTO kv VALUES (?, ?)')
    for (const id of ['jb-a', 'jb-b', 'bbc']) put.run(`state/${id}.json`, '{}')
    put.run('runs/jb-a.json', JSON.stringify([{ at: t, items: 10, newItems: 4, durationMs: 2000, outcome: 'ok' }, { at: t + 3_600_000, items: 6, newItems: 0, durationMs: 4000, outcome: 'error' }, { at: t - 86_400_000, items: 50, newItems: 50, durationMs: 1000, outcome: 'ok' }]))
    put.run('runs/jb-b.json', JSON.stringify([{ at: t, items: 1, newItems: 1, durationMs: 3000, outcome: 'ok' }])); put.run('runs/bbc.json', JSON.stringify([{ at: t, items: 999, newItems: 999 }]))
    db.close()
    const job = (title: string, seenAt: number): FeedItem => ({ id: title, title, org: 'o', url: '', source: '', location: '', remote: false, salary: null, snippet: '', postedAt: null, seenAt, score: null, why: [], applied: false })
    const r = jobsReport(dir, (id) => id.startsWith('jb-'), ['jb-a', 'jb-b', 'jb-c', 'jb-d'], [job('AI Engineer', t), job('Truck Driver', t), job('AI Engineer', t - 86_400_000)], { ...DEFAULT_JOBS, roles: ['AI Engineer'], maxYears: 1 })
    expect(r).toMatchObject({ sitesRan: 2, registrySites: 4, neverRun: 2, distinctJobs: 3, longestPassMin: 60 })
    expect(r.days[0]).toEqual({ day: '2026-11-29', runs: 3, sites: 2, read: 17, fresh: 5, failed: 1, avgSec: 3, matching: 1 })
    expect(r.days[1]).toMatchObject({ day: '2026-11-28', read: 50, matching: 1 })
  })
})
