import React, { useMemo, useState } from 'react'
import { useProfileStore } from '../../../renderer/src/hooks/useProfiles'

export type ProfileCreationMode = 'under_global' | 'individual' | 'both'

interface NewProfileModalProps {
  open: boolean
  onClose: () => void
  onCreate: (
    name: string,
    email: string,
    mode: ProfileCreationMode,
    forceReauth?: boolean
  ) => Promise<void>
  initialEmail?: string
  showScopeSelector?: boolean
}

export function NewProfileModal({
  open,
  onClose,
  onCreate,
  initialEmail,
  showScopeSelector = false
}: NewProfileModalProps): React.JSX.Element | null {
  const profiles = useProfileStore((s) => s.profiles)
  const [mode, setMode] = useState<ProfileCreationMode>('both')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [forceReauth, setForceReauth] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Sync initialEmail if provided when opening
  React.useEffect(() => {
    if (open && initialEmail) {
      setEmail(initialEmail)
    }
  }, [open, initialEmail])

  // Only treat as existing if genuinely signed in and visible
  const existingProfile = useMemo(() => {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !trimmed.includes('@')) return null
    return (
      profiles.find(
        (p) =>
          p.displayName.trim().toLowerCase() === trimmed &&
          p.googleAuthStatus === 'signed-in' &&
          !p.hiddenInSidebar
      ) || null
    )
  }, [email, profiles])

  if (!open) return null

  const handleClose = () => {
    setName('')
    setEmail('')
    setMode('both')
    setForceReauth(false)
    setError(null)
    setSubmitting(false)
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Please enter a name for this profile or account')
      return
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address')
      return
    }
    setError(null)
    setSubmitting(true)
    const n = name.trim()
    const em = email.trim()
    const m = mode
    const reauth = forceReauth
    handleClose()
    try {
      await onCreate(n, em, m, reauth)
    } catch (err: any) {
      console.error('Failed to create/auth profile:', err)
    }
  }

  return (
    <div
      className="platform-settings-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
      style={{ zIndex: 1300 }}
    >
      <div
        className="platform-settings-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Add Profile or Account"
        style={{
          width: '560px',
          maxWidth: '94vw',
          backgroundColor: 'var(--surface-2)',
          borderRadius: '12px',
          border: '1px solid var(--border)',
          boxShadow: '0 25px 50px -12px var(--scrim)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <header
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--surface-1)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '18px' }}>👤</span>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text)' }}>
              Add Profile or Account
            </h3>
          </div>
          <button
            type="button"
            className="btn ghost"
            onClick={handleClose}
            style={{ color: 'var(--text-muted)', fontSize: '13px' }}
          >
            ✕
          </button>
        </header>

        <form onSubmit={handleSubmit} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div style={{ padding: '8px 12px', background: 'color-mix(in srgb, var(--danger) 15%, transparent)', color: 'var(--danger)', borderRadius: '6px', fontSize: '13px' }}>
              {error}
            </div>
          )}

          {/* Mode Selector: 3 Creation Scopes (Both, Global, Individual) */}
          {showScopeSelector && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)' }}>
                  Account Creation Scope:
                </label>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  (Observer is managed from sidebar)
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setMode('both')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: mode === 'both' ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                    background: mode === 'both' ? 'color-mix(in srgb, var(--accent) 15%, transparent)' : 'var(--surface-2)',
                    color: mode === 'both' ? 'var(--text)' : 'var(--text-muted)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '12px', marginBottom: '4px', color: mode === 'both' ? 'var(--text)' : 'var(--text-secondary)' }}>
                    🌟 Both (Recommended)
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                    Usable in both Global pool & Individual project list.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('under_global')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: mode === 'under_global' ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                    background: mode === 'under_global' ? 'color-mix(in srgb, var(--accent) 15%, transparent)' : 'var(--surface-2)',
                    color: mode === 'under_global' ? 'var(--text)' : 'var(--text-muted)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '12px', marginBottom: '4px', color: mode === 'under_global' ? 'var(--text)' : 'var(--text-secondary)' }}>
                    🌐 Global Accounts
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                    Shared company pool for all project cards.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('individual')}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: mode === 'individual' ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                    background: mode === 'individual' ? 'color-mix(in srgb, var(--accent) 15%, transparent)' : 'var(--surface-2)',
                    color: mode === 'individual' ? 'var(--text)' : 'var(--text-muted)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '12px', marginBottom: '4px', color: mode === 'individual' ? 'var(--text)' : 'var(--text-secondary)' }}>
                    👤 Individual Only
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', lineHeight: 1.3 }}>
                    Dedicated client profile that owns cards.
                  </div>
                </button>
              </div>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Account / Profile Name
            </label>
            <input
              type="text"
              placeholder="e.g. Alex, Agency Global, Client Team"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '6px',
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: '13px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Email Address
            </label>
            <input
              type="email"
              placeholder="e.g. name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '6px',
                background: 'var(--surface-2)',
                border: existingProfile && !forceReauth ? '1px solid var(--info)' : '1px solid var(--border)',
                color: 'var(--text)',
                fontSize: '13px',
                boxSizing: 'border-box'
              }}
            />
            {existingProfile && !forceReauth ? (
              <div
                style={{
                  marginTop: '8px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  background: 'color-mix(in srgb, var(--info) 8%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--info) 25%, transparent)'
                }}
              >
                <div style={{ fontSize: '12px', color: 'var(--info)', lineHeight: 1.4 }}>
                  ℹ️ <b>Active Account Found</b>: <code>{existingProfile.displayName}</code> is already authenticated (labeled as &ldquo;{existingProfile.customName || existingProfile.displayName}&rdquo;).
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setForceReauth(true)}
                    style={{
                      background: 'color-mix(in srgb, var(--info) 15%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--info) 40%, transparent)',
                      color: 'var(--info)',
                      borderRadius: '4px',
                      padding: '4px 10px',
                      fontSize: '11px',
                      cursor: 'pointer',
                      fontWeight: 500
                    }}
                  >
                    🔄 Re-authenticate in Google
                  </button>
                </div>
              </div>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                Chrome will open to verify Google session and 2SV before activating.
              </span>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button type="button" className="btn ghost" onClick={handleClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting}>
              {submitting
                ? 'Connecting…'
                : existingProfile && !forceReauth
                  ? 'Update & Link Account'
                  : 'Add Account & Verify'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
