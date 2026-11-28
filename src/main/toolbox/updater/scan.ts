import { runMalwareScan } from '../../../../security-scanner/core/runner'

/**
 * The app's malware scanner on a downloaded folder. Findings from the secret finder (gitleaks) are counted but do not block: a public code repo
 * has example keys in its tests and docs. Anything else at HIGH or CRITICAL (hidden code, bad indicators, droppers) blocks.
 */
export async function scanDownload(dir: string): Promise<{ obfuscation: boolean; ioc: boolean; summary: string }> {
  const r = await runMalwareScan({ mode: 'targeted', targetPath: dir })
  if (r.abortedReason) return { obfuscation: true, ioc: false, summary: `scan did not finish: ${r.abortedReason}` }
  const high = r.findings.filter((f) => f.level === 'HIGH' || f.level === 'CRITICAL')
  const secrets = high.filter((f) => f.tool === 'gitleaks').length; const bad = high.filter((f) => f.tool !== 'gitleaks')
  return { obfuscation: bad.length > 0, ioc: bad.some((f) => /ioc|indicator|c2|botnet/i.test(`${f.categoryId} ${f.summary}`)), summary: `${bad.length} blocking finding(s)${bad[0] ? `, first: ${bad[0].path} (${bad[0].categoryTitle})` : ''}; ${secrets} example-secret finding(s) in tests or docs (not blocking)` }
}
