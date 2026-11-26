import { cpus, hostname, totalmem } from 'node:os'
import type { HealthSnapshot, LaptopSecurityReport, SecurityPortInfo } from '../../../shared/laptop'
import { findNotes } from '../health'
import type { Run } from './common'

/**
 * One fixed, read-only PowerShell script (no user input is ever put into it) that prints everything as JSON.
 * Each part is wrapped in try so a missing module (e.g. BitLocker without admin) only leaves that part null.
 */
export const WIN_PROBE_SCRIPT = [
  "$ErrorActionPreference='SilentlyContinue'",
  '$o=Get-CimInstance Win32_OperatingSystem',
  '$r=[ordered]@{}',
  '$r.uptimeSec=[int]((Get-Date)-$o.LastBootUpTime).TotalSeconds',
  '$r.memFreeKb=[double]$o.FreePhysicalMemory; $r.memTotalKb=[double]$o.TotalVisibleMemorySize',
  '$r.pageFreeKb=[double]$o.FreeVirtualMemory; $r.pageTotalKb=[double]$o.TotalVirtualMemorySize',
  '$r.cpu=(Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average',
  '$r.disks=@(Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | Select-Object DeviceID,Size,FreeSpace)',
  '$r.battery=@(Get-CimInstance Win32_Battery | Select-Object EstimatedChargeRemaining,BatteryStatus)',
  '$r.procs=@(Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $_.Name -notin @("_Total","Idle") } | Sort-Object PercentProcessorTime -Descending | Select-Object -First 8 Name,IDProcess,PercentProcessorTime,WorkingSetPrivate)',
  '$r.listen=@(Get-NetTCPConnection -State Listen | Select-Object LocalAddress,LocalPort,@{n="Process";e={(Get-Process -Id $_.OwningProcess).ProcessName}})',
  '$r.defender=Get-MpComputerStatus | Select-Object AntivirusEnabled,RealTimeProtectionEnabled,AntivirusSignatureAge',
  '$r.firewall=@(Get-NetFirewallProfile | Select-Object Name,Enabled)',
  'try { $r.secureBoot=Confirm-SecureBootUEFI } catch { $r.secureBoot=$null }',
  'try { $r.bitlocker=[string](Get-BitLockerVolume -MountPoint $env:SystemDrive).ProtectionStatus } catch { $r.bitlocker=$null }',
  '$r | ConvertTo-Json -Depth 4 -Compress'
].join('; ')

type Obj = Record<string, unknown>
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? (v as Obj[]) : v && typeof v === 'object' ? [v as Obj] : [])
const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v ?? 0) || 0)
const BATTERY_STATUS: Record<number, string> = { 1: 'Discharging', 2: 'AC attached', 3: 'Full', 6: 'Charging', 7: 'Charging', 8: 'Charging' }

/** The probe JSON → a health reading in the same shape as on Linux. */
export function windowsHealth(raw: Obj, cores = cpus().length, host = hostname(), total = totalmem()): HealthSnapshot {
  const memTotal = num(raw.memTotalKb) * 1024 || total
  const disks = arr(raw.disks).filter((d) => num(d.Size) > 0).map((d) => {
    const size = num(d.Size); const used = size - num(d.FreeSpace)
    return { mount: String(d.DeviceID ?? '?'), size, used, pct: Math.round((used / size) * 100) }
  })
  const bat = arr(raw.battery)[0]
  const pageTotal = num(raw.pageTotalKb) * 1024 - memTotal
  const base: Omit<HealthSnapshot, 'notes'> = {
    at: Date.now(), host, uptimeSec: num(raw.uptimeSec), cores, load: [0, 0, 0], cpuPct: raw.cpu == null ? null : Math.round(num(raw.cpu)),
    memTotal, memUsed: Math.max(0, memTotal - num(raw.memFreeKb) * 1024),
    swapTotal: Math.max(0, pageTotal), swapUsed: Math.max(0, pageTotal - Math.max(0, num(raw.pageFreeKb) * 1024 - num(raw.memFreeKb) * 1024)),
    disks, temps: [], gpu: null,
    battery: bat ? { pct: num(bat.EstimatedChargeRemaining), status: BATTERY_STATUS[num(bat.BatteryStatus)] ?? 'Unknown' } : null,
    top: arr(raw.procs).map((p) => ({ pid: num(p.IDProcess), name: String(p.Name ?? '').slice(0, 60), cpu: Math.round((num(p.PercentProcessorTime) / cores) * 10) / 10, mem: Math.round((num(p.WorkingSetPrivate) / memTotal) * 1000) / 10 })),
    ports: windowsPorts(raw).map((p) => ({ port: p.port, process: p.process })).slice(0, 40),
    failed: [], containers: [], tools: []
  }
  return { ...base, notes: findNotes(base) }
}

