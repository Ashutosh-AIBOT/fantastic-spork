import { statfsSync } from 'node:fs'
import { cpus, freemem, loadavg } from 'node:os'
import { linuxOnBattery } from '../local-ai'

export interface Reading { freeMemMb: number; cpuLoad: number; freeDiskGb: number; onBattery: boolean }
export interface GuardState { reading: Reading; backgroundOk: boolean; reasons: string[]; at: number }

/** Thresholds (plan v4 §W / G-1). */
export const LIMITS = { freeMemMb: 500, cpuLoad: 0.7, freeDiskGb: 10 } as const

/** Whether background AI work (embedding, summaries, archive packing) may run now, and why not. */
export function judge(r: Reading): { backgroundOk: boolean; reasons: string[] } {
  const reasons: string[] = []
  if (r.freeMemMb < LIMITS.freeMemMb) reasons.push(`memory low (${r.freeMemMb} MB free)`)
  if (r.cpuLoad > LIMITS.cpuLoad) reasons.push(`CPU busy (${Math.round(r.cpuLoad * 100)}%)`)
  if (r.freeDiskGb < LIMITS.freeDiskGb) reasons.push(`disk almost full (${r.freeDiskGb.toFixed(1)} GB free) — archive old data`)
  if (r.onBattery) reasons.push('on battery')
  return { backgroundOk: reasons.length === 0, reasons }
}

export function readHardware(dir: string): Reading {
  let freeDiskGb = 999
  try { const s = statfsSync(dir); freeDiskGb = (s.bavail * s.bsize) / 1e9 } catch { /* unknown */ }
  return { freeMemMb: Math.round(freemem() / 1048576), cpuLoad: loadavg()[0]! / Math.max(1, cpus().length), freeDiskGb, onBattery: linuxOnBattery() }
}

/**
 * The hardware guard (plan v4 §W): reads memory, CPU, disk and battery at most every 30 s and says whether background
 * AI work may run. Your own requests are never blocked by it; the local model has its own memory check.
 */
export class HardwareGuard {
  private last: GuardState | null = null
  constructor(private readonly dir: string, private readonly read: (dir: string) => Reading = readHardware, private readonly now: () => number = Date.now, private readonly log: (l: string) => void = () => undefined) {}
  state(): GuardState {
    if (this.last && this.now() - this.last.at < 30_000) return this.last
    const reading = this.read(this.dir)
    const j = judge(reading)
    if (this.last && this.last.backgroundOk !== j.backgroundOk) this.log(j.backgroundOk ? 'hardware guard: background AI work resumes' : `hardware guard: background AI work paused — ${j.reasons.join(', ')}`)
    this.last = { reading, ...j, at: this.now() }
    return this.last
  }
  backgroundOk(): boolean { return this.state().backgroundOk }
}
