import { execFile } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { cpus, hostname } from 'node:os'
import { promisify } from 'node:util'
import type { HealthSnapshot } from '../../shared/laptop'

const run = promisify(execFile)
/** Runs one program (never a shell) and returns its output, or '' when it is missing, fails or is slow. */
export async function out(cmd: string, args: string[] = [], ms = 4000, env?: NodeJS.ProcessEnv): Promise<string> {
  try { return (await run(cmd, args, { timeout: ms, maxBuffer: 4_000_000, ...(env ? { env } : {}) })).stdout } catch (e) { return typeof (e as { stdout?: unknown }).stdout === 'string' ? (e as { stdout: string }).stdout : '' }
}
const read = (p: string): string => { try { return readFileSync(p, 'utf8') } catch { return '' } }

/** Linux tools worth having for the health of a laptop (found with PATH, never run for their effect). */
export const HEALTH_TOOLS: ReadonlyArray<[string, string]> = [['htop', 'processes'], ['btop', 'processes and graphs'], ['sensors', 'temperatures and fans'], ['smartctl', 'disk health (SMART)'], ['nvidia-smi', 'NVIDIA graphics card'], ['iostat', 'disk speed'], ['ss', 'open ports'], ['systemctl', 'services'], ['docker', 'containers'], ['upower', 'battery'], ['free', 'memory'], ['df', 'disk space'], ['lsblk', 'disks'], ['journalctl', 'system log']]

