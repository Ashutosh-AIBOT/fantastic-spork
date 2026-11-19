import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { freshnessOf, newestMatching, parseSearch } from '../../../../src/All-Scrapping/suites-collection/jobportals-scrapper/sites/naukri/main/parse'

const html = readFileSync('src/All-Scrapping/suites-collection/jobportals-scrapper/sites/naukri/tests/fixtures/search.html', 'utf8')
const now = () => Date.parse('2026-11-18T12:00:00Z')

describe('naukri parser', () => {
  const jobs = parseSearch(html, 'naukri', 'naukri', now)
  it('reads every saved card with the fields', () => {
    expect(jobs.length).toBe(6)
    for (const j of jobs) {
      expect(j.title.length).toBeGreaterThan(3)
      expect(j.url).toMatch(/^https:\/\/www\.naukri\.com\/job-listings-/)
      expect(j.portalJobId).toMatch(/^\d+$/)
      expect(j.company.length).toBeGreaterThan(0)
      expect(j.experience).toMatch(/Yrs/)
    }
  })
  it('marks "Just now" as newest and gives it a posted time', () => {
    expect(jobs[0].postedText).toBe('Just now')
    expect(jobs[0].postedAt).toBe('2026-11-18T12:00:00.000Z')
  })
  it('classifies freshness words', () => {
    expect(['Just now', 'Few hours ago', 'Today', '1 day ago', '2 weeks ago', ''].map(freshnessOf)).toEqual(['now', 'hours', 'today', 'days', 'days', 'unknown'])
  })
  it('keeps only the newest jobs that match the words', () => {
    expect(newestMatching(jobs, []).length).toBe(6)
    expect(newestMatching(jobs, ['zzz-no-match'])).toEqual([])
  })
})
