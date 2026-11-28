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
      <div data-testid="morning-verdict-headline" style={{ fontWeight: 700, color: v.allGood ? 'var(--success)' : 'var(--warning)' }}>{v.allGood ? '✓ ' : '⚠ '}{v.headline}</div>
      <div style={{ color: 'var(--text-muted)' }}>{v.vaultSummary} · {v.activitySummary} · {v.cleanupSummary}</div>
      {trend.length > 1 ? (
        <div data-testid="morning-trend" aria-label={`Findings over the last ${trend.length} mornings`} style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 24 }}>
          {trend.map((p) => (
            <span key={p.date} title={`${p.date}: ${p.findingsCount} finding(s), ${p.syncedRepos} repo(s) synced${p.vaultOk ? '' : ', vault failed'}`}
              style={{ width: 5, height: Math.max(2, Math.round((p.findingsCount / max) * 24)), borderRadius: 1, background: p.findingsCount > 0 || !p.vaultOk ? 'var(--danger)' : 'var(--success)' }} />
          ))}
        </div>
      ) : null}
    </div>
  )
}
