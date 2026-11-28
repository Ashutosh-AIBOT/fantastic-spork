import type { StoreIO } from './latest'

export interface HealthLogEntry {
  at: number
  kind: 'read' | 'ladder'
  ok: boolean
  rung?: string
  count?: number
  reason?: string
  from?: string
  to?: string
}

const MAX_ENTRIES = 200
const safe = (k: string): string => k.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '_')

/** Per-site health log (newest first, max 200 entries) stored at `health-log/<id>.json`. */
export function createHealthLog(io: Pick<StoreIO, 'read' | 'write'>) {
  const key = (id: string): string => `health-log/${safe(id)}.json`

  const read = async (siteId: string, limit = MAX_ENTRIES): Promise<HealthLogEntry[]> => {
    try {
      const raw = await io.read(key(siteId))
      const parsed = raw ? (JSON.parse(raw) as HealthLogEntry[]) : []
      return Array.isArray(parsed) ? parsed.slice(0, limit) : []
    } catch {
      return []
    }
  }

  return {
    read,
    async append(siteId: string, e: HealthLogEntry): Promise<void> {
      const cur = await read(siteId, MAX_ENTRIES)
      await io.write(key(siteId), JSON.stringify([e, ...cur].slice(0, MAX_ENTRIES)))
    }
  }
}

export type HealthLogStore = ReturnType<typeof createHealthLog>
