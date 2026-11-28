const WINDOW_MS = 60_000

/** Rolling 60-second rate budget: at most `perMinute` takes in any 60 s window. */
export function createTokenBucket(
  perMinute: number,
  now: () => number
): { tryTake(): boolean; available(): number } {
  const limit = Math.max(1, Math.floor(perMinute))
  const stamps: number[] = []

  const prune = (t: number): void => {
    const cutoff = t - WINDOW_MS
    while (stamps.length > 0 && stamps[0]! <= cutoff) stamps.shift()
  }

  return {
    tryTake(): boolean {
      const t = now()
      prune(t)
      if (stamps.length >= limit) return false
      stamps.push(t)
      return true
    },
    available(): number {
      prune(now())
      return Math.max(0, limit - stamps.length)
    }
  }
}