let lastCpu: { idle: number; total: number } | null = null
function cpuPct(): number | null {
  const line = read('/proc/stat').split('\n')[0]?.split(/\s+/).slice(1).map(Number); if (!line || line.length < 5) return null
  const idle = (line[3] ?? 0) + (line[4] ?? 0); const total = line.reduce((a, b) => a + b, 0)
  const prev = lastCpu; lastCpu = { idle, total }
  if (!prev || total === prev.total) return null
  return Math.max(0, Math.min(100, Math.round((1 - (idle - prev.idle) / (total - prev.total)) * 100)))
}
const meminfo = (): Record<string, number> => Object.fromEntries(read('/proc/meminfo').split('\n').map((l) => l.match(/^(\w+):\s+(\d+)/)).filter((m): m is RegExpMatchArray => !!m).map((m) => [m[1]!, Number(m[2]) * 1024]))
function temps(): HealthSnapshot['temps'] {
  const res: HealthSnapshot['temps'] = []
  try { for (const d of readdirSync('/sys/class/hwmon')) { const name = read(`/sys/class/hwmon/${d}/name`).trim(); for (const f of readdirSync(`/sys/class/hwmon/${d}`)) if (/^temp\d+_input$/.test(f)) { const c = Number(read(`/sys/class/hwmon/${d}/${f}`)) / 1000; const label = read(`/sys/class/hwmon/${d}/${f.replace('_input', '_label')}`).trim(); if (c > 0 && c < 150) res.push({ label: label ? `${name} ${label}` : name, c: Math.round(c) }) } } } catch { /* no sensors */ }
  return res.slice(0, 12)
}
function battery(): HealthSnapshot['battery'] {
  try { for (const d of readdirSync('/sys/class/power_supply')) if (/^BAT/.test(d)) return { pct: Number(read(`/sys/class/power_supply/${d}/capacity`)), status: read(`/sys/class/power_supply/${d}/status`).trim() || 'Unknown' } } catch { /* none */ }
  return null
}
export const parseDf = (text: string): HealthSnapshot['disks'] => text.split('\n').slice(1).map((l) => l.trim().split(/\s+/)).filter((c) => c.length >= 6 && /^\/dev\//.test(c[0]!) && !/^\/(snap|boot\/efi)/.test(c[5]!)).map((c) => ({ mount: c.slice(5).join(' '), size: Number(c[1]) * 1024, used: Number(c[2]) * 1024, pct: Number(c[4]!.replace('%', '')) }))
export const parsePs = (text: string): HealthSnapshot['top'] => text.split('\n').slice(1).map((l) => l.trim().match(/^(\d+)\s+([\d.]+)\s+([\d.]+)\s+(.+)$/)).filter((m): m is RegExpMatchArray => !!m).map((m) => ({ pid: Number(m[1]), cpu: Number(m[2]), mem: Number(m[3]), name: m[4]!.slice(0, 60) }))
export const parsePorts = (text: string): HealthSnapshot['ports'] => { const seen = new Map<number, string>(); for (const l of text.split('\n')) { const m = l.match(/(?:127\.0\.0\.1|0\.0\.0\.0|\[::1?\]|\*):(\d+)\s.*users:\(\("([^"]+)"/); if (m && !seen.has(Number(m[1]))) seen.set(Number(m[1]), m[2]!) } return [...seen].map(([port, process]) => ({ port, process })).sort((a, b) => a.port - b.port) }

export function findNotes(s: Omit<HealthSnapshot, 'notes'>): HealthSnapshot['notes'] {
  const n: HealthSnapshot['notes'] = []; const gb = (b: number): string => `${(b / 1e9).toFixed(1)} GB`
  for (const d of s.disks) if (d.pct >= 90) n.push({ level: 'bad', text: `Disk ${d.mount} is ${d.pct}% full (${gb(d.size - d.used)} free).` }); else if (d.pct >= 80) n.push({ level: 'warn', text: `Disk ${d.mount} is ${d.pct}% full.` })
  if (s.memTotal && s.memUsed / s.memTotal > 0.9) n.push({ level: 'bad', text: `Memory is ${Math.round(s.memUsed / s.memTotal * 100)}% used.` }); else if (s.memTotal && s.memUsed / s.memTotal > 0.8) n.push({ level: 'warn', text: `Memory is ${Math.round(s.memUsed / s.memTotal * 100)}% used.` })
  if (s.swapTotal && s.swapUsed / s.swapTotal > 0.5) n.push({ level: 'warn', text: `Swap is ${Math.round(s.swapUsed / s.swapTotal * 100)}% used: the laptop is short of memory.` })
  if (s.load[0] > s.cores * 1.5) n.push({ level: 'warn', text: `Load ${s.load[0].toFixed(1)} is high for ${s.cores} cores.` })
  const hot = s.temps.filter((t) => t.c >= 90); if (hot.length) n.push({ level: 'bad', text: `Very hot: ${hot.map((t) => `${t.label} ${t.c}°C`).join(', ')}.` }); else if (s.temps.some((t) => t.c >= 80)) n.push({ level: 'warn', text: `Running warm (${Math.max(...s.temps.map((t) => t.c))}°C).` })
  if (s.battery && s.battery.pct <= 15 && s.battery.status !== 'Charging') n.push({ level: 'warn', text: `Battery is at ${s.battery.pct}% and not charging.` })
  if (s.failed.length) n.push({ level: 'warn', text: `${s.failed.length} service${s.failed.length === 1 ? '' : 's'} failed: ${s.failed.slice(0, 4).map((u) => u.unit).join(', ')}.` })
  if (s.top[0] && s.top[0].cpu >= 80) n.push({ level: 'warn', text: `${s.top[0].name} uses ${s.top[0].cpu}% of a core.` })
  return n.length ? n : [{ level: 'ok', text: 'Nothing needs attention.' }]
}

/** A live reading of this laptop: from /proc, /sys and a few read-only Linux tools that are present. Tools that are missing are simply left out. */
export async function readHealth(): Promise<HealthSnapshot> {
  const m = meminfo(); const lo = read('/proc/loadavg').split(' ').map(Number)
  const [df, ps, ss, failedSys, failedUser, docker, gpu] = await Promise.all([
    out('df', ['-kP']), out('ps', ['-eo', 'pid,pcpu,pmem,comm', '--sort=-pcpu']), out('ss', ['-ltnpH']),
    out('systemctl', ['--failed', '--no-legend', '--plain']), out('systemctl', ['--user', '--failed', '--no-legend', '--plain']),
    out('docker', ['ps', '--format', '{{.Names}}|{{.Image}}|{{.Status}}']),
    out('nvidia-smi', ['--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu', '--format=csv,noheader,nounits'])
  ])
  const g = gpu.trim().split(',').map((x) => x.trim())
  const base: Omit<HealthSnapshot, 'notes'> = {
    at: Date.now(), host: hostname(), uptimeSec: Math.round(Number(read('/proc/uptime').split(' ')[0])), cores: cpus().length, load: [lo[0] ?? 0, lo[1] ?? 0, lo[2] ?? 0], cpuPct: cpuPct(),
    memTotal: m.MemTotal ?? 0, memUsed: (m.MemTotal ?? 0) - (m.MemAvailable ?? 0), swapTotal: m.SwapTotal ?? 0, swapUsed: (m.SwapTotal ?? 0) - (m.SwapFree ?? 0),
    disks: parseDf(df), temps: temps(), battery: battery(), gpu: g.length === 5 ? { name: g[0]!, util: Number(g[1]), memUsed: Number(g[2]) * 1048576, memTotal: Number(g[3]) * 1048576, temp: Number(g[4]) } : null,
    top: parsePs(ps).slice(0, 8), ports: parsePorts(ss).slice(0, 40),
    failed: [...failedSys.split('\n').filter(Boolean).map((l) => ({ unit: l.trim().split(/\s+/)[0]!, scope: 'system' as const })), ...failedUser.split('\n').filter(Boolean).map((l) => ({ unit: l.trim().split(/\s+/)[0]!, scope: 'user' as const }))],
    containers: docker.split('\n').filter(Boolean).map((l) => { const [name = '', image = '', status = ''] = l.split('|'); return { name, image, status } }),
    tools: await Promise.all(HEALTH_TOOLS.map(async ([name, use]) => ({ name, use, found: await onPath(name) })))
  }
  return { ...base, notes: findNotes(base) }
}
export async function onPath(bin: string): Promise<boolean> {
  for (const d of (process.env.PATH ?? '').split(':')) if (d && existsSync(`${d}/${bin}`)) return true
  for (const d of ['/usr/sbin', '/sbin', '/usr/local/bin']) if (existsSync(`${d}/${bin}`)) return true
  return false
}
