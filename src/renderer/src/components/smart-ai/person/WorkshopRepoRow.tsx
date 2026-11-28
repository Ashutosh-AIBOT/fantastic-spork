import React from 'react'
import type { WorkshopRepoEntry, WorkshopSyncMode } from '../../../../../shared/laptop'
const fmtSize = (b: number): string => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${(b / 1e6).toFixed(1)} MB`)

export function WorkshopRepoRow({
  repo,
  busy,
  onModeChange,
  onSync
}: {
  repo: WorkshopRepoEntry
  busy: boolean
  onModeChange: (repoName: string, mode: WorkshopSyncMode) => void
  onSync: (repoName: string) => void
}): React.JSX.Element {
  const badgeColor =
    repo.lastStatus === 'synced' ? 'var(--success)'
      : repo.lastStatus === 'conflict' || repo.lastStatus === 'blocked' ? 'var(--danger)'
        : 'var(--info)'
  return (
    <div data-testid={`workshop-repo-${repo.name}`} className="u-s2 u-bd s-054eb775">
      <div className="s-55c0ab4c">
        <strong>{repo.name} <span className="u-dyn-fg" style={{ '--dyn-fg': badgeColor }}>[{repo.lastStatus.toUpperCase()}]</span></strong>
        <div className="s-ca8dfae5">
          <span className="u-muted s-957b2af2">{fmtSize(repo.diskBytes)} · {repo.customBranch}</span>
          <select
            aria-label={`Sync mode for ${repo.name}`}
            value={repo.mode}
            disabled={busy}
            onChange={(e) => onModeChange(repo.name, e.target.value as WorkshopSyncMode)}
            className="u-bd-strong u-field u-text s-8545c23d"
          >
            <option value="yami-fork">yami-fork</option>
            <option value="upstream-track">upstream-track</option>
          </select>
          <button
            type="button"
            data-testid={`workshop-sync-${repo.name}`}
            disabled={busy}
            onClick={() => onSync(repo.name)}
            className="u-bd-accent-soft u-accent-soft u-text s-2424daee"
          >
            {busy ? 'Syncing…' : 'Sync'}
          </button>
        </div>
      </div>
      <div className="u-muted s-957b2af2">
        origin: {repo.originUrl || 'none'} {repo.upstreamUrl ? `· upstream: ${repo.upstreamUrl}` : '· upstream: missing'}
      </div>
      {repo.conflictReport ? (
        <pre data-testid={`workshop-conflict-${repo.name}`} className="u-wash-bad u-bd-bad-soft u-bad s-f490135d">
          {repo.conflictReport}
        </pre>
      ) : null}
    </div>
  )
}
