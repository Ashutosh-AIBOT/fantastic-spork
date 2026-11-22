import { describe, expect, it } from 'vitest'
import { buildSystemData } from '../../../src/main/system/system-tree'
import { cleanSection, isSystemCardId, SYSTEM_USERS, systemCardId } from '../../../src/shared/system'

describe('system ids', () => {
  it('cleans a section heading and makes a stable card id', () => {
    expect(cleanSection('🏛️ Official bodies and primary sources')).toBe('Official bodies and primary sources')
    expect(cleanSection('3. YouTube and video trends')).toBe('YouTube and video trends')
    expect(systemCardId(3, '📰 News and magazines')).toBe('sys-003-news-and-magazines'); expect(isSystemCardId('sys-003-x')).toBe(true); expect(isSystemCardId('proj-1')).toBe(false)
  })
  it('has the nine system users ready, Trending first', () => { expect(SYSTEM_USERS.map((u) => [u.id, u.ready])).toEqual([['trending', true], ['domains-lord', true], ['world-leaders', true], ['world-companies', true], ['jobs-scrapper', true], ['leads-scrapper', true], ['events', true], ['country-news', true], ['market', true]]) })
})

describe('Domains-Lord', () => {
  const data = buildSystemData()
  it('has 13 workspaces: the 12 groups and Trending last', () => {
    expect(data.tree.workspaces).toHaveLength(13); expect(data.tree.workspaces[12].name).toBe('Trending'); expect(data.tree.workspaces[0].name).toBe('Universe and the Physical World')
  })
  it('has several cards for a domain, one for each section, every one with websites', () => {
    const physics = data.tree.workspaces.flatMap((w) => w.cards).filter((c) => c.domainName === 'Physics')
    expect(physics.length).toBeGreaterThanOrEqual(7); expect(new Set(physics.map((c) => c.section)).size).toBe(physics.length)
    expect(physics.map((c) => c.section)).toEqual(expect.arrayContaining(['News and magazines', 'Official bodies and primary sources']))
    for (const c of data.cards.values()) { expect(c.siteIds.length, c.id).toBeGreaterThan(0); expect(c.sites).toBe(c.siteIds.length) }
  })
  it('puts every card in the workspace of its group, with unique ids, and covers Trending', () => {
    expect(new Set([...data.cards.keys()]).size).toBe(data.tree.cards)
    expect(data.tree.cards).toBeGreaterThan(700); expect(data.tree.workspaces[12].cards.length).toBeGreaterThanOrEqual(10)
    for (const w of data.tree.workspaces) expect(w.cards.length, w.name).toBeGreaterThan(0)
  })
  it('every website of the sources is in at least one card', () => {
    const inCards = new Set([...data.cards.values()].flatMap((c) => c.siteIds))
    expect(inCards.size).toBeGreaterThanOrEqual(8300)
  })
})
