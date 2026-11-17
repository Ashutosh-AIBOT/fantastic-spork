import { describe, expect, it } from 'vitest'
import { buildCompanyTree } from '../../src/shared/company-tree'

const co = (id: string, name = id) => ({ id, name, createdAt: 'n', updatedAt: 'n' }) as never
const prof = (id: string, name: string, companyId?: string, over = {}) => ({ id, displayName: name, companyId, accountScope: 'individual', createdAt: 'n', apps: {}, customLinks: [], ...over }) as never
const card = (id: string, name: string, profileId: string, cardType?: string, companyId?: string, clientName?: string) => ({ id, name, profileId, cardType, companyId, clientName }) as never

const companies = [co('a', 'Acme'), co('b', 'Beta')]
const profiles = [prof('p1', 'Priya', 'a'), prof('p2', 'Sam', 'a'), prof('p3', 'Zed', 'b'), prof('legacy', 'Old', undefined), prof('global-account-profile', 'Global', 'a')]
const projects = [
  card('c1', 'Alpha', 'p1', 'freelance', 'a', 'Client X'), card('c2', 'Blog', 'p1', 'content_creation', 'a'), card('c3', 'Beta card', 'p3', 'freelance', 'b'),
  card('c4', 'Old card', 'legacy'), card('c5', 'Second', 'p1', 'freelance', 'a')
]
const tree = (query?: string, company = companies[0]) => buildCompanyTree({ company, companies, profiles, projects, query })

describe('company tree', () => {
  it('groups cards by profile and card type, in the order of the card types', () => {
    const p1 = tree().profiles.find((p) => p.id === 'p1')!
    expect(p1.sections.map((s) => [s.typeId, s.cards.map((c) => c.id)])).toEqual([['freelance', ['c1', 'c5']], ['content_creation', ['c2']]])
    expect(p1.cardCount).toBe(3)
  })
  it('keeps companies apart and leaves out the global profile', () => {
    const t = tree()
    expect(t.profiles.map((p) => p.id)).toEqual(['p1', 'p2', 'legacy'])
    expect(tree(undefined, companies[1]).profiles.map((p) => p.id)).toEqual(['p3'])
  })
  it('an older profile and card without a company belong to the first company', () => {
    const old = tree().profiles.find((p) => p.id === 'legacy')!
    expect(old.sections[0].cards.map((c) => c.id)).toEqual(['c4'])
    expect(tree(undefined, companies[1]).totalCards).toBe(1)
  })
  it('a card without a type is a freelancer card; empty sections are not listed; an empty profile stays', () => {
    expect(tree().profiles.find((p) => p.id === 'p2')).toMatchObject({ sections: [], cardCount: 0 })
    expect(tree().profiles.find((p) => p.id === 'legacy')!.sections[0].typeId).toBe('freelance')
  })
  it('the Observer is listed read-only with no cards', () => {
    const t = buildCompanyTree({ company: companies[0], companies, profiles: [...profiles, prof('obs', 'Observer', 'a', { accountScope: 'observer' })], projects: [...projects, card('c9', 'Hidden', 'obs', 'freelance', 'a')] })
    expect(t.profiles.find((p) => p.id === 'obs')).toMatchObject({ readOnly: true, sections: [], cardCount: 0 })
  })
  it('cards whose profile is missing stay reachable under Other cards', () => {
    const t = buildCompanyTree({ company: companies[0], companies, profiles, projects: [...projects, card('c7', 'Lost', 'gone', 'freelance', 'a')] })
    const other = t.profiles.find((p) => p.id === '_other-cards')!
    expect(other.sections[0].cards.map((c) => c.id)).toEqual(['c7'])
    expect(buildCompanyTree({ company: companies[0], companies, profiles, projects: [...projects, card('c7', 'Lost', 'gone')], query: 'zzz' }).profiles).toEqual([])
  })
  it('search: by card name, client, type label or profile name', () => {
    expect(tree('blog').profiles.map((p) => p.id)).toEqual(['p1'])
    expect(tree('blog').profiles[0].sections.map((s) => s.typeId)).toEqual(['content_creation'])
    expect(tree('client x').profiles[0].sections[0].cards.map((c) => c.id)).toEqual(['c1'])
    expect(tree('content').profiles[0].sections.map((s) => s.typeId)).toEqual(['content_creation'])
    const byProfile = tree('priya').profiles[0]
    expect(byProfile.cardCount).toBe(3)
    expect(tree('nothing here').profiles).toEqual([])
  })
})
