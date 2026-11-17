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
    <div className="suite-locked" role="note" data-testid="suite-locked" style={{ border: '1px solid rgba(251, 191, 36, 0.3)', background: 'rgba(251, 191, 36, 0.07)', borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 650, color: '#fde68a' }}>🔒 {suiteName} power is not added</div>
      <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>
        {message ?? `Add the ${suiteName} suite power (full control) to use its control page, APIs and storage, observability, logs and agent for this card.`}
      </div>
      {onAddPower ? (
        <button type="button" className="btn" data-testid="suite-locked-add-power" onClick={onAddPower} style={{ alignSelf: 'flex-start' }}>
          Add Power
        </button>
      ) : null}
    </div>
  )
}
