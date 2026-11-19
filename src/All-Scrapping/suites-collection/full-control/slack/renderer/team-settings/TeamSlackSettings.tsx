// Global Our Slack: connect one workspace once. Channels are selected per project (wizard + card settings),
// so this surface only owns the connection.
import type React from 'react'
import { ConnectedView } from './ConnectedView'
import { ConnectForm } from './ConnectForm'
import { useTeamWorkspace } from './use-team-workspace'

export default function TeamSlackSettings(): React.ReactElement {
  const s = useTeamWorkspace()

  if (s.loading) {
    return <p className="ai-settings-hint">Checking Our Slack…</p>
  }

  if (s.workspace?.connected && !s.replacing) {
    return <ConnectedView s={s} workspace={s.workspace} />
  }

  return <ConnectForm s={s} />
}
