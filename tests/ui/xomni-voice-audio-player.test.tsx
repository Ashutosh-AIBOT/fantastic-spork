import { describe, expect, it } from 'vitest'
import { scheduleGapless } from '../../src/renderer/src/components/xomni-voice/audio-player'

describe('scheduleGapless', () => {
  it('schedules immediately when nothing is queued ahead of now', () => {
    expect(scheduleGapless({ currentTime: 10 } as AudioContext, 0)).toBe(10)
  })

  it('schedules right after the previous chunk ends when that end time is in the future', () => {
    expect(scheduleGapless({ currentTime: 10 } as AudioContext, 12.5)).toBe(12.5)
  })

  it('falls back to currentTime when the previous end time has already passed', () => {
    expect(scheduleGapless({ currentTime: 10 } as AudioContext, 3)).toBe(10)
  })
})
