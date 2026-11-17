import { useMemo } from 'react'
import type { AppId, AppSession, AppSessionStatus, Profile } from '../../../../shared/types'
import { sanitizeWorkspaceName } from '../../../../shared/types'
import { AppIcon } from '../AppIcon'


export function platformStatusDot(sessionStatus: AppSessionStatus): {
  label: string
  kind: 'connected' | 'needs-login' | 'signing-in'
} {
  if (sessionStatus === 'signed-in') {
    return { label: 'Connected', kind: 'connected' }
  }
  if (sessionStatus === 'not-signed-in') {
    return { label: 'Needs login', kind: 'needs-login' }
  }
  return { label: 'Signing in…', kind: 'signing-in' }
}

export function isBusy(status: AppSessionStatus): boolean {
  return status === 'signing-in' || status === 'signing-in-google' || status === 'signing-in-slack'
}

export function SignedInTick(): React.JSX.Element {
  return (
    <span className="status-tick" title="Signed in" aria-label="Signed in">
      ✓
    </span>
  )
}

export function BusyMark({ label = 'Signing in…' }: { label?: string }): React.JSX.Element {
  return <span className="status-busy" title={label} aria-label={label} />
}

export function ProfileAuthMark({
  googleAuthStatus
}: {
  googleAuthStatus: Profile['googleAuthStatus']
}): React.JSX.Element | null {
  if (googleAuthStatus === 'signing-in') {
    return <BusyMark label="Google sign-in in progress…" />
  }
  if (googleAuthStatus === 'signed-in') {
    return <SignedInTick />
  }
  return null
}

export function AppStatusMark({ status }: { status: AppSessionStatus }): React.JSX.Element | null {
  if (status === 'signed-in') {
    return <SignedInTick />
  }
  if (isBusy(status)) {
    return <BusyMark />
  }
  return null
}

export function displayWorkspaceName(ws: {
  teamName: string
  teamDomain?: string
  teamId: string
  lastChannelName?: string
}): string {
  const sanitized = sanitizeWorkspaceName(ws.teamName)
  const name = sanitized || ws.teamName?.trim()
  const generic =
    !name ||
    /^(microsoft teams|teams|teams org|organization|teams-home|unknown)$/i.test(name) ||
    /^\d+\s+new\s+items?/i.test(name) ||
    /^new\s+item/i.test(name) ||
    /^tenant-/i.test(name) ||
    /^T[A-Z0-9]+$/i.test(name)

  if (!generic) {
    return name
  }
  if (ws.teamDomain?.trim()) {
    return ws.teamDomain.trim()
  }
  if (ws.lastChannelName?.trim()) {
    return sanitizeWorkspaceName(ws.lastChannelName.trim()) || ws.lastChannelName.trim()
  }
  if (ws.teamId === 'teams-home') {
    return 'Personal'
  }
  return name || ws.teamId
}

export function workspaceSubtitle(
  ws: { teamName: string; teamDomain?: string; teamId: string; lastChannelName?: string },
  appId: AppId
): string | null {
  const title = displayWorkspaceName(ws)
  const channel = ws.lastChannelName?.trim()
  if (appId === 'slack' && channel && channel !== title) {
    return `#${channel.replace(/^#/, '')}`
  }
  const domain = ws.teamDomain?.trim()
  if (domain && domain !== title) return domain
  if (appId === 'teams') return 'Organization'
  if (appId === 'slack') return 'Workspace'
  return null
}

export function monogramFromLabel(label: string): string {
  const cleaned = label.trim()
  if (!cleaned) return '?'
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}

