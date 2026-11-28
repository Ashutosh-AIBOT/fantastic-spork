import React from 'react'

export interface SuiteLockedProps {
  /** Name of the suite that is not added, e.g. "Slack". */
  suiteName: string
  /** What the user sees instead, in one sentence. */
  message?: string
  onAddPower?: () => void
}

/**
 * Shown where a suite's controls would be when the card has not added that suite's power.
 * It names the suite and offers Add Power; nothing of the suite itself is drawn.
 */
export function SuiteLocked({ suiteName, message, onAddPower }: SuiteLockedProps): React.JSX.Element {
  return (
    <div
      className="suite-locked state-card state-card-align-start"
      data-state="approval"
      role="note"
      data-testid="suite-locked"
      style={{ padding: 14, gap: 10 }}
    >
      <div style={{ fontSize: 13, fontWeight: 650, color: 'var(--warning)' }}>🔒 {suiteName} power is not added</div>
      <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
        {message ?? `Add the ${suiteName} suite power (full control) to use its control page, APIs and storage, observability, logs and agent for this card.`}
      </div>
      {onAddPower ? (
        <button type="button" className="btn btn-secondary btn-sm" data-testid="suite-locked-add-power" onClick={onAddPower}>
          Add Power
        </button>
      ) : null}
    </div>
  )
}
