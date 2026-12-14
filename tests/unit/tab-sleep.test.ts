import { describe, expect, it } from 'vitest'
import { MIN_HIDDEN_MS, memoryIsLow, pickTabToSleep } from '../../src/main/profiles/tab-sleep'

const GB = 1024 ** 3
const now = 10 * 60 * 60_000

describe('tab sleep on low memory', () => {
  it('counts memory as low below 1 GB, or below 12% on a small machine', () => {
    expect(memoryIsLow(0.9 * GB, 8 * GB)).toBe(true)
    expect(memoryIsLow(2 * GB, 8 * GB)).toBe(false)
    expect(memoryIsLow(0.4 * GB, 4 * GB)).toBe(true)
    expect(memoryIsLow(0.6 * GB, 4 * GB)).toBe(false)
  })

  // Card tabs run the card's background work and a sounding tab is in use: sleeping them would break a feature.
  it('sleeps the tab hidden longest, never a shown, card, sounding or just-left tab', () => {
    const lastShown = new Map([
      ['p1:slack', now - 40 * 60_000],
      ['p1:gmail', now - 20 * 60_000],
      ['card:c1:slack', now - 90 * 60_000],
      ['p2:youtube', now - 80 * 60_000],
      ['p3:notion', now - 60 * 60_000],
      ['p4:x', now - 60_000]
    ])
    const tabs = [
      { key: 'p1:slack', audible: false },
      { key: 'p1:gmail', audible: false },
      { key: 'card:c1:slack', audible: false },
      { key: 'p2:youtube', audible: true },
      { key: 'p3:notion', audible: false },
      { key: 'p4:x', audible: false }
    ]
    expect(pickTabToSleep(tabs, new Set(['p3:notion']), lastShown, now)).toBe('p1:slack')
    expect(pickTabToSleep(tabs, new Set(['p1:slack', 'p1:gmail', 'p3:notion']), lastShown, now)).toBeNull()
    expect(pickTabToSleep([{ key: 'p5:a', audible: false }], new Set(), new Map([['p5:a', now - MIN_HIDDEN_MS]]), now)).toBe('p5:a')
  })
})
