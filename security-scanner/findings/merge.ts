import { mergeKey, severityRank, worse, type Finding } from './schema'

/**
 * Merges reports of the same problem from different tools into one finding: the engines are listed, the worst
 * severity wins, and the category/title of the worst report is kept. Order: worst first.
 */
export function mergeFindings(all: readonly Finding[]): Finding[] {
  const byKey = new Map<string, Finding>()
  for (const f of all) {
    const k = mergeKey(f)
    const cur = byKey.get(k)
    if (!cur) { byKey.set(k, { ...f, engines: [...f.engines] }); continue }
    const lead = severityRank(f.severity) > severityRank(cur.severity) ? f : cur
    byKey.set(k, {
      ...lead,
      id: cur.id,
      engines: [...new Set([...cur.engines, ...f.engines])],
      severity: worse(cur.severity, f.severity),
      evidence: [cur.evidence, f.evidence].filter(Boolean).join('\n---\n').slice(0, 2048)
    })
  }
  return [...byKey.values()].sort((a, b) => severityRank(b.severity) - severityRank(a.severity) || b.engines.length - a.engines.length)
}
