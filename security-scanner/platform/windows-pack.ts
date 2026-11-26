import { makeFinding, type Finding } from '../findings'

export function buildDefenderCommand(
  mode: 'mini' | 'full' | 'custom',
  targetPath?: string
): { bin: string; args: string[] } {
  if (mode === 'custom' && targetPath) {
    return { bin: 'MpCmdRun.exe', args: ['-Scan', '-ScanType', '3', '-File', targetPath] }
  }
  return { bin: 'MpCmdRun.exe', args: ['-Scan', '-ScanType', mode === 'full' ? '2' : '1'] }
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!
    if (ch === '"') {
      inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur.trim())
  return out
}

export function parseAutorunscCsv(csv: string): Finding[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) return []
  const headers = splitCsvLine(lines[0]!).map((h) => h.toLowerCase())
  const idxEntry = headers.indexOf('entry')
  const idxSigner = headers.indexOf('signer')
  const idxImage = headers.indexOf('image path')
  const findings: Finding[] = []

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]!)
    const entry = idxEntry >= 0 ? cols[idxEntry] ?? '' : cols[0] ?? ''
    const signer = idxSigner >= 0 ? cols[idxSigner] ?? '' : ''
    const imagePath = idxImage >= 0 ? cols[idxImage] ?? '' : ''
    if (!entry) continue
    if (!signer || /not verified|unsigned/i.test(signer)) {
      findings.push(
        makeFinding({
          tool: 'autorunsc64',
          ruleId: 'autorun-unsigned',
          title: `Unsigned Windows autostart entry: ${entry}`,
          category: 'persistence-autoruns',
          severity: 'check',
          kind: 'unit',
          ref: imagePath || entry,
          evidence: `signer=${signer || 'none'}`
        })
      )
    }
  }
  return findings
}

export function parseHayabusaCsv(csv: string): Finding[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) return []
  const headers = splitCsvLine(lines[0]!).map((h) => h.toLowerCase())
  const idxLevel = headers.indexOf('level')
  const idxTitle = headers.indexOf('ruletitle')
  const idxDetails = headers.indexOf('details')
  const findings: Finding[] = []

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]!)
    const levelRaw = (idxLevel >= 0 ? cols[idxLevel] : cols[1])?.toLowerCase() ?? 'medium'
    const title = (idxTitle >= 0 ? cols[idxTitle] : cols[2]) ?? 'Hayabusa event'
    const details = (idxDetails >= 0 ? cols[idxDetails] : cols[3]) ?? ''
    const severity = levelRaw === 'crit' || levelRaw === 'critical'
      ? 'critical'
      : levelRaw === 'high'
        ? 'high'
        : levelRaw === 'med' || levelRaw === 'medium'
          ? 'medium'
          : 'low'
    findings.push(
      makeFinding({
        tool: 'hayabusa',
        ruleId: `hayabusa-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`,
        title,
        category: 'fileless-memory',
        severity,
        kind: 'system',
        ref: 'windows-evtx',
        evidence: details
      })
    )
  }
  return findings
}

export function parseHollowsHunterJson(jsonText: string): Finding[] {
  const parsed = JSON.parse(jsonText) as {
    scanned?: { suspicious?: Array<{ pid?: number; name?: string; replaced?: number; implanted?: number; hdr_mod?: number }> }
  }
  const findings: Finding[] = []
  for (const proc of parsed.scanned?.suspicious ?? []) {
    const hits = (proc.replaced ?? 0) + (proc.implanted ?? 0) + (proc.hdr_mod ?? 0)
    if (hits > 0) {
      findings.push(
        makeFinding({
          tool: 'hollows-hunter',
          ruleId: 'hollows-hunter-implant',
          title: `HollowsHunter detected in-memory tampering in ${proc.name ?? 'unknown'} (PID ${proc.pid ?? 0})`,
          category: 'fileless-memory',
          severity: 'high',
          kind: 'process',
          ref: `${proc.pid ?? 0}:${proc.name ?? 'unknown'}`,
          evidence: `replaced=${proc.replaced ?? 0}, implanted=${proc.implanted ?? 0}, hdr_mod=${proc.hdr_mod ?? 0}`
        })
      )
    }
  }
  return findings
}
