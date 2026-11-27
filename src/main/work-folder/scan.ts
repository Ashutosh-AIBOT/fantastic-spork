import { runMalwareScan } from '../../../security-scanner/core/runner'
import type { ScanVerdict } from './quarantine'

/** The app's malware scanner (targeted mode) on one quarantined folder: clean = it finished with no critical or high finding. */
export async function scanFolder(dir: string): Promise<ScanVerdict> {
  const r = await runMalwareScan({ mode: 'targeted', targetPath: dir })
  if (r.abortedReason) return { clean: false, summary: `scan did not finish: ${r.abortedReason}` }
  const bad = r.counts.critical + r.counts.high
  return { clean: bad === 0, summary: `${r.counts.critical} critical, ${r.counts.high} high, ${r.counts.check} to check (${r.findings.length} findings)` }
}
