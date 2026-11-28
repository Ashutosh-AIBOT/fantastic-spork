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
      className="u-s2 u-bd-accent-soft u-sh-sm" style={{ padding: '16px 18px', borderRadius: 12, display: 'grid', gap: 12 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span
          className="u-wash-accent u-accent u-bd-accent-soft" style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 99 }}
        >
          {icon} #{String(index + 1).padStart(2, '0')} · {cleanTitle}
        </span>
        <span
          className="u-wash-ok u-ok" style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 99, textTransform: 'capitalize' }}
        >
          {statusLabel}
        </span>
      </div>

      <div style={{ display: 'grid', gap: 4 }}>
        <div className="u-text" style={{ fontSize: 17, fontWeight: 800 }}>{project.name}</div>
        <div className="u-muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          👤 {profileName}
        </div>
        {project.clientName && project.clientName !== project.name ? (
          <div className="u-sec" style={{ fontSize: 12 }}>🏢 Client: {project.clientName}</div>
        ) : null}
      </div>

      <div
        className="u-s1 u-bd u-sec" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, padding: '8px 10px', borderRadius: 8, fontSize: 11.5 }}
      >
        <div><span className="u-muted">Powers</span><br /><strong>⚡ {enabledPowers}</strong></div>
        <div><span className="u-muted">Sources</span><br /><strong>📡 {sourceCount + monitorCount}</strong></div>
        <div><span className="u-muted">Created</span><br /><strong>{formatShortDate(project.createdAt)}</strong></div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '.06em' }}>
          {project.appId || 'slack'}
        </span>
        <button
          type="button"
          onClick={() => selectProjectFromNavbar(project.id, project.profileId)}
          className="u-bd-accent-soft u-wash-accent u-text" style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}
        >
          Open Card →
        </button>
      </div>
    </div>
  )
}
