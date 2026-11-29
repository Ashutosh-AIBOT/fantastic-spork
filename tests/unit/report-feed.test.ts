import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildFeed, createFeedCache, itemOf, profileOf } from '../../src/main/report-centre/feeds'
import { dedupeFeed, queryFeed, type FeedItem } from '../../src/shared/report-feed'

const NOW = new Date(2026, 10, 29, 15, 0, 0).getTime()
const H = 3_600_000
const it1 = (o: Partial<FeedItem>): FeedItem => ({ id: String(Math.random()), title: 'Python Developer', org: 'Acme', url: `https://x.com/${Math.random()}`, source: 'remoteok', location: 'Remote', remote: true, salary: null, snippet: '', postedAt: NOW - H, seenAt: NOW - H, score: null, why: [], applied: false, ...o })

describe('feed: de-duplicate, filter, order, page', () => {
  it('merges the same link and the same company+title+place, keeping the better scored one', () => {
    const a = it1({ url: 'https://www.x.com/job/1/', score: 40 }); const b = it1({ url: 'https://x.com/job/1', score: 70, source: 'naukri' })
    const c = it1({ org: 'ACME', title: 'python  developer', location: 'remote', url: 'https://other.com/9', score: 10 })
    const out = dedupeFeed([a, b, c])
    expect(out).toHaveLength(1); expect(out[0]!.score).toBe(70)
  })
  it('today, yesterday and a date are different lists, and the counts say how many each', () => {
    const all = [it1({ postedAt: NOW - H }), it1({ postedAt: NOW - 24 * H }), it1({ postedAt: NOW - 24 * H }), it1({ postedAt: NOW - 72 * H })]
    expect(queryFeed(all, { kind: 'jobs', day: 'today' }, NOW)).toMatchObject({ total: 1, counts: { today: 1, yesterday: 2, all: 4 } })
    expect(queryFeed(all, { kind: 'jobs', day: 'yesterday' }, NOW).total).toBe(2)
    expect(queryFeed(all, { kind: 'jobs', day: 'all' }, NOW).total).toBe(4)
  })
  it('best fit first when anything is scored; newest first otherwise or when asked', () => {
    const all = [it1({ title: 'low', score: 20, postedAt: NOW - H }), it1({ title: 'high', score: 90, postedAt: NOW - 5 * H }), it1({ title: 'mid', score: 50, postedAt: NOW - 2 * H })]
    expect(queryFeed(all, { kind: 'jobs', day: 'all' }, NOW).items.map((i) => i.title)).toEqual(['high', 'mid', 'low'])
    expect(queryFeed(all, { kind: 'jobs', day: 'all', sort: 'new' }, NOW).items.map((i) => i.title)).toEqual(['low', 'mid', 'high'])
    expect(queryFeed(all.map((i) => ({ ...i, score: null })), { kind: 'jobs', day: 'all' }, NOW).scored).toBe(false)
  })
  it('pages 25 at a time, and a page past the end is the last page', () => {
    const all = Array.from({ length: 60 }, (_, i) => it1({ title: `j${i}`, postedAt: NOW - i * 1000 }))
    const p = queryFeed(all, { kind: 'jobs', day: 'all', page: 3 }, NOW)
    expect([p.items.length, p.pages, p.page]).toEqual([10, 3, 3])
    expect(queryFeed(all, { kind: 'jobs', day: 'all', page: 99 }, NOW).page).toBe(3)
  })
  it('filters by text, source, remote and minimum score', () => {
    const all = [it1({ title: 'Go dev', source: 'a', remote: false, score: 10 }), it1({ title: 'Rust dev', source: 'b', remote: true, score: 80 })]
    expect(queryFeed(all, { kind: 'jobs', day: 'all', text: 'rust' }, NOW).total).toBe(1)
    expect(queryFeed(all, { kind: 'jobs', day: 'all', source: 'a' }, NOW).items[0]!.title).toBe('Go dev')
    expect(queryFeed(all, { kind: 'jobs', day: 'all', remote: true }, NOW).total).toBe(1)
    expect(queryFeed(all, { kind: 'jobs', day: 'all', minScore: 50 }, NOW).total).toBe(1)
  })
})

