import { createHash } from 'node:crypto'
import { classifyFindingCategory } from '../core/taxonomy'
import { makeFinding, type AdapterResult, type Finding } from './schema'

/** Text-output tools. Every parser is pure and total: odd lines are skipped, never thrown on. */

const lines = (s: string): string[] => s.split(/\r?\n/)

/**
 * A no-path line's target: its start plus a hash of the whole line, so the id changes whenever any part changes
 * (e.g. a new item joins "N item(s) in /etc/xdg/autostart … : a b c") and an allowlisted line never hides a new item.
 */
const systemRef = (text: string): string => {
  const t = text.replace(/\s+/g, ' ').trim()
  return `polinrider:${t.slice(0, 120)}#${createHash('sha256').update(t).digest('hex').slice(0, 12)}`
}

/**
 * PolinRider report lines: `[HIGH]  /repo (branch X): file has hidden malware code` (a branch),
 * `[HIGH]  /path: message` (a file or repo), or `[HIGH]  message` (no path: a process or the system).
 */
export function parsePolinrider(out: string): AdapterResult {
  const findings: Finding[] = []
  for (const l of lines(out)) {
    const m = /^\[(HIGH|CHECK|LOGIN)\]\s+(.*)$/.exec(l.trim())
    if (!m) continue
    const level = m[1]!; const text = m[2]!
    const severity = level === 'HIGH' ? 'high' : level === 'LOGIN' ? 'info' : 'check'
    const base = { tool: 'polinrider', ruleId: `polinrider:${level.toLowerCase()}`, category: classifyFindingCategory(text).id, severity, evidence: l.trim() } as const
    const branch = /^((?:\/|[A-Za-z]:\\)[^(]+?) \(branch ([^)]+)\):\s+(.*)$/.exec(text)
    const path = /^((?:\/|[A-Za-z]:\\)[^:]+):\s+(.*)$/.exec(text)
    if (branch) {
      const file = /^(\S+) /.exec(branch[3]!)?.[1] ?? ''
      findings.push(makeFinding({ ...base, title: `${branch[2]}: ${branch[3]}`, kind: 'branch', ref: `${branch[1]}@${branch[2]}:${file}` }))
    } else if (path) {
      findings.push(makeFinding({ ...base, title: path[2]!, kind: 'file', ref: path[1]! }))
    } else {
      findings.push(makeFinding({ ...base, title: text.slice(0, 300), kind: 'system', ref: systemRef(text) }))
    }
  }
  return { findings }
}

/** ClamAV: `/path: Signature.Name FOUND`. */
export function parseClamav(out: string): AdapterResult {
  const findings: Finding[] = []
  for (const l of lines(out)) {
    const m = /^(.+): (\S+) FOUND$/.exec(l.trim())
    if (m) findings.push(makeFinding({ tool: 'clamav', ruleId: m[2]!, title: `ClamAV signature ${m[2]}`, category: classifyFindingCategory(m[2]!).id, severity: /PUA\./.test(m[2]!) ? 'medium' : 'high', kind: 'file', ref: m[1]!, evidence: l.trim() }))
  }
  return { findings }
}

/** YARA: `RuleName [meta] /path` (meta optional; `severity="…"` in meta is honoured). */
export function parseYara(out: string): AdapterResult {
  const findings: Finding[] = []
  for (const l of lines(out)) {
    const m = /^([A-Za-z_][\w]*)\s+(?:\[(.*?)\]\s+)?(\S.*)$/.exec(l.trim())
    if (!m || !/[\\/]/.test(m[3]!)) continue
    const sevMeta = /severity="?(critical|high|medium|low)"?/i.exec(m[2] ?? '')?.[1]?.toLowerCase() as 'critical' | 'high' | 'medium' | 'low' | undefined
    findings.push(makeFinding({ tool: 'yara', ruleId: m[1]!, title: `YARA rule ${m[1]}`, category: classifyFindingCategory(m[1]!).id, severity: sevMeta ?? 'high', kind: 'file', ref: m[3]!, evidence: l.trim() }))
  }
  return { findings }
}

