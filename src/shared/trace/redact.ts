/** Remove secrets and shorten message bodies before anything is logged. */
const SECRET_KEY = /key|token|secret|password|passwd|cookie|authorization|credential|session/i
const BODY_KEY = /^(text|message|body|content|prompt)$/i
const SECRET_VALUE = /(nvapi-[\w-]{8,}|xox[abprs]-[\w-]{8,}|gh[pousr]_\w{16,}|AKIA[0-9A-Z]{12,}|sk-[\w-]{16,}|Bearer\s+[\w.~+/=-]{8,})/g
export const REDACTED = '[redacted]'
const MAX_STRING = 300
const MAX_BODY = 80
const MAX_ITEMS = 20
const MAX_DEPTH = 5

function cleanString(value: string, max: number): string {
  const masked = value.replace(SECRET_VALUE, REDACTED)
  return masked.length > max ? `${masked.slice(0, max)}…(${masked.length} chars)` : masked
}

export function redact(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (typeof value === 'string') return cleanString(value, MAX_STRING)
  if (value === null || typeof value !== 'object') return typeof value === 'function' ? undefined : value
  if (value instanceof Error) return { name: value.name, message: cleanString(value.message, MAX_STRING) }
  if (seen.has(value)) return '[circular]'
  if (depth >= MAX_DEPTH) return '[deep]'
  seen.add(value)
  if (Array.isArray(value)) {
    const items = value.slice(0, MAX_ITEMS).map((v) => redact(v, depth + 1, seen))
    return value.length > MAX_ITEMS ? [...items, `…(${value.length - MAX_ITEMS} more)`] : items
  }
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SECRET_KEY.test(k)) out[k] = REDACTED
    else if (BODY_KEY.test(k) && typeof v === 'string') out[k] = cleanString(v, MAX_BODY)
    else out[k] = redact(v, depth + 1, seen)
  }
  return out
}
