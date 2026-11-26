import type { HealthSnapshot } from '../../shared/laptop'
import { readLaptopHealth } from './platform'

const ASKS = /\b(laptop|my (system|computer|machine|pc)|system health|cpu|processor|ram|memory|swap|disk|storage|battery|temperature|temp|gpu|uptime|load average|services? failed|failed services?|ports?|containers?|docker)\b/i
const gb = (b: number): string => `${(b / 1e9).toFixed(1)} GB`
const hrs = (s: number): string => (s >= 86400 ? `${Math.floor(s / 86400)} d ${Math.floor((s % 86400) / 3600)} h` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`)

/** The plain-text report of one reading (what the health tool says, no AI involved). */
export function reportOf(s: HealthSnapshot): string {
  const lines = [
    `Laptop ${s.host}, up ${hrs(s.uptimeSec)}.`,
    `CPU: ${s.cpuPct === null ? 'measuring' : `${s.cpuPct}%`} busy, load ${s.load.map((x) => x.toFixed(2)).join(' / ')} on ${s.cores} cores.`,
    `Memory: ${gb(s.memUsed)} of ${gb(s.memTotal)} used (${s.memTotal ? Math.round(s.memUsed / s.memTotal * 100) : 0}%)${s.swapTotal ? `; swap ${gb(s.swapUsed)} of ${gb(s.swapTotal)}` : ''}.`,
    ...s.disks.map((d) => `Disk ${d.mount}: ${d.pct}% full (${gb(d.size - d.used)} free).`),
    ...(s.temps.length ? [`Temperature: ${Math.max(...s.temps.map((t) => t.c))}°C hottest.`] : []),
    ...(s.battery ? [`Battery: ${s.battery.pct}% (${s.battery.status}).`] : []),
    ...(s.gpu ? [`GPU ${s.gpu.name}: ${s.gpu.util}% busy, ${s.gpu.temp}°C.`] : []),
    `Busiest: ${s.top.slice(0, 3).map((p) => `${p.name} ${p.cpu}%`).join(', ') || 'nothing'}.`,
    ...(s.failed.length ? [`Failed services: ${s.failed.map((u) => u.unit).join(', ')}.`] : []),
    ...(s.containers.length ? [`${s.containers.length} containers running.`] : []),
    ...s.notes.map((n) => `${n.level === 'ok' ? '✓' : n.level === 'bad' ? '✗' : '!'} ${n.text}`)
  ]
  return lines.join('\n')
}

/** The laptop tool of the agents: a question about the laptop is answered from a live reading, not from a model. */
export async function laptopAnswer(question: string): Promise<{ text: string; call: string } | null> {
  if (!ASKS.test(question)) return null
  try { return { text: reportOf(await readLaptopHealth()), call: 'laptop health (live reading of this computer, on Linux, macOS or Windows)' } } catch { return null }
}
