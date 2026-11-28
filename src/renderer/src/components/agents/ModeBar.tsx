import React from 'react'
import { MODES, modeAllowed, type AiMode, type AnswerMode } from '../../../../shared/answer-modes'

const label = (sec: number): string => (sec >= 3600 ? `${sec / 3600} h` : sec >= 60 ? `${Math.round(sec / 60)} min` : `${sec} s`)
/** The answer mode chips under the message box: Fast · Toolkit · Deep · Timeline, with the time budget when one is set. Deep and Timeline are off in the Local AI mode. */
export function ModeBar({ mode, budgetSec, aiMode, onChange }: { mode: AnswerMode; budgetSec: number | null; aiMode: AiMode; onChange: (m: AnswerMode) => void }): React.JSX.Element {
  return (
    <div data-testid="answer-mode-bar" style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', fontSize: 11, margin: '0 0 6px' }}>
      <span className="u-muted" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>Answer:</span>
      {MODES.map((m) => {
        const ok = modeAllowed(m.id, aiMode); const on = mode === m.id
        const text = on && budgetSec && m.defaultBudgetSec ? `${m.label} · ${label(budgetSec)}` : m.label
        return (
          <button key={m.id} type="button" data-testid={`answer-mode-${m.id}`} aria-pressed={on} disabled={!ok.ok} title={ok.ok ? `${m.about} (${m.expected})` : ok.reason} onClick={() => onChange(m.id)}
            className={[(on ? 'u-bd-accent' : 'u-bd'), (on ? 'u-accent-soft' : 'u-clear'), (on ? 'u-accent' : 'u-muted')].filter(Boolean).join(' ')} style={{ borderRadius: 99, padding: '2px 9px', fontSize: 11, fontWeight: 700, opacity: ok.ok ? 1 : 0.45, cursor: ok.ok ? 'pointer' : 'not-allowed' }}>
            {on ? '✓ ' : ''}{text}
          </button>
        )
      })}
    </div>
  )
}