export function windowsPorts(raw: Obj): SecurityPortInfo[] {
  const seen = new Map<string, SecurityPortInfo>()
  for (const l of arr(raw.listen)) {
    const bind = String(l.LocalAddress ?? ''); const port = num(l.LocalPort)
    if (!port || seen.has(`${bind}:${port}`)) continue
    seen.set(`${bind}:${port}`, { protocol: 'tcp', bind, port, process: String(l.Process ?? '?'), exposed: bind === '0.0.0.0' || bind === '::' })
  }
  return [...seen.values()].sort((a, b) => a.port - b.port)
}

/** The probe JSON → Windows security posture: Defender, firewall profiles, Secure Boot, BitLocker, open ports. */
export function windowsSecurity(raw: Obj, repos: LaptopSecurityReport['repos']): LaptopSecurityReport {
  const ports = windowsPorts(raw)
  const exposed = ports.filter((p) => p.exposed)
  const profiles = arr(raw.firewall)
  const off = profiles.filter((p) => p.Enabled !== true && num(p.Enabled) !== 1).map((p) => String(p.Name))
  const fwKnown = profiles.length > 0
  const d = (raw.defender ?? null) as Obj | null
  const findings: LaptopSecurityReport['findings'] = []
  if (!fwKnown) findings.push({ level: 'warn', text: 'Windows Firewall state could not be read.' })
  else findings.push(off.length ? { level: 'bad', text: `Windows Firewall is off for: ${off.join(', ')}.` } : { level: 'ok', text: 'Windows Firewall is on for every profile.' })
  if (d) {
    if (d.RealTimeProtectionEnabled !== true) findings.push({ level: 'bad', text: 'Microsoft Defender real-time protection is OFF.' })
    else findings.push({ level: 'ok', text: 'Microsoft Defender real-time protection is on.' })
    if (num(d.AntivirusSignatureAge) > 3) findings.push({ level: 'warn', text: `Defender signatures are ${num(d.AntivirusSignatureAge)} days old.` })
  } else findings.push({ level: 'warn', text: 'Microsoft Defender status could not be read (another antivirus may be installed).' })
  if (raw.secureBoot === false) findings.push({ level: 'warn', text: 'Secure Boot is off.' })
  else if (raw.secureBoot === true) findings.push({ level: 'ok', text: 'Secure Boot is on.' })
  if (raw.bitlocker === 'Off') findings.push({ level: 'warn', text: 'BitLocker is off on the system drive: a stolen laptop can be read.' })
  else if (raw.bitlocker === 'On') findings.push({ level: 'ok', text: 'BitLocker protects the system drive.' })
  findings.push(exposed.length ? { level: 'warn', text: `${exposed.length} port(s) open to the network: ${exposed.slice(0, 5).map((p) => `${p.port}/${p.process}`).join(', ')}` } : { level: 'ok', text: 'All listening ports are local only.' })
  return {
    at: Date.now(), ports, exposedCount: exposed.length, localOnlyCount: ports.length - exposed.length,
    firewall: { active: fwKnown && off.length === 0, summary: fwKnown ? profiles.map((p) => `${String(p.Name)}: ${p.Enabled === true || num(p.Enabled) === 1 ? 'on' : 'off'}`).join(', ') : 'unknown' },
    sshStatus: ports.some((p) => p.port === 22) ? 'active' : 'inactive', failedServices: [], repos, findings
  }
}

/** Runs the probe once; {} when PowerShell is unavailable or the output is not JSON. */
export async function readWindowsProbe(run: Run): Promise<Obj> {
  const out = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', WIN_PROBE_SCRIPT], 25_000)
  try { const v = JSON.parse(out.trim()) as unknown; return v && typeof v === 'object' ? (v as Obj) : {} } catch { return {} }
}
