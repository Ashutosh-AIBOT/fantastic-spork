// Resize handle plus the header: platform icon, title, Connected badge, workspace name, close.
import React from 'react'
import type { DashboardProject } from '../../../../../shared/dashboard-contract'
import { AppIcon } from '../../../components/AppIcon'
import type { AppId } from '../../../../../shared/types'

interface Props {
  platformTitle: string
  iconAppId: AppId
  project: DashboardProject
  onClose: () => void
  onResizeStart: (e: React.MouseEvent) => void
}

export const ControlHeader: React.FC<Props> = ({
  platformTitle,
  iconAppId,
  project,
  onClose,
  onResizeStart
}) => (
  <>
    {/* Drag handle on left edge */}
    <div
      onMouseDown={onResizeStart}
      style={{
        position: 'absolute',
        top: 0,
        left: -4,
        width: 8,
        height: '100%',
        cursor: 'col-resize',
        zIndex: 20
      }}
      title="Drag to resize control sidebar"
    />

    {/* Header */}
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 14px',
        borderBottom: '1px solid #282e39',
        background: '#1a1e28'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <AppIcon appId={iconAppId} size={18} />
        <div style={{ minWidth: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontWeight: 650, fontSize: 13, color: '#f0f6fc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {platformTitle}
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 10,
                fontWeight: 600,
                color: '#3fb950',
                background: 'rgba(63, 185, 80, 0.15)',
                padding: '1px 6px',
                borderRadius: 10
              }}
            >
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#3fb950' }} />
              Connected
            </span>
          </div>
          <div style={{ fontSize: 11, color: '#8b949e', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {project.teamName || project.name || 'Workspace'}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#8b949e',
          fontSize: 15,
          cursor: 'pointer',
          padding: '4px 6px',
          borderRadius: 4,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        title="Close control sidebar"
        aria-label="Close sidebar"
      >
        ✕
      </button>
    </div>
  </>
)
