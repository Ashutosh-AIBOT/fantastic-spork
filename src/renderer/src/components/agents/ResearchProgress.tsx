import React, { useEffect, useState } from 'react'
import { formatIstClock } from '../../../../shared/ist-time'

interface Row { n: number; action: string; startedAt: number; endedAt: number; ok: boolean; note: string }
/** Shown while a Deep or Timeline answer is being researched: every step with its time, and a Stop button. */
export function ResearchProgress({ scope, id }: { scope: string; id: string }): React.JSX.Element | null {
  const [rows, setRows] = useState<Row[]>([]); const [job, setJob] = useState<string | null>(null)
  useEffect(() => window.api?.collections?.onResearchProgress?.((e) => {
    if (e.scope !== scope || e.id !== id) return
    setJob(e.jobId); const s = e.step; if (s) setRows((r) => [...r.filter((x) => x.n !== s.n), s].sort((a, b) => a.n - b.n))
  }), [scope, id])
  if (!job) return null
  return (
    <div data-testid="research-progress" style={{ fontSize: 12, color: 'var(--text-muted)', display: 'grid', gap: 2, marginTop: 6 }}>
      {rows.map((r) => (
        <div key={r.n} data-testid="research-step">{formatIstClock(r.startedAt)} · {r.action.replace(/_/g, ' ')} · {r.ok ? 'done' : 'failed'} · {Math.max(0, r.endedAt - r.startedAt)} ms{r.ok ? '' : ` · ${r.note}`}</div>
      ))}
      <button type="button" className="pa-info-btn" data-testid="research-stop" onClick={() => void window.api.collections.researchCancel(job)}>Stop and use what was found</button>
    </div>
  )
}
