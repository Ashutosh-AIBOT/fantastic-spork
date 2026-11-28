import React, { useState } from 'react'
import { collapseEarthPath, formatActivityTime, formatPathBreadcrumb } from '../../../../../shared/activity-time'
import type { ActivityEvent } from '../../../../../shared/card-activity'
interface Props {
  event: ActivityEvent
  showPath?: boolean
}

export function describeActivityEvent(e: ActivityEvent): string {
  if (e.error?.message) return `${e.error.name}: ${e.error.message}`
  const tg = e.target
  const name = tg?.label || tg?.text || tg?.testId || tg?.tag || ''
  if (e.kind === 'key') return `${e.key}${name ? ` on ${name}` : ''}`
  if (e.detail) return e.detail
  return name + (e.x !== undefined ? ` @ ${e.x},${e.y}` : '')
}

function outcomeStyle(outcome?: ActivityEvent['outcome']): React.CSSProperties {
  if (outcome === 'error') return { background: 'color-mix(in srgb, var(--danger) 18%, transparent)', color: 'var(--danger)', border: '1px solid color-mix(in srgb, var(--danger) 40%, transparent)' }
  if (outcome === 'warn') return { background: 'color-mix(in srgb, var(--warning) 16%, transparent)', color: 'var(--warning)', border: '1px solid color-mix(in srgb, var(--warning) 35%, transparent)' }
  return { background: 'color-mix(in srgb, var(--success) 14%, transparent)', color: 'var(--success)', border: '1px solid color-mix(in srgb, var(--success) 30%, transparent)' }
}

export function CardActivityRow({ event: e, showPath = true }: Props): React.JSX.Element {
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const ft = formatActivityTime(e.t, e.skewMs, e.tz, e.tzOffsetMin)
  const [secPart, msPart] = ft.timeShort.split('.')
  const isError = e.kind === 'error' || e.outcome === 'error' || !!e.error
  const { collapsedPrefix, visible } = collapseEarthPath(e.path ?? [])
  const hasStack = Boolean(e.error?.stack || (isError && e.error?.message))

  const handleCopy = (): void => {
    const payload = [
      `${ft.timeText} (${ft.timeUtc})`,
      e.path?.length ? `Path: ${formatPathBreadcrumb(e.path)}` : `Card: ${e.level} ${e.cardId}`,
      e.source ? `Source: ${e.source.layer}.${e.source.method}` : null,
      e.error ? `${e.error.name}: ${e.error.message}` : describeActivityEvent(e),
      e.error?.stack ?? null
    ].filter(Boolean).join('\n')
    void navigator.clipboard?.writeText(payload).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }).catch(() => undefined)
  }

  return (
    <div
      data-testid={isError ? 'activity-row-error' : 'activity-row'}
      className={['u-dyn-bd', (isError ? 'u-wash-bad' : 'u-s1')].filter(Boolean).join(' ')} style={{ display: 'grid', gap: 4, padding: '6px 8px', borderRadius: 6, '--dyn-bd': `1px solid ${isError ? 'color-mix(in srgb, var(--danger) 35%, transparent)' : 'var(--hover)'}` }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, fontSize: 12 }}>
        <span
          data-testid="activity-time"
          title={`${ft.timeText} · UTC ${ft.timeUtc}`}
          style={{ fontFamily: 'ui-monospace, monospace', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
        >
          <span>{secPart}</span>
          {msPart ? <span className="u-muted" style={{ fontSize: 11 }}>.{msPart}</span> : null}
        </span>

        {ft.skewBadge ? (
          <span
            data-testid="activity-skew-badge"
            title={ft.unverified ? 'System clock not yet verified against network time' : 'System clock differs from network time'}
            className={[(ft.unverified ? 'u-s2' : 'u-wash-warn'), (ft.unverified ? 'u-sec' : 'u-warn')].filter(Boolean).join(' ')} style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 999 }}
          >
            {ft.skewBadge}
          </span>
        ) : null}

        {showPath && (visible.length > 0 || collapsedPrefix.length > 0) ? (
          <span data-testid="activity-path" style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
            {collapsedPrefix.length > 0 ? (
              <span
                data-testid="activity-path-collapsed"
                title={formatPathBreadcrumb(collapsedPrefix)}
                className="u-s2 u-sec" style={{ fontSize: 10.5, padding: '1px 5px', borderRadius: 4 }}
              >
                …
              </span>
            ) : null}
            {visible.map((seg, idx) => (
              <span
                key={`${seg.level}-${seg.id}-${idx}`}
                className="u-wash-info u-info" style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 4 }}
              >
                {seg.level}:{seg.name || seg.id}
              </span>
            ))}
          </span>
        ) : showPath ? (
          <span className="u-wash-info u-info" style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 4 }}>
            {e.level} · {e.cardId}
          </span>
        ) : null}

        <span className={[(isError ? 'u-bad' : 'u-text')].filter(Boolean).join(' ')} style={{ fontWeight: 600 }}>{e.kind}</span>

        {e.source?.method ? (
          <span className="u-accent" style={{ fontSize: 11, fontFamily: 'ui-monospace, monospace' }}>
            {e.source.layer}.{e.source.method}
          </span>
        ) : null}

        {e.outcome ? (
          <span data-testid="activity-outcome" style={{ fontSize: 10.5, padding: '1px 6px', borderRadius: 999, ...outcomeStyle(e.outcome) }}>
            {e.outcome}
          </span>
        ) : null}

        {typeof e.durationMs === 'number' ? (
          <span className="u-muted" style={{ fontSize: 11, fontFamily: 'ui-monospace, monospace' }}>
            {e.durationMs >= 1000 ? `${(e.durationMs / 1000).toFixed(2)}s` : `${Math.round(e.durationMs)}ms`}
          </span>
        ) : null}

        <span className={[(isError ? 'u-bad' : 'u-text')].filter(Boolean).join(' ')} style={{ flex: '1 1 200px', overflowWrap: 'anywhere' }}>
          {describeActivityEvent(e)}
        </span>

        {hasStack ? (
          <button
            type="button"
            data-testid="activity-error-toggle"
            onClick={() => setExpanded((v) => !v)}
            className="u-bd-bad-soft u-clear u-bad" style={{ fontSize: 11, padding: '2px 7px', borderRadius: 4, cursor: 'pointer' }}
          >
            {expanded ? 'Hide trace' : 'Details'}
          </button>
        ) : null}
      </div>

      {expanded && hasStack ? (
        <div
          data-testid="activity-error-details"
          className="u-s2 u-bd-bad-soft" style={{ marginTop: 4, padding: 8, borderRadius: 6, display: 'grid', gap: 6 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <strong className="u-bad" style={{ fontSize: 11.5 }}>{e.error?.name ?? 'Error'}{e.error?.code ? ` (${e.error.code})` : ''}</strong>
            <button
              type="button"
              data-testid="activity-error-copy"
              onClick={handleCopy}
              className="u-bd u-clear u-text" style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, cursor: 'pointer' }}
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          {e.error?.stack ? (
            <pre className="u-bad" style={{ margin: 0, fontSize: 11, fontFamily: 'ui-monospace, monospace', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {e.error.stack}
            </pre>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
