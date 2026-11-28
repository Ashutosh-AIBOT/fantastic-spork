import { randomBytes } from 'node:crypto'

export interface Child { port: number; kill: () => void }
export interface ManagerDeps {
  /** Starts the gateway on 127.0.0.1 with the given port and runtime token; secrets travel only in `env`. */
  start: (o: { host: '127.0.0.1'; token: string; env: Record<string, string> }) => Promise<Child>
  freeRamMb: () => number
  onBattery: () => boolean
  now: () => number
  /** The folder of the installed connector version, or null when it was never installed. */
  versionDir: () => string | null
  secrets: () => Record<string, string>
  allowOnBattery?: () => boolean
}
export const MIN_FREE_MB = 1600
export const IDLE_MS = 5 * 60_000
export type Ensure = { ok: true; url: string; token: string } | { ok: false; error: 'not_installed' | 'not_enough_memory' | 'on_battery' | 'start_failed' }

/** Starts the connector only when a call needs it (enough memory, not on battery unless allowed, installed), once for concurrent callers, and stops it after 5 idle minutes. */
export function createConnectorManager(d: ManagerDeps) {
  let child: Child | null = null; let token = ''; let last = 0; let starting: Promise<Ensure> | null = null
  const stop = (): void => { child?.kill(); child = null; token = '' }
  return {
    async ensureRunning(): Promise<Ensure> {
      if (child) { last = d.now(); return { ok: true, url: `http://127.0.0.1:${child.port}`, token } }
      if (starting) return starting
      if (!d.versionDir()) return { ok: false, error: 'not_installed' }
      if (d.freeRamMb() < MIN_FREE_MB) return { ok: false, error: 'not_enough_memory' }
      if (d.onBattery() && !d.allowOnBattery?.()) return { ok: false, error: 'on_battery' }
      starting = (async (): Promise<Ensure> => {
        try { token = randomBytes(24).toString('hex'); child = await d.start({ host: '127.0.0.1', token, env: d.secrets() }); last = d.now(); return { ok: true, url: `http://127.0.0.1:${child.port}`, token } }
        catch { child = null; return { ok: false, error: 'start_failed' } } finally { starting = null }
      })()
      return starting
    },
    /** Called by a timer: stops the gateway after the idle time. */
    tick(): void { if (child && d.now() - last >= IDLE_MS) stop() },
    stop,
    status: (): { running: boolean; idleSec: number } => ({ running: child !== null, idleSec: child ? Math.round((d.now() - last) / 1000) : 0 })
  }
}
