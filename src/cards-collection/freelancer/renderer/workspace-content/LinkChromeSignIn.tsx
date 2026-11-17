/**
 * "Sign in with Chrome" for any website tab header. Sites that sign in with Google cannot do it inside the
 * app (Google blocks embedded browsers), so main opens the user's real Chrome, then copies only this site's
 * cookies into the tab and reloads it. Main looks up the link URL and the email in the profile: the UI sends only ids.
 */
import React, { useState } from 'react'

type State = { kind: 'idle' } | { kind: 'pending' } | { kind: 'failed'; reason: string }

const buttonStyle: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.06)',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  color: '#cbd5e1',
  fontSize: 11,
  borderRadius: 6,
  padding: '3px 9px',
  cursor: 'pointer'
}

export function LinkChromeSignIn({ profileId, linkId }: { profileId?: string; linkId: string }): React.JSX.Element | null {
  const [state, setState] = useState<State>({ kind: 'idle' })
  const api = window.api?.profiles
  if (!profileId || !api?.startLinkChromeLogin) return null

  const start = async (): Promise<void> => {
    setState({ kind: 'pending' })
    try {
      const outcome = await api.startLinkChromeLogin({ profileId, linkId })
      if (outcome.result === 'signed-in') void api.reloadCardEmbed?.()
      setState(outcome.result === 'failed' ? { kind: 'failed', reason: outcome.reason || 'Sign-in failed' } : { kind: 'idle' })
    } catch (err) {
      setState({ kind: 'failed', reason: String(err) })
    }
  }

  if (state.kind === 'pending') {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-faint)' }}>
        Waiting for Chrome...
        <button type="button" style={buttonStyle} onClick={() => void api.cancelLinkChromeLogin?.()}>
          Cancel
        </button>
      </span>
    )
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {state.kind === 'failed' && (
        <span role="alert" style={{ fontSize: 11, color: '#f87171', maxWidth: 260, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={state.reason}>
          {state.reason}
        </span>
      )}
      <button type="button" style={buttonStyle} onClick={() => void start()} title="Sign in to this site in Google Chrome, then bring the session here">
        Sign in with Chrome
      </button>
    </span>
  )
}
