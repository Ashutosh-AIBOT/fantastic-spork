/** Ids that may appear in a session partition name. No dots, colons or slashes, so names stay unambiguous. */
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/

export function isSafeId(value: unknown): value is string {
  return typeof value === 'string' && SAFE_ID.test(value)
}

export function assertSafeId(label: string, value: unknown): string {
  if (!isSafeId(value)) throw new Error(`Invalid ${label}: use 1-64 letters, digits, "_" or "-".`)
  return value
}
