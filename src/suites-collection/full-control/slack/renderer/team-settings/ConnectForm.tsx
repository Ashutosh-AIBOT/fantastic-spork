// "Our Slack" when nothing is connected (or replacing): pick a known workspace or paste a bot token, then Connect.
import type React from 'react'
import { HowToSteps } from './HowToSteps'
import type { TeamWorkspaceState } from './use-team-workspace'

export function ConnectForm({ s }: { s: TeamWorkspaceState }): React.ReactElement {
  const { candidates, choice, manualToken, busy, replacing, error, notice, showToken, howToOpen } = s
  return (
    <div className="ai-settings">
      <label className="ai-settings-field">
        <span>Use a workspace already connected to this app</span>
        <select
          value={choice}
          disabled={busy || candidates.length === 0}
          onChange={(e) => {
            s.setChoice(e.target.value)
            s.setNotice(null)
          }}
        >
          <option value="">
            {candidates.length === 0
              ? 'None connected yet — paste a bot token below'
              : 'Pick a workspace'}
          </option>
          {candidates.map((candidate) => (
            <option key={candidate.teamId} value={candidate.teamId}>
              {candidate.teamName} · {candidate.profileName}
            </option>
          ))}
        </select>
      </label>

      <label className="ai-settings-field">
        <span>Or paste a Slack bot token</span>
        <div className="ai-settings-inline">
          <input
            type={showToken ? 'text' : 'password'}
            value={manualToken}
            disabled={busy || choice !== ''}
            placeholder="xoxb-…"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => s.setManualToken(e.target.value)}
          />
          <button
            type="button"
            className="dash-subtle"
            disabled={busy || choice !== ''}
            onClick={() => s.setShowToken((prev) => !prev)}
          >
            {showToken ? 'Hide' : 'Show'}
          </button>
        </div>
        <small className="ai-settings-hint">
          Verified with Slack before saving. Required scopes: channels:read, groups:read,
          channels:history, groups:history, users:read, chat:write. Encrypted in the main process;
          never sent back to this window.
        </small>
      </label>

      <div className="ai-settings-actions">
        <button
          type="button"
          className="dash-primary"
          disabled={busy || (choice === '' && manualToken.trim() === '')}
          onClick={() => void s.connect()}
        >
          {busy ? 'Connecting…' : 'Connect'}
        </button>
        {replacing ? (
          <button
            type="button"
            className="dash-subtle"
            disabled={busy}
            onClick={() => {
              s.setReplacing(false)
              s.setManualToken('')
              s.setError(null)
            }}
          >
            Cancel
          </button>
        ) : null}
      </div>

      <button
        type="button"
        className="global-config-howto-toggle"
        onClick={() => s.setHowToOpen((prev) => !prev)}
      >
        {howToOpen ? 'Hide setup steps' : 'How to get this token'}
      </button>
      {howToOpen ? <HowToSteps /> : null}

      {error ? <p className="ai-settings-error">{error}</p> : null}
      {notice ? <p className="ai-settings-notice">{notice}</p> : null}

      <p className="ai-settings-hint">
        This is your own team workspace. Each project chooses which of its channels the agent reads.
      </p>
    </div>
  )
}
