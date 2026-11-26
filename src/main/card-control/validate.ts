import type { ArgSchema, ToolArgs } from './types'

const MAX_STRING = 20_000

/** Checks the arguments of a call against its schema; returns the cleaned arguments (unknown keys dropped) or the first problem. */
export function validateArgs(schema: ArgSchema, raw: unknown): { ok: true; args: ToolArgs } | { ok: false; error: string } {
  if (raw !== undefined && (typeof raw !== 'object' || raw === null || Array.isArray(raw))) return { ok: false, error: 'arguments must be an object' }
  const input = (raw ?? {}) as Record<string, unknown>
  for (const key of schema.required ?? []) {
    if (input[key] === undefined || input[key] === null || input[key] === '') return { ok: false, error: `missing required argument: ${key}` }
  }
  const args: ToolArgs = {}
  for (const [key, prop] of Object.entries(schema.properties)) {
    const v = input[key]
    if (v === undefined) continue
    switch (prop.type) {
      case 'string': {
        if (typeof v !== 'string') return { ok: false, error: `${key} must be a string` }
        if (v.length > (prop.maxLength ?? MAX_STRING)) return { ok: false, error: `${key} is too long` }
        if (prop.enum && !prop.enum.includes(v)) return { ok: false, error: `${key} must be one of: ${prop.enum.join(', ')}` }
        break
      }
      case 'integer': {
        if (typeof v !== 'number' || !Number.isInteger(v)) return { ok: false, error: `${key} must be an integer` }
        if (prop.minimum !== undefined && v < prop.minimum) return { ok: false, error: `${key} must be ≥ ${prop.minimum}` }
        if (prop.maximum !== undefined && v > prop.maximum) return { ok: false, error: `${key} must be ≤ ${prop.maximum}` }
        break
      }
      case 'boolean':
        if (typeof v !== 'boolean') return { ok: false, error: `${key} must be true or false` }
        break
      case 'array': {
        if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) return { ok: false, error: `${key} must be a list of strings` }
        if (prop.maxItems !== undefined && v.length > prop.maxItems) return { ok: false, error: `${key} has too many items` }
        break
      }
      case 'object':
        if (typeof v !== 'object' || v === null || Array.isArray(v)) return { ok: false, error: `${key} must be an object` }
        break
    }
    args[key] = v
  }
  return { ok: true, args }
}
