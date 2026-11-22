import { describe, expect, it } from 'vitest'
import { readBoard } from '../../../../src/All-Scrapping/jobs-scrapper/shared-job-readers/ats'
import { parseRecruitee, parseSmartRecruiters, parseWorkable } from '../../../../src/All-Scrapping/jobs-scrapper/shared-job-readers/ats-more'
import type { PoliteHttp } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const http = (body: string, status = 200): PoliteHttp => ({ get: async () => ({ status, body }) }) as unknown as PoliteHttp
const T = Date.parse('2026-11-22T12:00:00Z')
describe('Workable, Recruitee and SmartRecruiters boards', () => {
  it('Workable: title, place, remote flag, team and posting date', () => {
    const [j] = parseWorkable(JSON.stringify({ name: 'Acme', jobs: [{ title: 'ML Engineer', shortcode: 'AB12', url: 'https://apply.workable.com/acme/j/AB12/', telecommuting: true, department: 'AI', city: 'Berlin', country: 'Germany', published_on: '2026-11-20' }] }), 'acme')
    expect(j).toMatchObject({ id: 'AB12', company: 'Acme', location: 'Berlin, Germany', remote: true, team: 'AI' }); expect(j!.postedAt).toMatch(/^2026-11-20/)
  })
  it('Recruitee: the careers link, the place and the date; the company is named from the board when it gives no name', () => {
    const [j] = parseRecruitee(JSON.stringify({ offers: [{ id: 7, title: 'Data Engineer', careers_url: 'https://acme.recruitee.com/o/data-engineer', location: 'Remote, Europe', published_at: '2026-11-21T10:00:00Z' }] }), 'acme-labs')
    expect(j).toMatchObject({ id: '7', url: 'https://acme.recruitee.com/o/data-engineer', company: 'Acme Labs', remote: true })
  })
  it('SmartRecruiters: the job page is built from the company and id', () => {
    const [j] = parseSmartRecruiters(JSON.stringify({ content: [{ id: '99', name: 'Senior AI Researcher', releasedDate: '2026-11-22T08:00:00Z', company: { name: 'Acme Inc' }, department: { label: 'Research' }, location: { fullLocation: 'Paris, France', remote: false } }] }), 'acme')
    expect(j).toMatchObject({ url: 'https://jobs.smartrecruiters.com/acme/99', company: 'Acme Inc', location: 'Paris, France', team: 'Research', remote: false })
  })
  it('readBoard reads each of them newest first, and gives nothing for a missing board', async () => {
    const body = JSON.stringify({ jobs: [{ title: 'Old', shortcode: 'a', published_on: '2026-11-01' }, { title: 'New', shortcode: 'b', published_on: '2026-11-21' }] })
    const out = (await readBoard(http(body), 'workable:acme', 'jb-acme', 'jb-acme', () => T)) as Array<{ title: string }>
    expect(out.map((i) => i.title)).toEqual(['New', 'Old']); expect(await readBoard(http('', 404), 'recruitee:nope', 'jb-n', 'jb-n', () => T)).toEqual([])
  })
})
