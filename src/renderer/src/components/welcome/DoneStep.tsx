import React from 'react'
import type { Company } from '../../../../shared/company-contract'
import { useWelcomeUi } from './use-welcome'

/** Step 6: ready. Names the current working space and opens Home. */
export function DoneStep({ workspace, person }: { workspace: Company | null; person?: string }): React.JSX.Element {
  const set = useWelcomeUi((s) => s.set)
  return (
    <div className="welcome-card welcome-done" data-testid="welcome-done">
      <div className="welcome-done-icon" aria-hidden="true">🚀</div>
      <h2>{person ? `Welcome, ${person}` : 'You are ready'}</h2>
      <p className="welcome-lead" data-testid="welcome-current-workspace"><b>{workspace?.name}</b> is your current working space.</p>
      <ul className="welcome-gets">
        <li><span aria-hidden="true">🏠</span><span><b>Home</b><small>Start from the Home button in the top bar.</small></span></li>
        <li><span aria-hidden="true">🏢</span><span><b>More working spaces</b><small>Create them from the account menu.</small></span></li>
        <li><span aria-hidden="true">🗂️</span><span><b>Cards</b><small>Add your first project card from your working space.</small></span></li>
      </ul>
      <div className="welcome-actions"><button type="button" className="welcome-primary" data-testid="welcome-finish" onClick={() => set({ tail: null })}>Go to Home</button></div>
    </div>
  )
}