/** rkhunter `--sk --rwo`: `Warning: …` lines, with indented detail lines after them. */
export function parseRkhunter(out: string): AdapterResult {
  const findings: Finding[] = []
  let cur: { text: string; detail: string[] } | null = null
  const flush = (): void => {
    if (!cur) return
    const file = /File: (\S+)/.exec(cur.detail.join(' '))?.[1] ?? /(\/[\w./-]+)/.exec(cur.text)?.[1]
    findings.push(makeFinding({ tool: 'rkhunter', ruleId: `rkhunter:${cur.text.slice(0, 60)}`, title: cur.text, category: 'rootkits', severity: /rootkit|hidden/i.test(cur.text) ? 'high' : 'check', kind: file ? 'file' : 'system', ref: file ?? cur.text.slice(0, 200), evidence: [cur.text, ...cur.detail].join('\n') }))
    cur = null
  }
  for (const l of lines(out)) {
    const w = /^Warning:\s*(.*)$/.exec(l.trim())
    if (w) { flush(); cur = { text: w[1]!, detail: [] } } else if (cur && /^\s+\S/.test(l)) cur.detail.push(l.trim()); else flush()
  }
  flush()
  return { findings }
}

/** chkrootkit: lines ending in `INFECTED` (and `Warning: … INFECTED`). */
export function parseChkrootkit(out: string): AdapterResult {
  const findings: Finding[] = []
  for (const l of lines(out)) {
    if (!/INFECTED\s*$/.test(l)) continue
    const check = /Checking `([^']+)'/.exec(l)?.[1] ?? /Searching for (.+?)\.\.\./.exec(l)?.[1] ?? 'chkrootkit'
    const file = /(\/[\w./-]+)\s+INFECTED/.exec(l)?.[1]
    findings.push(makeFinding({ tool: 'chkrootkit', ruleId: `chkrootkit:${check}`, title: `chkrootkit: ${check} INFECTED`, category: 'rootkits', severity: 'high', kind: file ? 'file' : 'system', ref: file ?? check, evidence: l.trim() }))
  }
  return { findings }
}

/** Lynis report (`/var/log/lynis-report.dat`): `warning[]=TEST-ID|text|details|solution|`. */
export function parseLynis(report: string): AdapterResult {
  const findings: Finding[] = []
  for (const l of lines(report)) {
    const m = /^warning\[\]=([A-Z]+-\d+)\|([^|]*)\|/.exec(l.trim())
    if (!m) continue
    const cat = /^(FIRE|NETW|DNS|NAME)/.test(m[1]!) ? 'network-dns' : /^(KRNL|BOOT|PKGS|MALW)/.test(m[1]!) ? 'rootkits' : 'persistence'
    findings.push(makeFinding({ tool: 'lynis', ruleId: m[1]!, title: m[2]!, category: cat, severity: 'medium', kind: 'system', ref: `lynis:${m[1]}`, evidence: l.trim() }))
  }
  return { findings }
}

/** `pacman -Qkk`: `warning: pkg: /path (SHA256 checksum mismatch)`; mtime/permission drift is low, content changes high. */
export function parsePacmanQkk(out: string): AdapterResult {
  const findings: Finding[] = []
  for (const l of lines(out)) {
    const m = /^warning: ([^:]+): (\/\S.*?) \(([^)]+)\)$/.exec(l.trim())
    if (!m) continue
    const why = m[3]!
    const sev = /checksum|SHA256|MD5/i.test(why) ? 'high' : /Size mismatch|Symlink path mismatch/i.test(why) ? 'medium' : 'low'
    findings.push(makeFinding({ tool: 'pacman -Qkk', ruleId: `pacman:${why}`, title: `${m[1]}: ${why}`, category: 'rootkits', severity: sev, kind: 'file', ref: m[2]!, evidence: l.trim() }))
  }
  return { findings }
}
