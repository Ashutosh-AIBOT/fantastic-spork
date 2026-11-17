import { describe, expect, it } from 'vitest'
import { cardsOfCompany, profilesOfCompany } from '../../src/shared/company-scope'
import { groupCardsByType } from '../../src/shared/company-tree'

const co = (id: string) => ({ id, name: id, createdAt: '', updatedAt: '' }) as never
const companies = [co('a'), co('b')]

describe('card sections', () => {
  type Card = { id: string; cardType?: 'freelance' | 'content_creation' | 'social_media' }
  const cards: Card[] = [{ id: '1', cardType: 'content_creation' }, { id: '2', cardType: 'freelance' }, { id: '3' }, { id: '4', cardType: 'social_media' }]
  it('groups by card type in the type order; a card without a type is a freelancer card; empty sections are left out', () => {
    const s = groupCardsByType(cards)
    expect(s.map((x) => [x.typeId, x.items.map((i) => i.id)])).toEqual([['freelance', ['2', '3']], ['content_creation', ['1']], ['social_media', ['4']]])
    expect(s[0].label).toMatch(/Freelancing/)
    expect(groupCardsByType([])).toEqual([])
  })
})

describe('working space scope', () => {
  const profiles = [{ id: 'p1', companyId: 'a' }, { id: 'p2', companyId: 'b' }, { id: 'old' }]
  const projects = [{ id: 'c1', companyId: 'a' }, { id: 'c2', companyId: 'b' }, { id: 'c3' }]
  it('keeps each working space apart; older entries without a working space belong to the first one', () => {
    expect(profilesOfCompany(companies[0], companies, profiles).map((p) => p.id)).toEqual(['p1', 'old'])
    expect(profilesOfCompany(companies[1], companies, profiles).map((p) => p.id)).toEqual(['p2'])
    expect(cardsOfCompany(companies[0], companies, projects).map((p) => p.id)).toEqual(['c1', 'c3'])
    expect(cardsOfCompany(companies[1], companies, projects).map((p) => p.id)).toEqual(['c2'])
  })
  it('with no working space nothing is filtered', () => {
    expect(profilesOfCompany(null, [], profiles)).toHaveLength(3)
    expect(cardsOfCompany(null, [], projects)).toHaveLength(3)
  })
})
