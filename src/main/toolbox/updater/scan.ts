import { runMalwareScan } from '../../../../security-scanner/core/runner'

type Finding = { level?: string; tool?: string; path?: string; categoryId?: string; categoryTitle?: string; summary?: string }
type Run = (o: { mode: 'targeted'; targetPath: string }) => Promise<{ abortedReason?: string; findings: Finding[] }>

/**
 * The app's malware scanner on a downloaded folder. Only findings about files inside that folder count: findings about this computer (a running
 * process, for example the Hermes backend) are listed but never block a download, and example secrets (gitleaks) in tests or docs are counted but do not
 * block either. Anything else inside the folder at HIGH or CRITICAL (hidden code, bad indicators, droppers) blocks.
 */
export async function scanDownload(dir: string, run: Run = runMalwareScan as unknown as Run): Promise<{ obfuscation: boolean; ioc: boolean; summary: string }> {
  const r = await run({ mode: 'targeted', targetPath: dir })
  if (r.abortedReason) return { obfuscation: true, ioc: false, summary: `scan did not finish: ${r.abortedReason}` }
  const high = r.findings.filter((f) => f.level === 'HIGH' || f.level === 'CRITICAL')
  const inside = (f: Finding): boolean => typeof f.path === 'string' && (f.path === dir || f.path.startsWith(`${dir}/`) || !f.path.startsWith('/'))
  const secrets = high.filter((f) => f.tool === 'gitleaks').length; const host = high.filter((f) => !inside(f)).length
  const bad = high.filter((f) => f.tool !== 'gitleaks' && inside(f))
  return { obfuscation: bad.length > 0, ioc: bad.some((f) => /ioc|indicator|c2|botnet/i.test(`${f.categoryId} ${f.summary}`)), summary: `${bad.length} blocking finding(s) in the download${bad[0] ? `, first: ${bad[0].path} · ${bad[0].categoryTitle}: ${String(bad[0].summary).slice(0, 160)}` : ''}; ${secrets} example-secret finding(s) in tests or docs and ${host} about this computer (neither blocks)` }
}
