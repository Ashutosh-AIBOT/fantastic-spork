import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseListing } from '../../../../src/All-Scrapping/suites-collection/jobportals-scrapper/sites/internshala/main/scrape'

const html = readFileSync(join(process.cwd(), 'src/All-Scrapping/suites-collection/jobportals-scrapper/sites/internshala/tests/fixtures/jobs.html'), 'utf8')
const items = parseListing(html, 'internshala', 'internshala', () => Date.parse('2026-11-18T00:00:00Z'))

describe('Internshala listing parser (real saved page)', () => {
  it('reads every card with title, company, link and the portal id', () => {
    expect(items.length).toBeGreaterThanOrEqual(3)
    const first = items[0]!
    expect(first.title).toBe('Robotics Trainer')
    expect(first.company).toBe('Techyguide OPC Private Limited')
    expect(first.url).toMatch(/^https:\/\/internshala\.com\/job\/detail\//)
    expect(first.portalJobId).toBe('3320987')
    expect(first.employmentType).toBe('job')
  })
  it('reads locations, salary and skills when the card has them, and never invents the rest', () => {
    const first = items[0]!
    expect(first.location).toContain('Bangalore')
    expect(first.salaryText).toContain('₹')
    expect(first.skills).toContain('Python')
    for (const i of items) { expect(i.siteId).toBe('internshala'); expect(i.hash.length).toBeGreaterThan(5); expect(i.applyUrl).toBe(i.url) }
  })
  it('an empty or unrelated page gives no items', () => { expect(parseListing('<html><body>nothing here</body></html>', 'internshala', 'internshala', Date.now)).toEqual([]) })
})
