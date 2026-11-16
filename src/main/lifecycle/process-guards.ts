export interface GuardTarget {
  on(event: 'unhandledRejection' | 'uncaughtException', listener: (...args: unknown[]) => void): unknown
  off(event: 'unhandledRejection' | 'uncaughtException', listener: (...args: unknown[]) => void): unknown
}

export interface GuardDeps {
  /** Called once per distinct problem within the window; never throws. */
  report: (kind: 'unhandledRejection' | 'uncaughtException', error: unknown) => void
  /** Called when problems come too fast (an error storm). */
  onStorm?: (count: number) => void
  now?: () => number
  windowMs?: number
  stormLimit?: number
}

/**
 * Catch errors nobody handled so they are logged instead of vanishing, without hiding bursts:
 * the same message is reported once per window, and a storm raises one alarm.
 */
export function installProcessGuards(target: GuardTarget, deps: GuardDeps): () => void {
  const now = deps.now ?? Date.now
  const windowMs = deps.windowMs ?? 5000
  const stormLimit = deps.stormLimit ?? 20
  const lastSeen = new Map<string, number>()
  let stamps: number[] = []
  let stormRaised = false
  const handle = (kind: 'unhandledRejection' | 'uncaughtException') => (error: unknown): void => {
    const t = now()
    stamps = stamps.filter((s) => t - s < windowMs); stamps.push(t)
    if (stamps.length >= stormLimit && !stormRaised) {
      stormRaised = true
      try { deps.onStorm?.(stamps.length) } catch { /* ignore */ }
    } else if (stamps.length < stormLimit) stormRaised = false
    const key = `${kind}:${error instanceof Error ? error.message : String(error)}`
    if (t - (lastSeen.get(key) ?? -Infinity) < windowMs) return
    lastSeen.set(key, t)
    if (lastSeen.size > 200) lastSeen.clear()
    try { deps.report(kind, error) } catch { /* reporting must never throw from a handler */ }
  }
  const rejection = handle('unhandledRejection')
  const exception = handle('uncaughtException')
  target.on('unhandledRejection', rejection)
  target.on('uncaughtException', exception)
  return () => { target.off('unhandledRejection', rejection); target.off('uncaughtException', exception) }
}
