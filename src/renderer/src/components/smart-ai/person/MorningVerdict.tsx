import React from 'react'
import type { MorningRoutineReport } from '../../../../../shared/laptop-routine'

/** Morning Report v2: the verdict line, its parts, and a 30-day bar trend of findings (red bar = a morning that needed you). */
export function MorningVerdict({ report }: { report: MorningRoutineReport }): React.JSX.Element | null {
  const v = report.verdict
  if (!v) return null
  const trend = report.trend ?? []
  const max = Math.max(1, ...trend.map((p) => p.findingsCount))
  return (
    <div data-testid="morning-verdict" style={{ display: 'grid', gap: 4 }}>
      <div data-testid="morning-verdict-headline" className={[(v.allGood ? 'u-ok' : 'u-warn')].filter(Boolean).join(' ')} style={{ fontWeight: 700 }}>{v.allGood ? '✓ ' : '⚠ '}{v.headline}</div>
      <div className="u-muted">{v.vaultSummary} · {v.activitySummary} · {v.cleanupSummary}</div>
      {trend.length > 1 ? (
        <div data-testid="morning-trend" aria-label={`Findings over the last ${trend.length} mornings`} style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 24 }}>
          {trend.map((p) => (
            <span key={p.date} title={`${p.date}: ${p.findingsCount} finding(s), ${p.syncedRepos} repo(s) synced${p.vaultOk ? '' : ', vault failed'}`}
              className={[(p.findingsCount > 0 || !p.vaultOk ? 'u-bg-bad' : 'u-bg-ok')].filter(Boolean).join(' ')} style={{ width: 5, height: Math.max(2, Math.round((p.findingsCount / max) * 24)), borderRadius: 1 }} />
          ))}
        </div>
      ) : null}
    </div>
  )
}