describe('feed: reading the sources', () => {
  const job = { title: 'Python Backend Developer', url: 'https://j.com/1', company: 'Kriv', location: 'Remote', remote: true, skills: ['Python', 'AWS'], fetchedAt: '2026-11-29T10:00:00Z', postedAt: '2026-11-29T09:00:00Z' }
  const profile = { wanted: ['python'], skills: ['python', 'aws'], experienceYears: 2, locations: [], remoteOk: true }
  it('scores a job from the profile and says why; no profile means no score, not a made-up one', () => {
    expect(itemOf(job, 'jb-kriv', profile)).toMatchObject({ org: 'Kriv', source: 'kriv', score: expect.any(Number) })
    expect(itemOf(job, 'jb-kriv', profile)!.score).toBeGreaterThan(50)
    expect(itemOf(job, 'jb-kriv', null)).toMatchObject({ score: null, why: [] })
    expect(itemOf({ title: '', url: 'x' }, 's', null)).toBeNull()
  })
  it('jobs come from job lists only (not news lists), leads only from ld- sites, and both stay apart', () => {
    const src = { items: () => [{ site: 'jb-kriv', json: JSON.stringify([job]) }, { site: 'bbc-news', json: JSON.stringify([{ title: 'News', url: 'https://n.com/1' }]) }, { site: 'ld-upwork', json: JSON.stringify([{ title: 'Need a scraper', url: 'https://l.com/1', snippet: 'budget $500' }]) }, { site: 'broken', json: '{not json' }], naukri: () => [], profile: () => profile }
    expect(buildFeed('jobs', src).map((i) => i.title)).toEqual(['Python Backend Developer'])
    expect(buildFeed('leads', src).map((i) => i.title)).toEqual(['Need a scraper'])
  })
  it('Naukri\'s saved jobs join in, keep the applied mark and merge with the same job from a scraper', () => {
    const nk = [{ ...job, key: 'k1', firstSeen: '2026-11-29T08:00:00Z', appliedAt: '2026-11-29T11:00:00Z', score: 88, reasons: ['Title has python'] }]
    const src = { items: () => [{ site: 'jb-kriv', json: JSON.stringify([job]) }], naukri: () => nk, profile: () => null }
    const out = buildFeed('jobs', src)
    expect(out).toHaveLength(1); expect(out[0]).toMatchObject({ applied: true, score: 88, why: ['Title has python'] })
  })
  it('without a job profile the Naukri search words stand in, and the page is told so', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ud-')); mkdirSync(join(dir, 'naukri'))
    expect(profileOf(dir).match).toBeNull()
    writeFileSync(join(dir, 'naukri', 'state.json'), JSON.stringify({ settings: { searches: ['python-developer', 'data-scientist'] } }))
    const p = profileOf(dir); expect(p.match?.wanted).toEqual(['python developer', 'data scientist']); expect(p.basis).toMatch(/Naukri search words/)
    writeFileSync(join(dir, 'job-profile.json'), JSON.stringify({ match: profile })); expect(profileOf(dir).basis).toBe('your job profile')
  })
})

describe('the feed does not read an unchanged list again (B-15)', () => {
  const j = (t: string) => ({ title: t, url: `https://x.test/${t}`, company: 'Acme', location: 'Remote', description: 'python', fetchedAt: '2026-11-29T08:00:00Z' })
  it('a list whose text did not change is not parsed again; a changed list, a new list and a new profile are', () => {
    const lists: Record<string, string> = { 'jb-a': JSON.stringify([j('One')]), 'jb-b': JSON.stringify([j('Two')]) }
    const src = { items: () => Object.entries(lists).map(([site, json]) => ({ site, json })), naukri: () => [], profile: () => null as never }
    const cache = createFeedCache(); const first = buildFeed('jobs', src, cache); expect(cache.parsed).toBe(2); expect(first).toHaveLength(2)
    expect(buildFeed('jobs', src, cache)).toEqual(first); expect(cache.parsed).toBe(2)
    lists['jb-b'] = JSON.stringify([j('Two'), j('Three')]); expect(buildFeed('jobs', src, cache)).toHaveLength(3); expect(cache.parsed).toBe(3)
    lists['jb-c'] = JSON.stringify([j('Four')]); buildFeed('jobs', src, cache); expect(cache.parsed).toBe(4)
    const withProfile = { ...src, profile: () => ({ wanted: ['python'], skills: ['python'], experienceYears: 1, locations: [], remoteOk: true }) as never }; buildFeed('jobs', withProfile, cache); expect(cache.parsed).toBe(4 + 3)
  })
  it('a list that disappears is forgotten (no growing memory), and the answer equals the uncached one', () => {
    const lists: Record<string, string> = { 'jb-a': JSON.stringify([j('One')]), 'jb-b': JSON.stringify([j('Two')]) }
    const src = { items: () => Object.entries(lists).map(([site, json]) => ({ site, json })), naukri: () => [], profile: () => null as never }
    const cache = createFeedCache(); buildFeed('jobs', src, cache); delete lists['jb-b']; const after = buildFeed('jobs', src, cache)
    expect(after.map((i) => i.title)).toEqual(['One']); expect(cache.size()).toBe(1); expect(after).toEqual(buildFeed('jobs', src))
  })
})
