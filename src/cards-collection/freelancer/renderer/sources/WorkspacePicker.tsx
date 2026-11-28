import React from 'react'

export interface ProfileWorkspaceOption {
  profileId: string
  profileEmail: string
  workspaceId: string
  workspaceName: string
}

interface WorkspacePickerProps {
  options: ProfileWorkspaceOption[]
  selectedKey: string // `${profileId}:${workspaceId}`
  onChange: (key: string) => void
  disabled?: boolean
}

export const WorkspacePicker: React.FC<WorkspacePickerProps> = ({
  options,
  selectedKey,
  onChange,
  disabled
}) => {
  if (options.length === 0) {
    return (
      <div
        style={{
          padding: 16,
          borderRadius: 8,
          backgroundColor: 'color-mix(in srgb, var(--danger) 8%, transparent)',
          border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)',
          fontSize: 13,
          color: 'var(--danger)'
        }}
      >
        No connected Slack workspaces found in your profiles. Log into Slack under your Google Profile in the sidebar first.
      </div>
    )
  }

  return (
    <div className="workspace-picker" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>
        Select Slack Workspace
      </label>
      <select
        value={selectedKey}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        style={{
          width: '100%',
          padding: '8px 12px',
          borderRadius: 6,
          backgroundColor: 'var(--field)',
          border: '1px solid var(--border-strong)',
          color: 'var(--text)',
          fontSize: 14,
          outline: 'none'
        }}
      >
        <option value="" disabled>
          -- Choose workspace --
        </option>
        {options.map((opt) => (
          <option key={`${opt.profileId}:${opt.workspaceId}`} value={`${opt.profileId}:${opt.workspaceId}`}>
            {opt.workspaceName} ({opt.profileEmail})
          </option>
        ))}
      </select>
    </div>
  )
}
