import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import crates from '../../../../src/All-Scrapping/domains-scrapper/sites/crates-io/main/scrape'
import devto from '../../../../src/All-Scrapping/domains-scrapper/sites/dev-to/main/scrape'
import github from '../../../../src/All-Scrapping/domains-scrapper/sites/github-com/main/scrape'
import hf from '../../../../src/All-Scrapping/domains-scrapper/sites/huggingface-co/main/scrape'
import hn from '../../../../src/All-Scrapping/domains-scrapper/sites/news-ycombinator-com/main/scrape'
import lobsters from '../../../../src/All-Scrapping/domains-scrapper/sites/lobste-rs/main/scrape'
import type { PoliteHttp, ScrapeItem } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const fx = (site: string, file: string): string => readFileSync(join(process.cwd(), `src/All-Scrapping/domains-scrapper/sites/${site}/tests/fixtures/${file}`), 'utf8')
const T = Date.parse('2026-11-21T10:00:00Z')
/** An http that answers by a part of the address with a saved real answer. */
const answer = (map: Record<string, string>, status = 200): PoliteHttp => ({ get: async (url) => { const hit = Object.entries(map).find(([k]) => url.includes(k)); return { status: hit ? status : 404, body: hit && status === 200 ? hit[1] : '', finalUrl: url, contentType: 'application/json' } } })
const run = async (fn: typeof hn, id: string, http: PoliteHttp, now = T): Promise<ScrapeItem[]> => (await fn(http, id, id, () => now)) as ScrapeItem[]
const checks = (items: ScrapeItem[], tags: string[]): void => {
  expect(new Set(items.map((i) => i.hash)).size).toBe(items.length)
  for (const t of tags) { const mine = items.filter((i) => i.tag === t); expect(mine.length, t).toBeGreaterThan(5); expect(mine.map((i) => i.rank)).toEqual(mine.map((_, i) => i + 1)); expect(mine.every((i) => i.title && i.url.startsWith('http') && i.metric?.value), t).toBe(true) }
}

describe('readers of public rankings (real saved answers)', () => {
  it('Hacker News: front page and Show HN with points; the story without an address links to its discussion', async () => {
    const out = await run(hn, 'news-ycombinator-com', answer({ 'tags=front_page': fx('news-ycombinator-com', 'front.json'), 'tags=show_hn': fx('news-ycombinator-com', 'show.json'), 'tags=ask_hn': fx('news-ycombinator-com', 'show.json') }))
    checks(out, ['Front page', 'Show HN', 'Ask HN']); expect(out[0]).toMatchObject({ metric: { label: 'points' }, rank: 1 }); expect(out[0].snippet).toContain('news.ycombinator.com/item?id=')
  })
  it('Hugging Face: trending models, Spaces and daily papers with likes and upvotes', async () => {
    const out = await run(hf, 'huggingface-co', answer({ 'models?': fx('huggingface-co', 'models.json'), 'spaces?': fx('huggingface-co', 'spaces.json'), 'daily_papers': fx('huggingface-co', 'papers.json') }))
    checks(out, ['Models', 'Spaces', 'Papers']); expect(out.find((i) => i.tag === 'Papers')!.url).toMatch(/^https:\/\/huggingface\.co\/papers\//); expect(out.find((i) => i.tag === 'Spaces')!.url).toContain('/spaces/')
  })
  it('GitHub: the repositories rising this week (all, Rust, Python) with stars; asks for the last 7 days', async () => {
    const asked: string[] = []; const all = fx('github-com', 'all.json')
    const out = await run(github, 'github-com', { get: async (url) => { asked.push(decodeURIComponent(url)); return { status: 200, body: all, finalUrl: url, contentType: 'application/json' } } })
    expect(asked[0]).toContain('created:>2026-11-14'); expect(asked[1]).toContain('language:rust'); expect(asked[2]).toContain('language:python'); checks(out, ['New this week', 'Rust', 'Python']); expect(out[0].metric!.label).toBe('stars')
  })
  it('DEV, Lobsters and crates.io: their top lists with reactions, points and downloads', async () => {
    checks(await run(devto, 'dev-to', answer({ 'articles?': fx('dev-to', 'top.json') })), ['Top this week'])
    const l = await run(lobsters, 'lobste-rs', answer({ 'hottest.json': fx('lobste-rs', 'hottest.json') })); checks(l, ['Hottest']); expect(l[0].publishedAt).toMatch(/^2026-11-20T/)
    const c = await run(crates, 'crates-io', answer({ 'crates?': fx('crates-io', 'recent.json') })); checks(c, ['Most downloaded']); expect(c[0].metric!.value).toMatch(/[BM]$/)
  })
  it('the same entry on another day is a new item; a refused answer is blocked, not an empty success; a failing one gives nothing made up', async () => {
    const http = answer({ 'hottest.json': fx('lobste-rs', 'hottest.json') })
    const a = await run(lobsters, 'lobste-rs', http); const next = await run(lobsters, 'lobste-rs', http, T + 86_400_000)
    expect(next[0].hash).not.toBe(a[0].hash); expect((await run(lobsters, 'lobste-rs', http, T + 3_600_000))[0].hash).toBe(a[0].hash)
    expect(await lobsters(answer({ 'hottest.json': '' }, 429), 'lobste-rs', 'lobste-rs', () => T)).toMatchObject({ items: [], blocked: 'Lobsters answered 429.' }); expect(await run(crates, 'crates-io', answer({}))).toEqual([])
  })
})
