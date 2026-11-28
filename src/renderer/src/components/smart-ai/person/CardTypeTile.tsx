import React from 'react'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import { selectProjectFromNavbar } from '../../../layout/navbar-project'

const formatShortDate = (iso?: string): string => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

/** One systematic project card tile inside CardTypePage. */
export function CardTypeTile({
  project,
  index,
  icon,
  cleanTitle,
  accent: _accent,
  profileName
}: {
  project: DashboardProject
  index: number
  icon: string
  cleanTitle: string
  accent: string
  profileName: string
}): React.JSX.Element {
  const enabledPowers = Object.values(project.powers ?? {}).filter((pw) => pw?.enabled).length
  const sourceCount = project.sources?.length ?? 0
  const monitorCount = project.monitors?.length ?? 0
  const statusLabel = project.workflowStatus ? project.workflowStatus.replace(/_/g, ' ') : 'active'

  return (
    <div
      data-testid={`card-type-item-${project.id}`}
      style={{
        padding: '16px 18px',
        borderRadius: 12,
        background: 'var(--surface-2)',
        border: `1px solid color-mix(in srgb, var(--accent) 32%, transparent)`,
        boxShadow: 'var(--shadow-sm)',
        display: 'grid',
        gap: 12
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            padding: '3px 9px',
            borderRadius: 99,
            background: `color-mix(in srgb, var(--accent) 16%, transparent)`,
            color: 'var(--accent-label)',
            border: `1px solid color-mix(in srgb, var(--accent) 30%, transparent)`
          }}
        >
          {icon} #{String(index + 1).padStart(2, '0')} · {cleanTitle}
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            padding: '2px 8px',
            borderRadius: 99,
            background: 'color-mix(in srgb, var(--success) 12%, transparent)',
            color: 'var(--success)',
            textTransform: 'capitalize'
          }}
        >
          {statusLabel}
        </span>
      </div>

      <div style={{ display: 'grid', gap: 4 }}>
        <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>{project.name}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          👤 {profileName}
        </div>
        {project.clientName && project.clientName !== project.name ? (
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>🏢 Client: {project.clientName}</div>
        ) : null}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8,
          padding: '8px 10px',
          borderRadius: 8,
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          fontSize: 11.5,
          color: 'var(--text-secondary)'
        }}
      >
        <div><span style={{ color: 'var(--text-muted)' }}>Powers</span><br /><strong>⚡ {enabledPowers}</strong></div>
        <div><span style={{ color: 'var(--text-muted)' }}>Sources</span><br /><strong>📡 {sourceCount + monitorCount}</strong></div>
        <div><span style={{ color: 'var(--text-muted)' }}>Created</span><br /><strong>{formatShortDate(project.createdAt)}</strong></div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>
          {project.appId || 'slack'}
        </span>
        <button
          type="button"
          onClick={() => selectProjectFromNavbar(project.id, project.profileId)}
          style={{
            padding: '7px 14px',
            borderRadius: 8,
            border: `1px solid color-mix(in srgb, var(--accent) 45%, transparent)`,
            background: `color-mix(in srgb, var(--accent) 18%, transparent)`,
            color: 'var(--text)',
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Open Card →
        </button>
      </div>
    </div>
  )
}
