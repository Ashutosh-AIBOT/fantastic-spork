export interface ClockSkewSnapshot {
  skewMs: number | null
  checkedAt: number
  sources: string[]
}

export type ClockHeadFn = (url: string) => Promise<{ ok: boolean; dateHeader: string | null }>

const DEFAULT_CLOCK_HOSTS = [
  'https://www.cloudflare.com',
  'https://www.google.com'
] as const

const defaultHead: ClockHeadFn = async (url) => {
  const res = await fetch(url, { method: 'HEAD', credentials: 'omit' })
  return { ok: res.ok || res.status < 500, dateHeader: res.headers.get('date') }
}

export function computeMedian(values: readonly number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return Math.round(sorted[mid]!)
  return Math.round((sorted[mid - 1]! + sorted[mid]!) / 2)
}

/**
 * Checks true network time via HTTPS HEAD Date headers (no user data, no cookies),
 * accounting for half the round-trip time, and returns the median skewMs (`trusted - system`).
 * Offline or unreachable -> `skewMs: null` (never guessed).
 */
export async function checkNetworkClockSkew(
  headFn: ClockHeadFn = defaultHead,
  hosts: readonly string[] = DEFAULT_CLOCK_HOSTS,
  now: () => number = Date.now
): Promise<ClockSkewSnapshot> {
  const samples: number[] = []
  const sources: string[] = []

  await Promise.all(
    hosts.map(async (url) => {
      try {
        const t0 = now()
        const res = await headFn(url)
        const t1 = now()
        if (!res.ok || !res.dateHeader) return
        const serverMs = Date.parse(res.dateHeader)
        if (!Number.isFinite(serverMs)) return
        const localMid = t0 + (t1 - t0) / 2
        samples.push(Math.round(serverMs - localMid))
        sources.push(url)
      } catch {
        /* offline or blocked */
      }
    })
  )

  return {
    skewMs: computeMedian(samples),
    checkedAt: now(),
    sources
  }
}

export class ActivityClock {
  private snap: ClockSkewSnapshot = { skewMs: null, checkedAt: 0, sources: [] }
  private timer: NodeJS.Timeout | null = null

  constructor(private readonly checkFn: () => Promise<ClockSkewSnapshot> = () => checkNetworkClockSkew()) {}

  start(): void {
    void this.refresh()
    if (!this.timer) {
      this.timer = setInterval(() => {
        void this.refresh()
      }, 60 * 60 * 1000)
      this.timer.unref?.()
    }
  }

  async refresh(): Promise<ClockSkewSnapshot> {
    this.snap = await this.checkFn()
    return this.snap
  }

  current(): ClockSkewSnapshot {
    return this.snap
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
}
