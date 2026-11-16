import { describe, expect, it } from 'vitest'
import {
  createRequest, formatAddress, makeReply, parseAddress, parseMention, validateRequest, MAX_DEADLINE_MS
} from '../../../src/shared/a2a'

const NOW = new Date('2026-11-16T12:00:00Z')
const xomni = formatAddress('xomni', 'card_1')
const slack = formatAddress('slack', 'card_1')

describe('addresses and mentions', () => {
  it('round-trips an address', () => expect(parseAddress(xomni)).toEqual({ agent: 'xomni', cardId: 'card_1' }))
  it('rejects malformed addresses', () => {
    expect(parseAddress('xomni')).toBeNull()
    expect(() => formatAddress('X!', 'c')).toThrow()
  })
  it('parses a leading @mention only', () => {
    expect(parseMention('@slack tell #ops hi')).toEqual({ mention: 'slack', rest: 'tell #ops hi' })
    expect(parseMention('hello @slack')).toBeNull()
    expect(parseMention('@slack')).toEqual({ mention: 'slack', rest: '' })
  })
})

describe('requests and replies', () => {
  const req = createRequest({ from: xomni, to: slack, intent: 'send_message', permission: 'send-messages' }, 'a1', NOW)
  it('builds a valid request with corr = id', () => {
    expect(req.corr).toBe('a1')
    expect(validateRequest(req)).toEqual([])
  })
  it('caps the deadline', () => {
    expect(createRequest({ from: xomni, to: slack, intent: 'x', deadlineMs: 9e9 }, 'a', NOW).deadlineMs).toBe(MAX_DEADLINE_MS)
  })
  it('refuses a request that crosses cards', () => {
    const bad = createRequest({ from: xomni, to: formatAddress('slack', 'card_2'), intent: 'x' }, 'b', NOW)
    expect(validateRequest(bad).join(' ')).toContain('cannot cross cards')
  })
  it('reply swaps sides and keeps corr', () => {
    const r = makeReply(req, 'denied', 12, { reason: 'channel not allowed' })
    expect(r).toMatchObject({ corr: 'a1', from: slack, to: xomni, status: 'denied', reason: 'channel not allowed' })
  })
  it('rejects an unknown status', () => expect(() => makeReply(req, 'maybe' as never, 1)).toThrow())
})