export function PinGlyph({ filled }: { filled: boolean }): React.JSX.Element {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
      {filled ? (
        <path
          fill="currentColor"
          d="M16.5 2h-9A1.5 1.5 0 0 0 6 3.5V5h1.2c1.9 0 3.5 1.3 3.9 3.1l.2 1V12c0 .4-.2.8-.6 1L8 14.7V17h3.2v5h1.6v-5H16v-2.3l-2.7-1.6c-.4-.2-.6-.6-.6-1V9.1l.2-1C13.3 6.3 14.9 5 16.8 5H18V3.5A1.5 1.5 0 0 0 16.5 2z"
        />
      ) : (
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 3.5h6M10.2 3.5v6.2c0 1.2-.6 2.3-1.6 3L7.2 14v2.2h4.1V21h1.4v-4.8h4.1V14l-1.4-1.3c-1-.7-1.6-1.8-1.6-3V3.5"
        />
      )}
    </svg>
  )
}

export function WorkspaceBranch({
  profileId,
  appId,
  session,
  selectedTeamId,
  onOpenWorkspace,
  onPin,
  onUnpin
}: {
  profileId: string
  appId: AppId
  session: AppSession
  selectedTeamId: string | null
  onOpenWorkspace: (profileId: string, appId: AppId, teamId: string) => void
  onPin: (profileId: string, appId: AppId, teamId: string) => void
  onUnpin: (profileId: string, appId: AppId, teamId: string) => void
}): React.JSX.Element {
  const pinnedIds = useMemo(
    () => new Set(session.pinnedWorkspaces.map((w) => w.teamId)),
    [session.pinnedWorkspaces]
  )

  const workspaces = useMemo(() => {
    const byId = new Map(session.availableWorkspaces.map((w) => [w.teamId, w]))
    const pinnedFirst = session.pinnedWorkspaces.map((p) => byId.get(p.teamId) ?? p).filter(Boolean)
    const rest = session.availableWorkspaces.filter((w) => !pinnedIds.has(w.teamId))
    return [...pinnedFirst, ...rest]
  }, [session.availableWorkspaces, session.pinnedWorkspaces, pinnedIds])

  const sectionTitle = appId === 'teams' ? 'Organizations' : 'Workspaces'

  if (session.sessionStatus !== 'signed-in') {
    return <p className="nav-hint">Sign in to discover {sectionTitle.toLowerCase()}.</p>
  }
  if (workspaces.length === 0) {
    return (
      <p className="nav-hint">
        {appId === 'teams'
          ? 'Open Teams to discover organizations.'
          : 'Open Slack to discover workspaces.'}
      </p>
    )
  }

  return (
    <div className="nav-workspace-block">
      <p className="nav-workspace-heading">{sectionTitle}</p>
      <ul className="nav-workspace-list">
        {workspaces.map((ws) => {
          const pinned = pinnedIds.has(ws.teamId)
          const title = displayWorkspaceName(ws)
          const subtitle = workspaceSubtitle(ws, appId)
          const selected = selectedTeamId === ws.teamId
          return (
            <li
              key={ws.teamId}
              className={`nav-workspace-row${selected ? ' is-selected' : ''}${pinned ? ' is-pinned' : ''}`}
            >
              <button
                type="button"
                className="nav-workspace-open"
                onClick={() => onOpenWorkspace(profileId, appId, ws.teamId)}
              >
                <span className="ws-app-chip" aria-hidden>
                  <AppIcon appId={appId} className="ws-app-icon" size={11} />
                </span>
                <span className="ws-copy">
                  <span className="ws-title">{title}</span>
                  {subtitle ? <span className="ws-sub">{subtitle}</span> : null}
                </span>
              </button>
              <button
                type="button"
                className={`nav-pin${pinned ? ' is-pinned' : ''}`}
                title={pinned ? 'Unpin' : 'Pin to top'}
                aria-label={pinned ? `Unpin ${title}` : `Pin ${title}`}
                aria-pressed={pinned}
                onClick={(e) => {
                  e.stopPropagation()
                  if (pinned) onUnpin(profileId, appId, ws.teamId)
                  else onPin(profileId, appId, ws.teamId)
                }}
              >
                <PinGlyph filled={pinned} />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

