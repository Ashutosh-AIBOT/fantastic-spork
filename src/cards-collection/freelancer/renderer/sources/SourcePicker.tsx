import React from 'react'

export type SourceType = 'token' | 'browser' | 'both'

interface SourcePickerProps {
  value: SourceType
  onChange: (val: SourceType) => void
  disabled?: boolean
}

export const SourcePicker: React.FC<SourcePickerProps> = ({ value, onChange, disabled }) => {
  return (
    <div className="source-picker" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <label
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
          padding: 12,
          borderRadius: 8,
          border: `1px solid ${value === 'browser' ? 'var(--accent)' : 'var(--border)'}`,
          backgroundColor: value === 'browser' ? 'color-mix(in srgb, var(--accent) 8%, transparent)' : 'transparent',
          cursor: disabled ? 'not-allowed' : 'pointer'
        }}
      >
        <input
          type="radio"
          name="source-type"
          value="browser"
          checked={value === 'browser'}
          onChange={() => onChange('browser')}
          disabled={disabled}
          style={{ marginTop: 4 }}
        />
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text)' }}>
            Logged-in Slack Web Session (Recommended)
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
            Passively read messages from your logged-in Slack tab under your profile. No admin bot token or app install required.
          </div>
        </div>
      </label>

      <label
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
          padding: 12,
          borderRadius: 8,
          border: `1px solid ${value === 'token' ? 'var(--accent)' : 'var(--border)'}`,
          backgroundColor: value === 'token' ? 'color-mix(in srgb, var(--accent) 8%, transparent)' : 'transparent',
          cursor: disabled ? 'not-allowed' : 'pointer'
        }}
      >
        <input
          type="radio"
          name="source-type"
          value="token"
          checked={value === 'token'}
          onChange={() => onChange('token')}
          disabled={disabled}
          style={{ marginTop: 4 }}
        />
        <div>
          <div style={{ fontWeight: 600, color: 'var(--text)' }}>
            Official Slack App Token
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
            Connect via OAuth or Bot User OAuth token (xoxb-...) if your workspace administrator allows custom Slack apps.
          </div>
        </div>
      </label>
    </div>
  )
}
