import { describe, expect, it } from 'vitest'
import {
  CompanyWallError, MAX_FAN_OUT, addMember, canDo, checkPath, childDeadline, chunkFanOut, createHub, denyReason, grant, hubAddress, removeMember, revoke,
  type HubTask
} from '../../../src/hubs'

const card = (id: string, companyId = 'co-a', profileId = 'p1') => ({ id, companyId, profileId })

describe('hub membership', () => {
  it('holds only cards of its own working space', () => {
    expect(() => createHub({ id: 'h', companyId: 'co-a', name: 'Launch', createdBy: 'p1', cards: [card('c1'), card('c2', 'co-b')] })).toThrow(CompanyWallError)
    const hub = createHub({ id: 'h', companyId: 'co-a', name: ' Launch ', createdBy: 'p1', cards: [card('c1'), card('c1'), card('c2', 'co-a', 'p2')] })
    expect(hub.name).toBe('Launch')
    expect(hub.memberCardIds).toEqual(['c1', 'c2'])
    expect(() => addMember(hub, card('c3', 'co-b'))).toThrow(CompanyWallError)
    expect(addMember(hub, card('c1')).memberCardIds).toEqual(['c1', 'c2'])
  })
  it('refuses an empty name', () => {
    expect(() => createHub({ id: 'h', companyId: 'co-a', name: '  ', createdBy: 'p', cards: [] })).toThrow(/name/)
  })
  it('removing a member drops its grants and ends its pending tasks with a reason', () => {
    const hub = createHub({ id: 'h', companyId: 'co-a', name: 'H', createdBy: 'p', cards: [card('c1'), card('c2')] })
    const grants = grant(grant([], { hubId: 'h', cardId: 'c1', level: 'ask', grantedBy: 'p' }), { hubId: 'h', cardId: 'c2', level: 'read', grantedBy: 'p' })
    const tasks: HubTask[] = [
      { id: 't1', hubId: 'h', corr: 'x', assignedCardId: 'c1', text: 'a', status: 'running', createdAt: 'n' },
      { id: 't2', hubId: 'h', corr: 'y', assignedCardId: 'c1', text: 'b', status: 'done', createdAt: 'n' },
      { id: 't3', hubId: 'h', corr: 'z', assignedCardId: 'c2', text: 'c', status: 'queued', createdAt: 'n' }
    ]
    const r = removeMember(hub, 'c1', grants, tasks, 'T')
    expect(r.hub.memberCardIds).toEqual(['c2'])
    expect(r.grants.map((g) => g.cardId)).toEqual(['c2'])
    expect(r.tasks.find((t) => t.id === 't1')).toMatchObject({ status: 'error', reason: 'member removed', finishedAt: 'T' })
    expect(r.tasks.find((t) => t.id === 't2')?.status).toBe('done')
    expect(r.tasks.find((t) => t.id === 't3')?.status).toBe('queued')
  })
})

describe('grants', () => {
  it('share nothing by default; a higher level includes the lower ones', () => {
    expect(canDo([], 'h', 'c1', 'read')).toBe(false)
    const g = grant([], { hubId: 'h', cardId: 'c1', level: 'ask', grantedBy: 'p' }, '2026-01-01')
    expect(canDo(g, 'h', 'c1', 'read')).toBe(true)
    expect(canDo(g, 'h', 'c1', 'ask')).toBe(true)
    expect(canDo(g, 'h', 'c1', 'act')).toBe(false)
    expect(denyReason(g, 'h', 'c1', 'act')).toMatch(/Not granted/)
    expect(denyReason(g, 'h', 'c1', 'ask')).toBeNull()
  })
  it('are per hub and per card', () => {
    const g = grant([], { hubId: 'h', cardId: 'c1', level: 'act', grantedBy: 'p' })
    expect(canDo(g, 'other', 'c1', 'read')).toBe(false)
    expect(canDo(g, 'h', 'c2', 'read')).toBe(false)
  })
  it('revoking ends access; a new grant replaces the old level', () => {
    const g1 = grant([], { hubId: 'h', cardId: 'c1', level: 'act', grantedBy: 'p' }, '1')
    expect(canDo(revoke(g1, 'h', 'c1', '2'), 'h', 'c1', 'read')).toBe(false)
    const g2 = grant(g1, { hubId: 'h', cardId: 'c1', level: 'read', grantedBy: 'p' }, '3')
    expect(canDo(g2, 'h', 'c1', 'act')).toBe(false)
    expect(canDo(g2, 'h', 'c1', 'read')).toBe(true)
  })
})

describe('routing', () => {
  it('rejects a cycle and names it', () => {
    expect(checkPath(['hub@hub:h', 'xomni@card:a'], 'xomni@card:b')).toBeNull()
    expect(checkPath(['hub@hub:h', 'xomni@card:a', 'xomni@card:b'], 'xomni@card:a')).toBe('Cycle: hub@hub:h -> xomni@card:a -> xomni@card:b -> xomni@card:a')
  })
  it('a child deadline is earlier than its parent, or none when no time is left', () => {
    expect(childDeadline(10_000, 1_000)).toBe(8_000)
    expect(childDeadline(2_500, 1_000)).toBeNull()
  })
  it('limits fan-out to five at a time', () => {
    const chunks = chunkFanOut([1, 2, 3, 4, 5, 6, 7])
    expect(chunks.map((c) => c.length)).toEqual([MAX_FAN_OUT, 2])
  })
  it('names the hub agent address', () => {
    expect(hubAddress('h1')).toBe('hub@hub:h1')
  })
})
