import { describe, expect, it } from 'vitest'
import { ALL_KEY, buildIndex, clampRule, DEFAULT_RULE, ruleOf, setRule } from '../../../src/shared/scraping'
import { DOMAINS } from '../../../src/All-Scrapping/catalog.generated'
import { registry } from '../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const index = buildIndex(DOMAINS, registry.sites)
const site = (d: number): string => [...index.domainOfSite].find(([, n]) => n === d)![0]
const fast = { timesPerDay: 12, windowStartHour: 0, windowEndHour: 24 }
const slow = { timesPerDay: 1, windowStartHour: 9, windowEndHour: 10 }

describe('schedule rules', () => {
  it('a website with no rule anywhere follows the default', () => { expect(ruleOf({}, index, site(3))).toEqual({ rule: DEFAULT_RULE, from: 'default' }) })
  it('the nearest rule wins: website, then domain, then group, then everything', () => {
    const g = index.groupOfDomain.get(3)!
    let s = setRule({}, index, ALL_KEY, { timesPerDay: 5, windowStartHour: 6, windowEndHour: 22 })
    expect(ruleOf(s, index, site(3)).rule.timesPerDay).toBe(5)
    s = setRule(s, index, `g:${String(g).padStart(2, '0')}`, fast); expect(ruleOf(s, index, site(3))).toMatchObject({ from: 'group', rule: fast })
    s = setRule(s, index, 'd:003', slow); expect(ruleOf(s, index, site(3))).toMatchObject({ from: 'domain', rule: slow })
    s = setRule(s, index, `s:${site(3)}`, { timesPerDay: 24, windowStartHour: 0, windowEndHour: 24 }); expect(ruleOf(s, index, site(3))).toMatchObject({ from: 'site' })
    expect(ruleOf(s, index, site(4)).rule).toEqual(fast)
  })
  it('setting a rule clears the rules below it, and null removes it', () => {
    const g = `g:${String(index.groupOfDomain.get(3)!).padStart(2, '0')}`
    let s = setRule(setRule({}, index, 'd:003', slow), index, `s:${site(3)}`, slow)
    s = setRule(s, index, g, fast); expect(Object.keys(s)).toEqual([g])
    expect(setRule(s, index, g, null)).toEqual({}); expect(setRule(s, index, ALL_KEY, fast)).toEqual({ '*': fast })
  })
  it('keeps every rule safe: 1 to 24 a day, a window inside the day', () => {
    expect(clampRule({ timesPerDay: 99, windowStartHour: -3, windowEndHour: 2 })).toEqual({ timesPerDay: 24, windowStartHour: 0, windowEndHour: 2 })
    expect(clampRule({ timesPerDay: 0, windowStartHour: 23, windowEndHour: 5 })).toEqual({ timesPerDay: 1, windowStartHour: 23, windowEndHour: 24 })
    expect(clampRule({ timesPerDay: NaN })).toEqual(DEFAULT_RULE)
  })
})
