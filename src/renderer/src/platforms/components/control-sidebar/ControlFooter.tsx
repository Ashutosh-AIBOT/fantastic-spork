// Sticky footer with the Re-authenticate Workspace button.
import React from 'react'

export const ControlFooter: React.FC<{ onReauthenticate: () => void }> = ({ onReauthenticate }) => (
  /* Persistent Sticky Footer: Re-authenticate Workspace Button at the very bottom */
  <div
    style={{
      borderTop: '1px solid #282e39',
      padding: '12px 14px',
      background: '#141720',
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      flexShrink: 0
    }}
  >
    <button
      type="button"
      onClick={onReauthenticate}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        background: 'rgba(235, 87, 87, 0.12)',
        border: '1px solid rgba(235, 87, 87, 0.35)',
        color: '#ff6b6b',
        borderRadius: 6,
        padding: '7px 12px',
        fontSize: 11,
        fontWeight: 650,
        cursor: 'pointer',
        transition: 'all 0.15s ease'
      }}
      title="Re-open login flow to refresh cookies or multi-factor authentication"
    >
      <span>🔄</span>
      <span>Re-authenticate Workspace</span>
    </button>
    <span style={{ fontSize: 10, color: '#6e7681', textAlign: 'center' }}>
      Refresh session tokens, SSO login, or cookies
    </span>
  </div>
)
