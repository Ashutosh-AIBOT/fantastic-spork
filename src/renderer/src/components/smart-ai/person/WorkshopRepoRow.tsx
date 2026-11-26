import React from 'react'
import type { WorkshopRepoEntry, WorkshopSyncMode } from '../../../../../shared/laptop'
import { muted } from './ui'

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
    repo.lastStatus === 'synced' ? '#86efac'
      : repo.lastStatus === 'conflict' || repo.lastStatus === 'blocked' ? '#fca5a5'
        : '#93c5fd'
  return (
    <div data-testid={`workshop-repo-${repo.name}`} style={{ padding: 10, borderRadius: 8, background: 'rgba(15,23,42,0.65)', border: '1px solid rgba(255,255,255,0.08)', display: 'grid', gap: 6, fontSize: 12.5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <strong>{repo.name} <span style={{ color: badgeColor }}>[{repo.lastStatus.toUpperCase()}]</span></strong>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: muted, fontSize: 11.5 }}>{fmtSize(repo.diskBytes)} · {repo.customBranch}</span>
          <select
            aria-label={`Sync mode for ${repo.name}`}
            value={repo.mode}
            disabled={busy}
            onChange={(e) => onModeChange(repo.name, e.target.value as WorkshopSyncMode)}
            style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: 'rgba(15,23,42,0.85)', color: '#f8fafc', fontSize: 11.5 }}
          >
            <option value="yami-fork">yami-fork</option>
            <option value="upstream-track">upstream-track</option>
          </select>
          <button
            type="button"
            data-testid={`workshop-sync-${repo.name}`}
            disabled={busy}
            onClick={() => onSync(repo.name)}
            style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid rgba(139,92,246,0.5)', background: 'rgba(139,92,246,0.18)', color: '#ddd6fe', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
          >
            {busy ? 'Syncing…' : 'Sync'}
          </button>
        </div>
      </div>
      <div style={{ color: muted, fontSize: 11.5 }}>
        origin: {repo.originUrl || 'none'} {repo.upstreamUrl ? `· upstream: ${repo.upstreamUrl}` : '· upstream: missing'}
      </div>
      {repo.conflictReport ? (
        <pre data-testid={`workshop-conflict-${repo.name}`} style={{ margin: 0, padding: 8, borderRadius: 6, background: 'rgba(127,29,29,0.25)', border: '1px solid rgba(239,68,68,0.4)', color: '#fecaca', fontSize: 11, overflow: 'auto' }}>
          {repo.conflictReport}
        </pre>
      ) : null}
    </div>
  )
}
