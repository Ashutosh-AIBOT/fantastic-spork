import React, { useEffect, useState } from 'react'
import { MorningVerdict } from './MorningVerdict'
import type { MorningRoutineReport, MorningTimerStatus } from '../../../../../shared/laptop'
import { card, muted } from './ui'

export function MorningRoutineBanner(): React.JSX.Element {
  const [timer, setTimer] = useState<MorningTimerStatus | null>(null)
  const [report, setReport] = useState<MorningRoutineReport | null>(null)
  const [busy, setBusy] = useState(false)
  const [acked, setAcked] = useState(false)
  const [approvalMsg, setApprovalMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    const col = window.api?.collections
    if (typeof col?.laptopMorningTimerStatus === 'function') {
      void col.laptopMorningTimerStatus().then((t) => { if (t.ok) setTimer(t.value) })
    }
    if (typeof col?.laptopMorningReport === 'function') {
      void col.laptopMorningReport().then((r) => { if (r.ok) setReport(r.value) })
    }
  }, [])

  const runNow = async (): Promise<void> => {
    const fn = window.api?.collections?.laptopMorningRun
    if (typeof fn !== 'function') return
    setBusy(true); setErr(null); setAcked(false); setApprovalMsg(null)
    try {
      const res = await fn({ force: true })
      if (res.ok) setReport(res.value)
      else setErr(res.error)
    } finally { setBusy(false) }
  }

  const installTimer = async (): Promise<void> => {
    const fn = window.api?.collections?.laptopMorningTimerInstall
    if (typeof fn !== 'function') return
    setBusy(true); setErr(null)
    try {
      const res = await fn()
      if (res.ok) setTimer(res.value)
      else setErr(res.error)
    } finally { setBusy(false) }
  }

  const approveSampleCleanup = async (): Promise<void> => {
    const fn = window.api?.collections?.laptopBackupCleanupExecute
    if (typeof fn !== 'function' || !report?.cleanupProposal.sampleSafeRepos.length) return
    setBusy(true); setErr(null)
    try {
      const res = await fn({ approvedRepoPaths: report.cleanupProposal.sampleSafeRepos.map((r) => r.path), approvedTargetIds: [] })
      if (res.ok) { setApprovalMsg(`Cleaned ${res.value.deletedRepos.length} approved repo(s).`); setAcked(true) }
      else setErr(res.error)
    } finally { setBusy(false) }
  }

  return (
    <section data-testid="morning-routine-banner" style={{ ...card, display: 'grid', gap: 8, borderColor: 'rgba(56,189,248,0.35)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <strong style={{ fontSize: 13.5 }}>⏰ 07:00 Morning Routine & Timer</strong>
          <div style={{ color: muted, fontSize: 12 }}>
            {timer ? `Timer: ${timer.installed ? (timer.enabled ? 'Installed & Enabled' : 'Installed (disabled)') : 'Not installed'} · ${timer.onCalendar}` : 'Timer status unavailable'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" data-testid="morning-run-btn" disabled={busy} onClick={() => void runNow()} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(16,185,129,0.5)', background: 'rgba(16,185,129,0.14)', color: '#d1fae5', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            {busy ? 'Running…' : 'Run Morning Check'}
          </button>
          <button type="button" data-testid="morning-timer-install-btn" disabled={busy} onClick={() => void installTimer()} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(56,189,248,0.5)', background: 'rgba(56,189,248,0.14)', color: '#e0f2fe', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            Install 07:00 Timer
          </button>
        </div>
      </div>
      {err ? <div style={{ color: '#fca5a5', fontSize: 12 }}>{err}</div> : null}
      {report ? (
        <div data-testid="morning-report-summary" style={{ fontSize: 12, color: '#cbd5e1', display: 'grid', gap: 4 }}>
          <div>
            Report <strong>{report.date}</strong> ({report.trigger}) · Synced: <strong>{report.syncSummary.syncedCount}</strong> · Mini findings: <strong>{report.miniScan.findings.length}</strong> · Safe cleanup repos: <strong>{report.cleanupProposal.safeReposCount}</strong>
          </div>
          <MorningVerdict report={report} />
          {report.miniScan.skipped?.length ? <div style={{ color: muted }}>Not checked this morning: {report.miniScan.skipped.map((x) => x.tool).join(', ')} (see Toolkit to install)</div> : null}
          {report.weeklyFullScanDue ? <div style={{ color: '#fde68a' }}>⚠ {report.weeklyFullScanNote ?? 'Weekly full scan is due.'}</div> : null}
          {report.syncSummary.notes.length > 0 ? <div style={{ color: muted }}>Notes: {report.syncSummary.notes.join(' · ')}</div> : null}
          {report.requiresUserApproval && !acked ? (
            <div data-testid="morning-approval-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '6px 8px', borderRadius: 6, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)' }}>
              <span style={{ color: '#fde68a' }}>
                Approval required{report.cleanupProposal.sampleSafeRepos.length > 0 ? `: ${report.cleanupProposal.sampleSafeRepos.map((r) => r.name).join(', ')}` : ' — review findings/conflicts above.'}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                {report.cleanupProposal.sampleSafeRepos.length > 0 ? (
                  <button type="button" data-testid="morning-approve-cleanup-btn" disabled={busy} onClick={() => void approveSampleCleanup()} style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid rgba(16,185,129,0.5)', background: 'rgba(16,185,129,0.16)', color: '#d1fae5', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
                    Approve Safe Cleanup ({report.cleanupProposal.sampleSafeRepos.length})
                  </button>
                ) : null}
                <button type="button" data-testid="morning-ack-btn" disabled={busy} onClick={() => setAcked(true)} style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#e2e8f0', fontSize: 11.5, cursor: 'pointer' }}>
                  Acknowledge
                </button>
              </div>
            </div>
          ) : null}
          {approvalMsg ? <div style={{ color: '#86efac' }}>{approvalMsg}</div> : null}
        </div>
      ) : (
        <div style={{ fontSize: 12, color: muted }}>No morning report recorded yet for today.</div>
      )}
    </section>
  )
}
