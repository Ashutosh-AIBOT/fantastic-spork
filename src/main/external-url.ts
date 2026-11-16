const ALLOWED_PROTOCOLS = new Set(['https:', 'http:', 'mailto:'])

/** Only web and mail links may be handed to the operating system; file:, custom app schemes and script URLs never. */
export function isSafeExternalUrl(raw: string): boolean {
  if (typeof raw !== 'string' || raw.length === 0) return false
  try {
    return ALLOWED_PROTOCOLS.has(new URL(raw).protocol)
  } catch {
    return false
  }
}
