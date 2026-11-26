import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findGitRepos } from '../../../src/main/laptop/platform/common'
import { darwinSecurityReport, parseLsofListen, parsePmset, parseSwap, parseVmStat, readHealthDarwin } from '../../../src/main/laptop/platform/darwin'
import { WIN_PROBE_SCRIPT, windowsHealth, windowsSecurity } from '../../../src/main/laptop/platform/win32'

const VM_STAT = `Mach Virtual Memory Statistics: (page size of 16384 bytes)
Pages free:                               10000.
Pages active:                            300000.
Pages inactive:                           50000.
Pages speculative:                         5000.
Pages wired down:                         90000.`
const LSOF = `COMMAND     PID USER   FD   TYPE             DEVICE SIZE/OFF NODE NAME
rapportd    512 me      9u  IPv4 0x1234      0t0  TCP *:49152 (LISTEN)
node       9001 me     23u  IPv4 0x5678      0t0  TCP 127.0.0.1:3000 (LISTEN)
node       9001 me     24u  IPv6 0x5679      0t0  TCP [::1]:3000 (LISTEN)
sshd        100 root    3u  IPv4 0x9999      0t0  TCP *:22 (LISTEN)`

describe('macOS probe', () => {
  it('parses vm_stat, swap, battery and listening sockets', () => {
    expect(parseVmStat(VM_STAT, 16e9).used).toBe(16e9 - 65000 * 16384)
    expect(parseSwap('vm.swapusage: total = 2048.00M  used = 512.50M  free = 1535.50M  (encrypted)')).toEqual({ total: 2048 * 1048576, used: 512.5 * 1048576 })
    expect(parsePmset("Now drawing from 'Battery Power'\n -InternalBattery-0 (id=1)\t83%; discharging; 4:12 remaining present: true")).toEqual({ pct: 83, status: 'Discharging' })
    expect(parsePmset("Now drawing from 'AC Power'")).toBeNull()
    expect(parseLsofListen(LSOF).map((p) => [p.port, p.bind, p.process, p.exposed])).toEqual([[22, '*', 'sshd', true], [3000, '127.0.0.1', 'node', false], [3000, '[::1]', 'node', false], [49152, '*', 'rapportd', true]])
  })

  it('reads a health snapshot from fixed commands only', async () => {
    const calls: string[] = []
    const answers: Record<string, string> = {
      'df -kP': 'Filesystem 1024-blocks Used Available Capacity Mounted on\n/dev/disk3s1s1 488245288 400000000 88245288 82% /\n/dev/disk3s5 488245288 300000000 1 70% /System/Volumes/Data\n/dev/disk3s6 488245288 1 1 1% /System/Volumes/VM',
      'ps -Aceo pid,pcpu,pmem,comm -r': '  PID  %CPU %MEM COMM\n 777  91.0  4.2 WindowServer\n 1 0.1 0.1 launchd',
      vm_stat: VM_STAT, 'sysctl vm.swapusage': 'vm.swapusage: total = 0.00M  used = 0.00M  free = 0.00M', 'pmset -g batt': " -InternalBattery-0 (id=1)\t9%; discharging; 0:20 remaining", 'lsof -nP -iTCP -sTCP:LISTEN': LSOF
    }
    const h = await readHealthDarwin(async (cmd, args) => { const k = [cmd, ...args].join(' '); calls.push(k); return answers[k] ?? '' })
    expect(calls.sort()).toEqual(Object.keys(answers).sort())
    expect(h.disks.map((d) => d.mount)).toEqual(['/', '/System/Volumes/Data'])
    expect(h.top[0]).toMatchObject({ name: 'WindowServer', cpu: 91 })
    expect(h.battery).toEqual({ pct: 9, status: 'Discharging' })
    expect(h.notes.map((n) => n.text)).toEqual(expect.arrayContaining(['Battery is at 9% and not charging.', 'WindowServer uses 91% of a core.']))
  })

  it('reports firewall, FileVault, SIP and Gatekeeper in plain words', () => {
    const good = darwinSecurityReport({ fw: 'Firewall is enabled. (State = 1)', fv: 'FileVault is On.', sip: 'System Integrity Protection status: enabled.', gk: 'assessments enabled', lsof: LSOF }, [])
    expect(good.firewall.active).toBe(true)
    expect(good.exposedCount).toBe(2)
    expect(good.sshStatus).toBe('active')
    expect(good.findings.filter((f) => f.level === 'bad')).toEqual([])
    const bad = darwinSecurityReport({ fw: 'Firewall is disabled. (State = 0)', fv: 'FileVault is Off.', sip: 'System Integrity Protection status: disabled.', gk: 'assessments disabled', lsof: '' }, [])
    expect(bad.findings.filter((f) => f.level === 'bad')).toHaveLength(4)
    expect(darwinSecurityReport({ fw: '', fv: '', sip: '', gk: '', lsof: '' }, []).findings).toEqual([{ level: 'ok', text: 'All listening ports are local only.' }])
  })
})

