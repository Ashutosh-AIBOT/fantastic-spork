import { describe, expect, it } from 'vitest'
import { cleanQuery, guarded, pickProvider } from '../../../src/main/research/search'
import type { Fetch } from '../../../src/main/research/search/provider'

const ok = (body: unknown): Fetch => async () => ({ ok: true, status: 200, json: async () => body })
describe('privacy cleaner', () => {
  it('removes the owner name and keeps the rest', () => {
    const c = cleanQuery("Is Ashutosh's loan from HDFC overdue? latest RBI repo rate", ['Ashutosh']); expect(c).toContain('RBI repo rate'); expect(c).not.toContain('Ashutosh')
  })
  it('cuts a 2,000 character question to 300 at a word boundary', () => {
    const c = cleanQuery('word '.repeat(400), []); expect(c.length).toBeLessThanOrEqual(300); expect(c.endsWith('word')).toBe(true)
  })
})
describe('providers', () => {
  it('no key means no provider', () => { expect(pickProvider(() => null)).toBeNull() })
  it('brave and tavily results become tidy data; only http(s) links with a title survive', async () => {
    const b = pickProvider((n) => (n === 'brave-search' ? 'k' : null), ok({ web: { results: [{ title: 'A', url: 'https://a.com', description: 'd', page_age: '2026-11-20' }, { title: 'bad', url: 'javascript:x' }, { title: '', url: 'https://b.com' }] } }))!
    const r = await b.search('q', 5, new AbortController().signal); expect(r).toEqual([{ title: 'A', url: 'https://a.com/', snippet: 'd', date: Date.parse('2026-11-20') }])
    const t = pickProvider((n) => (n === 'tavily' ? 'k' : null), ok({ results: [{ title: 'T', url: 'https://t.com', content: 'c' }] }))!; expect((await t.search('q', 5, new AbortController().signal))[0]!.url).toBe('https://t.com/')
  })
  it('the key travels in a header, never the url; a provider error is thrown; the audit line has no query text', async () => {
    let seen = ''; const f: Fetch = async (u, init) => { seen = u + JSON.stringify(init.headers); return { ok: false, status: 429, json: async () => ({}) } }
    const lines: unknown[] = []; const p = guarded(pickProvider((n) => (n === 'brave-search' ? 'SECRETKEY' : null), f)!, () => ['Ashutosh'], (l) => lines.push(l), () => 7)
    await expect(p.search('Ashutosh loan rate', 3, new AbortController().signal)).rejects.toThrow(/429/)
    expect(seen).not.toContain('Ashutosh'); expect(seen.split('?')[0]).not.toContain('SECRETKEY'); expect(lines).toEqual([{ at: 7, provider: 'brave', queryChars: 9 }])
  })
})
