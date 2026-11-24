import { describe, expect, it } from 'vitest'
import { cardLabel } from '../../src/shared/card-label'

describe('cardLabel', () => {
  it('shows only the section for the cards of a knowledge domain', () => { expect(cardLabel({ id: 'sys-001-news', system: true, name: 'Astronomy and cosmos · News and magazines' })).toBe('News and magazines') })
  it('keeps the person for a World Leaders card, because cards of many people are listed together', () => { expect(cardLabel({ id: 'sys-1000-life-story', system: true, name: 'Elon Musk · Life story' })).toBe('Elon Musk · Life story') })
  it('never changes the name of the person\'s own cards, or a name with no separator', () => { expect(cardLabel({ system: false, name: 'A · B' })).toBe('A · B'); expect(cardLabel({ system: true, name: 'Plain' })).toBe('Plain'); expect(cardLabel({ teamName: 'Team' })).toBe('Team') })
  it('adds the person name to a Profile Home card', () => {
    expect(cardLabel({ id: 'vp-ashutosh-card-profilehome', name: 'Profile Home' })).toBe('Profile Home (Ashutosh)')
    expect(cardLabel({ id: 'vp-thiago-card-profilehome', name: 'Profile Home' })).toBe('Profile Home (Thiago)')
  })
})
