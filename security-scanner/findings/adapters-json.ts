import { makeFinding, type AdapterResult, type Finding, type Severity } from './schema'

/** JSON-output tools. Malformed JSON gives `{ findings: [], error }`, never a throw. */

type Obj = Record<string, unknown>
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object') as Obj[]) : v && typeof v === 'object' ? [v as Obj] : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v))
function parse(text: string, tool: string): { ok: true; v: unknown } | { ok: false; r: AdapterResult } {
  if (!text.trim()) return { ok: true, v: null }
  try { return { ok: true, v: JSON.parse(text) } } catch (e) { return { ok: false, r: { findings: [], error: `${tool}: output is not JSON (${(e as Error).message.slice(0, 80)})` } } }
}
const cvss = (score: string): Severity => { const n = Number(score); return !Number.isFinite(n) || !score ? 'medium' : n >= 9 ? 'critical' : n >= 7 ? 'high' : n >= 4 ? 'medium' : 'low' }
const named = (s: string): Severity => (({ CRITICAL: 'critical', HIGH: 'high', MEDIUM: 'medium', LOW: 'low' }) as Record<string, Severity>)[s.toUpperCase()] ?? 'medium'

/** OSV-Scanner `--format json`. `MAL-` advisories are known-malicious packages → critical. */
export function parseOsv(text: string): AdapterResult {
  const p = parse(text, 'osv-scanner'); if (!p.ok) return p.r
  const findings: Finding[] = []
  for (const r of arr((p.v as Obj | null)?.results)) for (const pkg of arr(r.packages)) {
    const info = (pkg.package ?? {}) as Obj
    const groups = arr(pkg.groups)
    for (const v of arr(pkg.vulnerabilities)) {
      const id = str(v.id)
      const max = str(groups.find((g) => (g.ids as unknown[] | undefined)?.includes(id))?.max_severity)
      findings.push(makeFinding({ tool: 'osv-scanner', ruleId: id, title: `${str(info.name)}@${str(info.version)}: ${str(v.summary) || id}`, category: 'supply-chain', severity: id.startsWith('MAL-') ? 'critical' : cvss(max), kind: 'package', ref: `${str(info.ecosystem)}:${str(info.name)}@${str(info.version)}`, evidence: `${str(((r.source ?? {}) as Obj).path)} ${id}` }))
    }
  }
  return { findings }
}

/** GuardDog `--output-format json`: `results` maps rule → hits (list, text or empty). */
export function parseGuarddog(text: string, packageRef = 'package'): AdapterResult {
  const p = parse(text, 'guarddog'); if (!p.ok) return p.r
  const findings: Finding[] = []
  for (const doc of arr(p.v)) for (const [rule, hit] of Object.entries((doc.results ?? {}) as Obj)) {
    if (!hit || (Array.isArray(hit) && !hit.length) || (typeof hit === 'object' && !Array.isArray(hit) && !Object.keys(hit as Obj).length)) continue
    const ref = str(doc.package) || str(doc.path) || packageRef
    findings.push(makeFinding({ tool: 'guarddog', ruleId: rule, title: `${ref}: ${rule}`, category: 'supply-chain', severity: /install-script|exfiltrat|exec-base64|download-executable|steganography/.test(rule) ? 'high' : 'medium', kind: 'package', ref, evidence: JSON.stringify(hit).slice(0, 800) }))
  }
  return { findings }
}

/** Gitleaks `--report-format json`: the secret itself is never kept, only where it is. */
export function parseGitleaks(text: string): AdapterResult {
  const p = parse(text, 'gitleaks'); if (!p.ok) return p.r
  const findings = arr(p.v).map((l) => makeFinding({
    tool: 'gitleaks', ruleId: str(l.RuleID), title: `${str(l.Description) || str(l.RuleID)} in ${str(l.File)}:${str(l.StartLine)}${l.Commit ? ` (commit ${str(l.Commit).slice(0, 8)})` : ''}`,
    category: 'infostealers', severity: 'high', kind: 'file', ref: str(l.File), evidence: `line ${str(l.StartLine)} rule ${str(l.RuleID)}`
  }))
  return { findings }
}

/** Trivy `--format json`: vulnerabilities, secrets and misconfigurations per target. */
export function parseTrivy(text: string): AdapterResult {
  const p = parse(text, 'trivy'); if (!p.ok) return p.r
  const findings: Finding[] = []
  for (const r of arr((p.v as Obj | null)?.Results)) {
    const target = str(r.Target)
    for (const v of arr(r.Vulnerabilities)) findings.push(makeFinding({ tool: 'trivy', ruleId: str(v.VulnerabilityID), title: `${str(v.PkgName)}@${str(v.InstalledVersion)}: ${str(v.Title) || str(v.VulnerabilityID)}`, category: 'supply-chain', severity: named(str(v.Severity)), kind: 'package', ref: `${str(v.PkgName)}@${str(v.InstalledVersion)}`, evidence: target }))
    for (const s of arr(r.Secrets)) findings.push(makeFinding({ tool: 'trivy', ruleId: str(s.RuleID), title: `${str(s.Title)} in ${target}:${str(s.StartLine)}`, category: 'infostealers', severity: named(str(s.Severity)), kind: 'file', ref: target, evidence: `line ${str(s.StartLine)}` }))
    for (const m of arr(r.Misconfigurations)) findings.push(makeFinding({ tool: 'trivy', ruleId: str(m.ID), title: `${str(m.Title)} (${target})`, category: 'container-escape', severity: named(str(m.Severity)), kind: 'config', ref: target, evidence: str(m.Message).slice(0, 500) }))
  }
  return { findings }
}

/** Microsoft Defender: `Get-MpThreatDetection | ConvertTo-Json` (Resources like `file:_C:\x.exe`). */
export function parseDefender(text: string): AdapterResult {
  const p = parse(text, 'defender'); if (!p.ok) return p.r
  const findings: Finding[] = []
  for (const d of arr(p.v)) {
    const resources = (Array.isArray(d.Resources) ? d.Resources : [d.Resources]).map(str).filter(Boolean)
    const name = str(d.ThreatName) || `ThreatID ${str(d.ThreatID)}`
    for (const r of resources.length ? resources : ['unknown']) {
      const file = /^file:_(.+)$/.exec(r)?.[1]
      findings.push(makeFinding({ tool: 'defender', ruleId: name, title: `Microsoft Defender: ${name}${d.ActionSuccess === true ? ' (removed)' : ''}`, category: 'infostealers', severity: d.ActionSuccess === true ? 'medium' : 'high', kind: file ? 'file' : 'system', ref: file ?? r, evidence: `${str(d.InitialDetectionTime)} ${str(d.ProcessName)}`.trim() }))
    }
  }
  return { findings }
}
