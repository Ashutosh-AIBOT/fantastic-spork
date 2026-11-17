import { describe, expect, it } from 'vitest'
import { cardSessionPartition } from '../../src/shared/isolation'

describe('cardSessionPartition', () => {
  it('keeps the old name for cards made before, so their logins survive', () => {
    expect(cardSessionPartition({ id: 'proj-1', companyId: 'co-a' }, 'slack')).toBe('persist:card-proj-1-slack')
  })
  it('gives new cards a working space-scoped name', () => {
    expect(cardSessionPartition({ id: 'c1', companyId: 'co-a', sessionScheme: 'v2' }, 'slack')).toBe('persist:co.co-a.card.c1.tab.slack')
  })
  it('two working spaces never share a name for the same card and tab ids', () => {
    const a = cardSessionPartition({ id: 'c1', companyId: 'co-a', sessionScheme: 'v2' }, 't')
    const b = cardSessionPartition({ id: 'c1', companyId: 'co-b', sessionScheme: 'v2' }, 't')
    expect(a).not.toBe(b)
  })
  it('a v2 card without a working space falls back to the old name rather than guessing one', () => {
    expect(cardSessionPartition({ id: 'c1', sessionScheme: 'v2' }, 'x')).toBe('persist:card-c1-x')
  })
})
