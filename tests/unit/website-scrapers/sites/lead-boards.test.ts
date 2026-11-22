import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { leadLoader, isLeadSite } from '../../../../src/All-Scrapping/leads-scrapper/shared-lead-readers'
import freelancer from '../../../../src/All-Scrapping/leads-scrapper/shared-lead-readers/freelancer'
import { readIssues } from '../../../../src/All-Scrapping/leads-scrapper/shared-lead-readers/github'
import { readThread } from '../../../../src/All-Scrapping/leads-scrapper/shared-lead-readers/hn-threads'
import { readShow } from '../../../../src/All-Scrapping/leads-scrapper/shared-lead-readers/show-hn'
import { plain } from '../../../../src/All-Scrapping/leads-scrapper/shared-lead-readers/text'
import type { PoliteHttp, ScrapeItem } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const fx = (n: string): string => readFileSync(join(process.cwd(), 'src/All-Scrapping/leads-scrapper/shared-lead-readers/tests/fixtures', n), 'utf8')
const T = Date.parse('2026-11-22T10:00:00Z')
const http = (body: string, status = 200): PoliteHttp => ({ get: async (u) => ({ status, body, finalUrl: u, contentType: 'application/json' }) })
const list = async (r: Promise<ScrapeItem[] | { items: ScrapeItem[]; blocked?: string }>): Promise<ScrapeItem[]> => (await r) as ScrapeItem[]

describe('lead readers', () => {
  it('Freelancer.com: new projects with their link, budget and kind, newest first', async () => {
    const out = await list(freelancer(http(fx('freelancer.json')), 'ld-freelancer-com', 'x', () => T))
    expect(out.length).toBe(10); expect(out[0]!.url).toMatch(/^https:\/\/www\.freelancer\.com\/projects\//); expect(out.every((i) => i.tag === 'Fixed price' || i.tag === 'Hourly')).toBe(true); expect(out.some((i) => i.metric?.label === 'budget')).toBe(true)
    for (let i = 1; i < out.length; i++) expect((out[i - 1]!.publishedAt ?? '') >= (out[i]!.publishedAt ?? '')).toBe(true)
  })
  it('GitHub bounties: the repository and the issue, with its link and comments', async () => {
    const out = await list(readIssues(http(fx('github-bounty.json')), 'bounty', 'ld-github', 'x', () => T))
    expect(out.length).toBe(10); expect(out[0]!.title).toMatch(/^[\w.-]+\/[\w.-]+: /); expect(out[0]!.url).toMatch(/^https:\/\/github\.com\//); expect(out[0]!.metric?.label).toBe('comments')
    expect(await readIssues(http('', 403), 'bounty', 'a', 'a', () => T)).toMatchObject({ blocked: expect.stringContaining('hourly limit') })
  })
  it('the Hacker News monthly thread: finds the newest thread, then its posts; an e-mail address written in a post is never copied', async () => {
    const asked: string[] = []; const h: PoliteHttp = { get: async (u) => { asked.push(u); return { status: 200, body: u.includes('tags=story') ? fx('hn-thread.json') : fx('hn-comments.json'), finalUrl: u, contentType: 'application/json' } } }
    const out = await list(readThread(h, 'hn-seeking-freelancer', 'ld-hn', 'x', () => T))
    expect(asked).toHaveLength(2); expect(asked[1]).toContain('story_50338744'); expect(out.length).toBeGreaterThan(0); expect(out[0]!.url).toMatch(/^https:\/\/news\.ycombinator\.com\/item\?id=\d+$/); expect(out[0]!.tag).toBe('Seeking freelancer')
    for (const i of out) { expect(i.snippet).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/); expect(i.title.length).toBeLessThanOrEqual(110) }
  })
  it('Show HN: new products with their points and a link', async () => {
    const out = await list(readShow(http(fx('hn-show.json')), 'ld-show', 'x', () => T)); expect(out.length).toBe(10); expect(out.every((i) => i.tag === 'Show HN' && /^https?:\/\//.test(i.url))).toBe(true)
  })
  it('plain text drops tags, entities and e-mail addresses', () => { expect(plain('<p>Hi&#x2F;there<p>Mail me: a.b@example.com &amp; call')).toBe('Hi/there · Mail me: [email on the post] & call') })
  it('finds the reader of each leads website; links, feeds and other sites have none', () => {
    expect(isLeadSite('ld-freelancer-com')).toBe(true); expect(isLeadSite('ld-upwork-links')).toBe(false); expect(isLeadSite('jb-remote-ok')).toBe(false)
    for (const id of ['ld-freelancer-com', 'ld-github-issues-labelled-bounty', 'ld-hacker-news-show-hn']) expect(leadLoader(id), id).toBeTypeOf('function')
    for (const id of ['ld-upwork', 'ld-linkedin-posts', 'ld-techcrunch-startups', 'ld-nothing']) expect(leadLoader(id), id).toBeUndefined()
  })
})
