import { describe, expect, it, vi } from 'vitest'
import { ask, findDomain, type AskDeps } from '../../../src/shared/scraping'

const domains = [{ n: 3, name: 'Physics' }, { n: 1, name: 'Astronomy and cosmos' }, { n: 31, name: 'Artificial intelligence' }]
const make = (over: Partial<AskDeps> = {}): AskDeps => ({
  domains, sites: [{ id: 'arxiv-org', name: 'arXiv', host: 'arxiv.org' }, { id: 'mit-edu', name: 'MIT News', host: 'news.mit.edu' }],
  overview: () => ({ on: 12, total: 400, domains: 2 }),
  latest: vi.fn(async () => ({ total: 30, newToday: 4, items: [{ title: 'A new result', url: 'https://x.org/a', site: 'arXiv', fetchedAt: '' }] })),
  failing: vi.fn(async () => []), refresh: vi.fn(async () => ({ queued: 5, notOn: false })), unfollow: vi.fn(async () => undefined), ...over
})

describe('card agent for followed websites', () => {
  it('finds the domain a sentence is about', () => {
    expect(findDomain('what is new in physics', domains)?.n).toBe(3)
    expect(findDomain('latest on artificial intelligence', domains)?.n).toBe(31)
    expect(findDomain('hello there', domains)).toBeNull()
  })
  it('answers "what is new in physics" from the stored items of that domain', async () => {
    const d = make(); const a = await ask('What is new in physics?', d)
    expect(d.latest).toHaveBeenCalledWith({ domain: 3, q: undefined, limit: 8 })
    expect(a).toMatch(/4 new today, 30 stored in Physics/); expect(a).toContain('A new result (arXiv) https://x.org/a')
  })
  it('searches by words when no domain fits', async () => {
    const d = make(); await ask('news about quantum', d)
    expect(d.latest).toHaveBeenCalledWith({ domain: undefined, q: 'quantum', limit: 8 })
  })
  it('says what to do when nothing is followed or stored', async () => {
    expect(await ask('what is new', make({ overview: () => ({ on: 0, total: 400, domains: 0 }) }))).toMatch(/follow no websites/)
    expect(await ask('what is new in physics', make({ latest: async () => ({ total: 0, newToday: 0, items: [] }) }))).toMatch(/Nothing stored yet/)
  })
  it('lists failing sites, or says none fails', async () => {
    expect(await ask('which sites are failing', make({ failing: async () => [{ name: 'Beta', why: 'HTTP 429' }] }))).toMatch(/Beta: HTTP 429/)
    expect(await ask('any broken sites?', make())).toMatch(/None of the sites you follow is failing/)
  })
  it('reads a domain now, and explains when nothing is switched on for reading', async () => {
    const d = make(); expect(await ask('read physics now', d)).toMatch(/Reading 5 site\(s\) of Physics/)
    expect(d.refresh).toHaveBeenCalledWith(3)
    expect(await ask('run physics now', make({ refresh: async () => ({ queued: 0, notOn: true }) }))).toMatch(/Domain scrapers/)
  })
  it('stops following a website by name, and counts what is followed', async () => {
    const d = make(); expect(await ask('stop following arxiv', d)).toBe('Stopped following arXiv.'); expect(d.unfollow).toHaveBeenCalledWith('arxiv-org')
    expect(await ask('stop following nothing here', make())).toMatch(/could not find/)
    expect(await ask('how many sites do I follow', make())).toBe('You follow 12 of 400 websites, in 2 domain(s).')
  })
})
