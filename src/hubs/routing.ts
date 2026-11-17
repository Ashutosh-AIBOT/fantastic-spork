/** A request carries the addresses it has passed through; a card already on the path rejects it. */
export function checkPath(path: readonly string[], address: string): string | null {
  return path.includes(address) ? `Cycle: ${[...path, address].join(' -> ')}` : null
}

export const DEADLINE_MARGIN_MS = 2_000
export const MAX_FAN_OUT = 5

/** A child must finish before its parent; the margin leaves time to report. */
export function childDeadline(parentDeadline: number, now: number, margin = DEADLINE_MARGIN_MS): number | null {
  const d = parentDeadline - margin
  return d > now ? d : null
}

/** Split work so at most MAX_FAN_OUT run at once; the rest wait their turn. */
export function chunkFanOut<T>(items: readonly T[], size = MAX_FAN_OUT): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

/** The address of the hub agent. */
export const hubAddress = (hubId: string): string => `hub@hub:${hubId}`
