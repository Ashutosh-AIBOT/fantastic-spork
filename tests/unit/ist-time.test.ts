import { describe, expect, it } from 'vitest'
import { formatIst, formatIstClock, formatIstDate, istDayKey } from '../../src/shared/ist-time'

describe('IST time', () => {
  it('formats a moment in Asia/Kolkata, 24-hour', () => {
    const t = Date.UTC(2026, 10, 28, 11, 12, 5)
    expect(formatIst(t)).toBe('28 Nov 2026, 16:42:05 IST')
    expect(formatIstClock(t)).toBe('16:42:05')
    expect(formatIstDate(t)).toBe('28 Nov 2026')
    expect(istDayKey(t)).toBe('2026-11-28')
  })
  it('crosses the IST day before UTC does', () => {
    const t = Date.UTC(2026, 10, 28, 18, 31, 0) // 00:01 on 29 Nov in India
    expect(formatIstDate(t)).toBe('29 Nov 2026')
    expect(istDayKey(t)).toBe('2026-11-29')
    expect(formatIstClock(t)).toBe('00:01:00')
  })
  it('uses a one-digit day without a leading zero and spells every month the same way', () => {
    expect(formatIstDate(Date.UTC(2026, 8, 5, 6, 0, 0))).toBe('5 Sep 2026')
  })
  it('does not depend on the time zone of the computer', () => {
    const before = process.env.TZ
    process.env.TZ = 'America/New_York'
    try { expect(formatIst(Date.UTC(2026, 0, 1, 0, 0, 0))).toBe('1 Jan 2026, 05:30:00 IST') } finally { if (before === undefined) delete process.env.TZ; else process.env.TZ = before }
  })
})
