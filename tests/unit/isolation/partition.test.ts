import { describe, expect, it } from 'vitest'
import { isLegacyPartition, parsePartition, partitionFor, type PartitionScope } from '../../../src/shared/isolation'

const card: PartitionScope = { kind: 'card-tab', companyId: 'co_a', cardId: 'card-1', tabId: 'tab_9' }

describe('partitionFor', () => {
  it('builds stable names for each scope', () => {
    expect(partitionFor(card)).toBe('persist:co.co_a.card.card-1.tab.tab_9')
    expect(partitionFor({ kind: 'global-account', companyId: 'co_a', profileId: 'p1', linkId: 'yt' })).toBe('persist:co.co_a.global.p1.yt')
    expect(partitionFor({ kind: 'profile', companyId: 'co_a', profileId: 'p1' })).toBe('persist:co.co_a.profile.p1')
  })
  it('never gives two working spaces the same name for the same ids', () => {
    expect(partitionFor(card)).not.toBe(partitionFor({ ...card, companyId: 'co_b' }))
  })
  it('different cards or tabs never collide', () => {
    const names = new Set([card, { ...card, cardId: 'card-2' }, { ...card, tabId: 'tab_10' }].map(partitionFor))
    expect(names.size).toBe(3)
  })
  it.each(['', 'a.b', 'a b', 'a/b', '../x', 'x'.repeat(65), 'a:b'])('rejects the unsafe id %j', (bad) => {
    expect(() => partitionFor({ ...card, cardId: bad })).toThrow(/Invalid/)
    expect(() => partitionFor({ ...card, companyId: bad })).toThrow(/Invalid/)
  })
})

describe('parsePartition', () => {
  it('round-trips every scope', () => {
    const scopes: PartitionScope[] = [
      card,
      { kind: 'global-account', companyId: 'c', profileId: 'p', linkId: 'l' },
      { kind: 'profile', companyId: 'c', profileId: 'p' }
    ]
    for (const s of scopes) expect(parsePartition(partitionFor(s))).toEqual(s)
  })
  it('returns null for anything that is not a v2 name', () => {
    for (const n of ['persist:card-1-slack', 'persist:profile-1-link-2', 'persist:co.c.card.x', 'persist:co.c.nope.x', '', 'default']) {
      expect(parsePartition(n)).toBeNull()
    }
  })
})

describe('isLegacyPartition', () => {
  it('recognises the old hand-written names so they can be migrated', () => {
    for (const n of ['persist:card-abc-slack', 'persist:profile-p1-link-l1', 'persist:slack', 'persist:whatsapp', 'persist:teams']) {
      expect(isLegacyPartition(n)).toBe(true)
    }
  })
  it('is false for v2 names and unrelated names', () => {
    expect(isLegacyPartition(partitionFor(card))).toBe(false)
    expect(isLegacyPartition('default')).toBe(false)
  })
})
