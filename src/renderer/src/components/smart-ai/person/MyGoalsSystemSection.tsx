import React, { useState } from 'react'
import { formatGapMinutes, type HourlyDeltaEntry, type SystemModeState, type SystemQueueTask, type SystemTaskStatus } from '../../../../../shared/system-mode'

const STATUS_DOT_CLASS: Record<SystemTaskStatus, string> = {
  done: 'sm-status-dot--done',
  deferred: 'sm-status-dot--deferred',
  pending: 'sm-status-dot--pending',
  failed: 'sm-status-dot--failed'
}

const fmtHm = (iso?: string): string => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—')

function ScheduleTaskRow({ task, onToggle }: { task: SystemQueueTask; onToggle?: (taskId: string, enabled: boolean) => Promise<void> }): React.JSX.Element {
  return (
    <div className="mg-point" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4, opacity: task.enabled ? 1 : 0.6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
          <span className={STATUS_DOT_CLASS[task.status] ?? 'sm-status-dot--pending'} style={{ width: 7, height: 7, borderRadius: '50%' }} />
          <strong>{task.level}</strong> · {task.title}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 11.5 }} className="u-muted">
          <span>{task.status}{task.retries > 0 ? ` (${task.retries})` : ''}</span>
          <span>last: {fmtHm(task.lastRunAt)}</span>
          <span>next: {fmtHm(task.nextRunAt)}</span>
          {onToggle ? (
            <button type="button" onClick={() => void onToggle(task.id, !task.enabled)} className="mg-toggle-btn" style={{ padding: '2px 8px' }}>
              {task.enabled ? 'Pause' : 'Resume'}
            </button>
          ) : null}
        </span>
      </div>
      {task.response || task.reason ? (
        <div className="u-muted" style={{ fontSize: 12, paddingLeft: 13 }}>{task.response || task.reason}</div>
      ) : null}
    </div>
  )
}

function DeltaEntryCard({ entry }: { entry: HourlyDeltaEntry }): React.JSX.Element {
  return (
    <div className="mg-point" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontSize: 12 }}>
        <strong className="sm-delta-head">{fmtHm(entry.fromIso)} → {fmtHm(entry.toIso)} · {entry.trigger}</strong>
        <span className="u-muted">+{formatGapMinutes(entry.gapMinutes)} gap</span>
      </div>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5 }}>
        {entry.summaryPoints.map((point, idx) => <li key={idx}>{point}</li>)}
      </ul>
      {entry.cardDeltas.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, width: '100%' }}>
          {entry.cardDeltas.map((cd) => (
            <span key={cd.cardId} className="mg-badge mg-badge--muted">
              {cd.cardLabel}: {cd.improvements[0]}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** 3rd daily section in MyGoals: Auto-started System Mode, L2–L12 jittered schedules, responses & 2h-2h30m delta log. */
export function MyGoalsSystemSection({
  date,
  state,
  onRunDelta,
  onRunQueue,
  onToggleTask
}: {
  date: string
  state: SystemModeState | null
  onRunDelta: () => Promise<void>
  onRunQueue: () => Promise<void>
  onToggleTask?: (taskId: string, enabled: boolean) => Promise<void>
}): React.JSX.Element {
  const [busy, setBusy] = useState<'delta' | 'queue' | null>(null)
  const deltas = state?.deltasByDate[date] ?? []
  const gap = state?.resumeGapMinutes ?? 0
  const runAction = (kind: 'delta' | 'queue', fn: () => Promise<void>): void => {
    setBusy(kind)
    void fn().finally(() => setBusy(null))
  }

  return (
    <section className="mg-card" data-testid={`mygoals-system-${date}`} style={{ marginTop: 14 }}>
      <div className="mg-card-head">
        <div className="mg-card-head-main">
          <h4 style={{ margin: 0, whiteSpace: 'nowrap' }}>⚡ Today System Logs · 2h–2h30m ({date})</h4>
          <span className="mg-badge mg-badge--success" style={{ flexShrink: 0 }}>
            {state?.active ? 'Auto-Active' : 'Initializing'}
          </span>
          {gap > 0 ? (
            <span className="mg-badge mg-badge--info" style={{ flexShrink: 0 }}>
              Resumed +{formatGapMinutes(gap)}
            </span>
          ) : null}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" disabled={busy !== null} data-testid="mygoals-run-queue" onClick={() => runAction('queue', onRunQueue)} className="btn btn-secondary btn-sm">
            {busy === 'queue' ? 'Running…' : 'Run Queue'}
          </button>
          <button type="button" disabled={busy !== null} data-testid="mygoals-run-delta" onClick={() => runAction('delta', onRunDelta)} className="btn btn-primary btn-sm">
            {busy === 'delta' ? 'Analyzing…' : 'Run 2h Analysis'}
          </button>
        </div>
      </div>

      {state ? (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12 }} className="u-muted">
            <span>🌍 Earthly Scan: <strong className={state.earthScan.status === 'done' ? 'sm-scan-ok' : 'sm-scan-pending'}>{state.earthScan.status}</strong> ({state.earthScan.routedToWorkspace ? 'routed via Workspace' : 'pending relay'})</span>
            {state.nextAnalysisAt ? <span>⏱ Next 2h–2h30m check: <strong className="u-text">{fmtHm(state.nextAnalysisAt)}</strong></span> : null}
          </div>

          <div className="mg-field">
            <span className="u-label">Level Schedules & Responses (Identity First · Jittered 2h–2h30m)</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {state.queue.map((task) => <ScheduleTaskRow key={task.id} task={task} onToggle={onToggleTask} />)}
            </div>
          </div>

          <div className="mg-field">
            <span className="u-label">2h–2h30m Improvements (Delta Since Previous Check)</span>
            {deltas.length === 0 ? (
              <div className="u-muted" style={{ fontSize: 12.5 }}>No 2-hourly delta logged for {date} yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {deltas.map((entry) => <DeltaEntryCard key={entry.id} entry={entry} />)}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="u-muted" style={{ fontSize: 12.5 }}>Connecting to System Mode service…</div>
      )}
    </section>
  )
}
