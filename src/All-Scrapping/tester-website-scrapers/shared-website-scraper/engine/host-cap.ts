/** Per-host concurrency cap so one host with thousands of sites cannot starve others. */
export function createHostCap(
  max = 2,
  perHost: Record<string, number> = {}
): { tryAcquire(host: string): boolean; release(host: string): void; running(host: string): number } {
  const counts = new Map<string, number>()

  return {
    tryAcquire(host: string): boolean {
      const limit = perHost[host] ?? max
      const cur = counts.get(host) ?? 0
      if (cur >= limit) return false
      counts.set(host, cur + 1)
      return true
    },
    release(host: string): void {
      const cur = counts.get(host) ?? 0
      if (cur <= 1) counts.delete(host)
      else counts.set(host, cur - 1)
    },
    running(host: string): number {
      return counts.get(host) ?? 0
    }
  }
}
