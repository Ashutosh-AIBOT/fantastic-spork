import { createHash } from 'node:crypto'

/** Stable, short content hash. Callers pass exactly the fields that identify an item. */
export function contentHash(parts: string[]): string {
  return createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 16)
}
