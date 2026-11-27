import { describe, expect, it } from 'vitest'
import { HardwareGuard, judge } from '../../src/main/hardware-guard'

const ok = { freeMemMb: 1600, cpuLoad: 0.3, freeDiskGb: 85, onBattery: false }

describe('hardware guard (G-1)', () => {
  it('background AI work runs only inside the limits, and says why not', () => {
    expect(judge(ok)).toEqual({ backgroundOk: true, reasons: [] })
    expect(judge({ ...ok, freeMemMb: 300 }).reasons).toEqual(['memory low (300 MB free)'])
    expect(judge({ ...ok, cpuLoad: 0.9, onBattery: true }).reasons).toEqual(['CPU busy (90%)', 'on battery'])
    expect(judge({ ...ok, freeDiskGb: 6 }).reasons[0]).toMatch(/archive old data/)
  })
  it('reads at most every 30 s, logs only changes', () => {
    let t = 0; let reads = 0; let r = ok; const logs: string[] = []
    const g = new HardwareGuard('/x', () => { reads++; return r }, () => t, (l) => logs.push(l))
    expect(g.backgroundOk()).toBe(true); g.backgroundOk()
    expect(reads).toBe(1)
    r = { ...ok, onBattery: true }; t = 31_000
    expect(g.backgroundOk()).toBe(false)
    t = 62_000; r = ok; g.backgroundOk()
    expect(logs).toEqual(['hardware guard: background AI work paused — on battery', 'hardware guard: background AI work resumes'])
  })
})
