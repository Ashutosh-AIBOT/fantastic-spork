// "Our Slack" when a workspace is connected: its name, status, last check, Replace token and Disconnect.
import type React from 'react'
import type { DashboardTeamWorkspace } from '../../../../../../shared/dashboard-contract'
import type { TeamWorkspaceState } from './use-team-workspace'

const SOURCE_LABEL: Record<DashboardTeamWorkspace['source'], string> = {
  oauth: 'Connected account',
  manual: 'Bot token',
  none: 'Not connected'
}

export function ConnectedView({ s, workspace }: { s: TeamWorkspaceState; workspace: DashboardTeamWorkspace }): React.ReactElement {
  const { busy, error, notice } = s
  return (
    <div className="ai-settings">
      <div className="global-config-connected">
        <div>
          <span className="ai-settings-label">Connected workspace</span>
          <b>{workspace.teamName ?? workspace.teamId}</b>
          <small className="ai-settings-hint">
            {SOURCE_LABEL[workspace.source]}
            {workspace.maskedToken ? ` ${workspace.maskedToken}` : ''}
            {workspace.teamDomain ? ` · ${workspace.teamDomain}.slack.com` : ''}
          </small>
        </div>
        {workspace.status === 'connected' ? (
          <span className="global-config-status is-ok">Connected</span>
        ) : (
          <span className="ws-detail-badge tone-danger team-reconnect-badge">
            Needs reconnect
          </span>
        )}
      </div>

      <p className="ai-settings-hint">
        {workspace.lastVerifiedAt
          ? `Last checked ${new Date(workspace.lastVerifiedAt).toLocaleString()}.`
          : 'Not checked yet.'}{' '}
        The bot must be invited to the channels a project selects.
      </p>

      <div className="ai-settings-actions">
        <button
          type="button"
          className="dash-subtle"
          disabled={busy}
          onClick={() => {
            s.setReplacing(true)
            s.setNotice(null)
            s.setError(null)
          }}
        >
          Replace token
        </button>
        <button
          type="button"
          className="dash-subtle"
          disabled={busy}
          onClick={() => void s.disconnect()}
        >
          {busy ? 'Working…' : 'Disconnect'}
        </button>
      </div>

      {error ? <p className="ai-settings-error">{error}</p> : null}
      {notice ? <p className="ai-settings-notice">{notice}</p> : null}
    </div>
  )
}
