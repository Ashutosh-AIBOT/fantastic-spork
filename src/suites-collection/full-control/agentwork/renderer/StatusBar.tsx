import React, { useState } from 'react'
import { useAgentWorkStore, type ProjectSlice } from './agentwork-store'

const TEXT: Record<ProjectSlice['portal'], string> = {
  unknown: 'Not checked yet',
  checking: 'Checking AgentWork…',
  ready: 'Connected to AgentWork',
  signed_out: 'Sign in to AgentWork to use agents and audits.',
  unreachable: 'Cannot reach AgentWork (offline, or the address is wrong).'
}

export function StatusBar({
  projectId,
  slice,
  onRecheck
}: {
  projectId: string
  slice: ProjectSlice
  onRecheck: () => void
}): React.JSX.Element {
  const signIn = useAgentWorkStore((s) => s.signIn)
  const [signInError, setSignInError] = useState<string | null>(null)
  const [opened, setOpened] = useState(false)

  const openSignIn = async (): Promise<void> => {
    const err = await signIn(projectId)
    setSignInError(err)
    setOpened(!err)
  }

  return (
    <div className={`aw-status aw-status-${slice.portal}`} role="status" data-testid="aw-status">
      <span className="aw-dot" aria-hidden="true" />
      <span className="aw-status-text">{slice.portalError ?? TEXT[slice.portal]}</span>
      {slice.portal === 'signed_out' && (
        <button type="button" className="aw-btn aw-btn-primary" onClick={() => void openSignIn()}>
          Sign in
        </button>
      )}
      {opened && slice.portal === 'signed_out' && (
        <span className="aw-hint">After signing in, press Re-check.</span>
      )}
      <button type="button" className="aw-btn" onClick={onRecheck} disabled={slice.portal === 'checking'}>
        Re-check
      </button>
      {signInError && <span className="aw-error">{signInError}</span>}
    </div>
  )
}