const WIN = {
  uptimeSec: 86400, memFreeKb: 4_000_000, memTotalKb: 16_000_000, pageFreeKb: 10_000_000, pageTotalKb: 20_000_000, cpu: 37,
  disks: [{ DeviceID: 'C:', Size: 500e9, FreeSpace: 25e9 }, { DeviceID: 'D:', Size: 1e12, FreeSpace: 800e9 }],
  battery: { EstimatedChargeRemaining: 64, BatteryStatus: 2 },
  procs: [{ Name: 'chrome', IDProcess: 4242, PercentProcessorTime: 160, WorkingSetPrivate: 1.6e9 }],
  listen: [{ LocalAddress: '0.0.0.0', LocalPort: 445, Process: 'System' }, { LocalAddress: '127.0.0.1', LocalPort: 47321, Process: 'Cosmic' }, { LocalAddress: '0.0.0.0', LocalPort: 445, Process: 'System' }],
  defender: { AntivirusEnabled: true, RealTimeProtectionEnabled: true, AntivirusSignatureAge: 1 },
  firewall: [{ Name: 'Domain', Enabled: true }, { Name: 'Private', Enabled: true }, { Name: 'Public', Enabled: true }],
  secureBoot: true, bitlocker: 'On'
}

describe('Windows probe', () => {
  it('is one fixed read-only script', () => {
    expect(WIN_PROBE_SCRIPT).toContain('ConvertTo-Json')
    expect(WIN_PROBE_SCRIPT).not.toMatch(/Remove-|Set-|Stop-|Invoke-WebRequest|iex|Start-Process/i)
  })

  it('turns the probe JSON into the same health snapshot as Linux', () => {
    const h = windowsHealth(WIN, 8, 'desk', 16e9)
    expect(h).toMatchObject({ host: 'desk', uptimeSec: 86400, cpuPct: 37, memTotal: 16_000_000 * 1024, memUsed: 12_000_000 * 1024 })
    expect(h.disks).toEqual([{ mount: 'C:', size: 500e9, used: 475e9, pct: 95 }, { mount: 'D:', size: 1e12, used: 200e9, pct: 20 }])
    expect(h.battery).toEqual({ pct: 64, status: 'AC attached' })
    expect(h.top[0]).toMatchObject({ name: 'chrome', pid: 4242, cpu: 20 })
    expect(h.ports).toEqual([{ port: 445, process: 'System' }, { port: 47321, process: 'Cosmic' }])
    expect(h.notes[0]).toEqual({ level: 'bad', text: 'Disk C: is 95% full (25.0 GB free).' })
  })

  it('reports Defender, firewall, Secure Boot and BitLocker; warns about what is off', () => {
    const ok = windowsSecurity(WIN, [])
    expect(ok.firewall).toEqual({ active: true, summary: 'Domain: on, Private: on, Public: on' })
    expect(ok.findings.filter((f) => f.level !== 'ok').map((f) => f.text)).toEqual(['1 port(s) open to the network: 445/System'])
    const bad = windowsSecurity({ ...WIN, defender: { RealTimeProtectionEnabled: false, AntivirusSignatureAge: 9 }, firewall: [{ Name: 'Public', Enabled: false }], secureBoot: false, bitlocker: 'Off' }, [])
    expect(bad.firewall.active).toBe(false)
    expect(bad.findings.map((f) => f.text)).toEqual(expect.arrayContaining(['Windows Firewall is off for: Public.', 'Microsoft Defender real-time protection is OFF.', 'Defender signatures are 9 days old.', 'Secure Boot is off.']))
    expect(windowsSecurity({}, []).findings.map((f) => f.level)).toEqual(['warn', 'warn', 'ok'])
  })
})

describe('git repos without Unix find (Windows)', () => {
  it('finds repos to the given depth and skips node_modules and hidden folders', () => {
    const root = mkdtempSync(join(tmpdir(), 'find-git-'))
    for (const d of ['a/.git', 'b/c/.git', 'b/node_modules/x/.git', '.hidden/y/.git', 'd/e/f/g/h/.git']) mkdirSync(join(root, d), { recursive: true })
    expect(findGitRepos(root, 4).map((p) => p.slice(root.length + 1)).sort()).toEqual(['a', join('b', 'c')])
    rmSync(root, { recursive: true, force: true })
  })
})
