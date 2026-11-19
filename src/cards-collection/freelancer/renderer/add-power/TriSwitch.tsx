import React from 'react'
import type { Tri } from '../../../../shared/scraping'

/** A switch with three looks: none on, some on (half), all on. Pressing it turns everything inside on, or off when all were on. */
export function TriSwitch({ state, label, disabled, onChange }: { state: Tri; label: string; disabled?: boolean; onChange: (on: boolean) => void }): React.JSX.Element {
  return (
    <button type="button" role="switch" aria-checked={state === 'all' ? true : state === 'some' ? 'mixed' : false} aria-label={label} disabled={disabled}
      className={`powers-switch${state === 'all' ? ' is-on' : state === 'some' ? ' is-some' : ''}`} onClick={() => onChange(state !== 'all')} />
  )
}
