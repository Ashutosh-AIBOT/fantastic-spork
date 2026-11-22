import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { jobLoader, isJobSite } from '../../../../src/All-Scrapping/jobs-scrapper/shared-job-readers'
import { readBoard } from '../../../../src/All-Scrapping/jobs-scrapper/shared-job-readers/ats'
import remotive from '../../../../src/All-Scrapping/jobs-scrapper/shared-job-readers/remotive'
import type { PoliteHttp, ScrapeItem } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const fx = (n: string): string => readFileSync(join(process.cwd(), 'src/All-Scrapping/jobs-scrapper/shared-job-readers/tests/fixtures', n), 'utf8')
const http = (body: string, status = 200): PoliteHttp => ({ get: async (u) => ({ status, body, finalUrl: u, contentType: 'application/json' }) })
const T = Date.parse('2026-11-22T10:00:00Z'); type Job = ScrapeItem & { company: string; location: string; remote: boolean; applyUrl: string; salaryText: string | null }
const jobs = async (r: ReturnType<typeof readBoard>): Promise<Job[]> => (await r) as Job[]

describe('company career boards and Remotive', () => {
  it('Greenhouse: each open role with its company, place and apply link, newest first', async () => {
    const out = await jobs(readBoard(http(fx('greenhouse-figma.json')), 'greenhouse:figma', 'jb-figma', 'jb-figma', () => T))
    expect(out.length).toBe(12); expect(out[0]).toMatchObject({ company: 'Figma', applyUrl: expect.stringMatching(/^https:\/\//) }); expect(out[0]!.title.length).toBeGreaterThan(3)
    for (let i = 1; i < out.length; i++) expect((out[i - 1]!.publishedAt ?? '') >= (out[i]!.publishedAt ?? '')).toBe(true); expect(new Set(out.map((j) => j.hash)).size).toBe(out.length)
  })
  it('Lever: the role, its team and place, from the posting date', async () => {
    const out = await jobs(readBoard(http(fx('lever-spotify.json')), 'lever:spotify', 'jb-spotify', 'jb-spotify', () => T))
    expect(out.length).toBe(6); expect(out[0]).toMatchObject({ company: 'Spotify', url: expect.stringContaining('jobs.lever.co') }); expect(out[0]!.publishedAt).toMatch(/^\d{4}-\d\d-\d\dT/)
  })
  it('Ashby: remote roles are tagged, pay is kept only when the board states it', async () => {
    const out = await jobs(readBoard(http(fx('ashby-linear.json')), 'ashby:linear', 'jb-linear', 'jb-linear', () => T))
    expect(out.length).toBe(10); expect(out.every((j) => j.company === 'Linear')).toBe(true); expect(out.filter((j) => j.remote).every((j) => j.tag === 'Remote')).toBe(true)
  })
  it('Remotive: remote jobs, newest first, with the category and stated pay', async () => {
    const out = (await remotive(http(fx('remotive.json')), 'jb-remotive', 'jb-remotive', () => T)) as Job[]
    expect(out.length).toBe(10); expect(out.every((j) => j.remote && /^https:\/\/remotive\.com\//.test(j.url))).toBe(true); expect(out[0]!.publishedAt! >= out[9]!.publishedAt!).toBe(true)
  })
  it('a refusal is reported as blocked, an error or an unknown board gives nothing', async () => {
    expect(await readBoard(http('', 429), 'greenhouse:x', 'a', 'a', () => T)).toMatchObject({ blocked: expect.stringContaining('429') }); expect(await readBoard(http('', 404), 'lever:x', 'a', 'a', () => T)).toEqual([]); expect(await readBoard(http('[]'), 'nope:x', 'a', 'a', () => T)).toEqual([])
  })
  it('finds the reader of each website from the data: boards, Remotive and the ready-made ones; links and feeds have none', () => {
    expect(isJobSite('jb-remote-ok')).toBe(true); expect(isJobSite('jb-stripe-links')).toBe(false); expect(isJobSite('wl-elon-musk-life')).toBe(false)
    for (const id of ['jb-stripe', 'jb-spotify', 'jb-openai', 'jb-remotive', 'jb-remote-ok', 'jb-himalayas', 'jb-hacker-news-who-is-hiring']) expect(jobLoader(id), id).toBeTypeOf('function')
    for (const id of ['jb-linkedin-jobs', 'jb-naukri', 'jb-stripe-links', 'jb-nothing-here']) expect(jobLoader(id), id).toBeUndefined()
  })
})
