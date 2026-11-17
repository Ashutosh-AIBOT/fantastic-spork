import { describe, expect, it } from 'vitest'
import { groupProfilesByKind } from '../../src/shared/company-tree'
import { isGlobalAccountProfile } from '../../src/shared/contracts/profiles/scope'

const p = (id: string, o: Record<string, unknown> = {}) => ({ id, companyId: 'c1', ...o }) as never

describe('groupProfilesByKind', () => {
  it('puts observer, global and independent profiles in that order', () => {
    const s = groupProfilesByKind([p('i', { accountScope: 'individual', hiddenInSidebar: true }), p('g', { accountScope: 'global' }), p('o', { accountScope: 'observer' })])
    expect(s.map((x) => x.kind)).toEqual(['observer', 'global', 'independent'])
  })
  it('lists a both profile under global and independent, and hides an observer with no company', () => {
    const s = groupProfilesByKind([p('b', { accountScope: 'both' }), p('old', { accountScope: 'observer', companyId: undefined })])
    expect(s.map((x) => [x.kind, x.items.length])).toEqual([['observer', 0], ['global', 1], ['independent', 1]])
  })
  it('an observer is never a global account, even with the old global flag', () => {
    expect(isGlobalAccountProfile({ id: 'x', accountScope: 'observer', isGlobalProfile: true } as never)).toBe(false)
  })
})
