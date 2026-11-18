import React from 'react'
import { STEP_ORDER, type WelcomeStep } from './use-welcome'

const LABEL: Record<Exclude<WelcomeStep, 'finished'>, { icon: string; name: string; hint: string }> = {
  place: { icon: '🌌', name: 'Your place', hint: 'Galaxy to planet' },
  identity: { icon: '👤', name: 'Your identity', hint: 'Who you are' },
  workspace: { icon: '🏢', name: 'Working space', hint: 'Your first one' },
  profile: { icon: '🙂', name: 'Profile', hint: 'Global or individual' },
  ai: { icon: '✨', name: 'AI key', hint: 'Optional' },
  card: { icon: '🗂️', name: 'First card', hint: 'Your first project' },
  done: { icon: '🚀', name: 'Ready', hint: 'Start' }
}

/** The steps on the left of the welcome page. The current one is lit, finished ones are ticked. */
export function Rail({ step }: { step: Exclude<WelcomeStep, 'finished'> }): React.JSX.Element {
  const at = STEP_ORDER.indexOf(step)
  return (
    <ol className="welcome-rail" aria-label="Welcome steps">
      {STEP_ORDER.map((s, i) => (
        <li key={s} className={`welcome-rail-item${i === at ? ' is-current' : ''}${i < at ? ' is-done' : ''}`} aria-current={i === at ? 'step' : undefined} data-testid={`welcome-rail-${s}`}>
          <span className="welcome-rail-dot" aria-hidden="true">{i < at ? '✓' : LABEL[s].icon}</span>
          <span><b>{LABEL[s].name}</b><small>{LABEL[s].hint}</small></span>
        </li>
      ))}
    </ol>
  )
}
