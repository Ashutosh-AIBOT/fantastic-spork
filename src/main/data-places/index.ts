import { existsSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DATA_PLACES, type DataPlaceView } from '../../shared/data-places'
import { handleInvoke } from '../ipc/handle'
import { IpcChannels } from '../../shared/ipc-contract'

function measure(dir: string, depth = 0): { bytes: number; files: number } {
  let bytes = 0; let files = 0
  if (depth > 8) return { bytes, files }
  let names: string[] = []; try { names = readdirSync(dir) } catch { return { bytes, files } }
  for (const n of names) {
    try { const p = join(dir, n); const st = statSync(p); if (st.isDirectory()) { const r = measure(p, depth + 1); bytes += r.bytes; files += r.files } else { bytes += st.size; files++ } } catch { /* a file that vanished */ }
  }
  return { bytes, files }
}

/** Each folder of the app under `<home>/.cosmic` with its size and file count (read only; nothing is created or changed). */
export function describePlaces(home = homedir()): DataPlaceView[] {
  return DATA_PLACES.map((p) => { const path = join(home, '.cosmic', p.dir); const exists = existsSync(path); return { ...p, path, exists, ...(exists ? measure(path) : { bytes: 0, files: 0 }) } })
}
export function registerDataPlaces(): void {
  handleInvoke(IpcChannels.DataPlaces, async () => { try { return { ok: true as const, value: describePlaces() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
}
