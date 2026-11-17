import React, { useState, useEffect, useRef } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'
import type { DashboardProject } from '../../../../shared/dashboard-contract'

interface ScopeAvatarMenuProps {
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  profiles: Profile[]
  allProjects?: DashboardProject[]
  onSelectProject?: (projectId: string) => void
  onSelectCompany: (company: Company) => void
  onCreateCompany: (name: string) => Promise<void>
  onSelectProfile: (profile: Profile) => void
  onOpenObservability?: () => void
  onOpenAddProfile?: () => void
  onOpenProfilesHub?: () => void
  onOpenSettings?: () => void
  onNewProject?: () => void
  onObserver?: () => void
  showProjectCards?: boolean
  onRenameProject?: (projectId: string, newName: string) => Promise<void>
  sidebarButtons?: {
    newProject?: boolean
    newProfile?: boolean
    observer?: boolean
    profilesHub?: boolean
  }
}


export const ScopeAvatarMenu: React.FC<ScopeAvatarMenuProps> = ({
  activeCompany,
  companies = [],
  activeProfile,
  allProjects: _allProjects,
  onSelectProject: _onSelectProject,
  onSelectCompany,
  onCreateCompany,
  onOpenObservability,
  onOpenAddProfile,
  onOpenProfilesHub,
  onOpenSettings,
  onNewProject,
  onObserver,
  showProjectCards: _showProjectCards = true,
  onRenameProject: _onRenameProject,
  // The avatar menu's action buttons are permanent: all four are shown unless a caller passes its own choice.
  sidebarButtons = { newProject: true, newProfile: true, observer: true, profilesHub: true }
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false)
  const [newCompanyName, setNewCompanyName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent): void => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [isOpen])

  const handleCreateCompanySubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!newCompanyName.trim()) return
    setIsSubmitting(true)
    setError(null)
    try {
      await onCreateCompany(newCompanyName.trim())
      setNewCompanyName('')
      setShowAddCompanyModal(false)
      setIsOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create working space')
    } finally {
      setIsSubmitting(false)
    }
  }

  const profileName = activeProfile?.customName || activeProfile?.displayName || 'Work'
  const profileInitial = profileName.charAt(0).toUpperCase()

  return (
    <div style={{ position: 'relative', display: 'inline-block' }} ref={dropdownRef}>
      {/* Chrome Image 4 Circular Profile Avatar Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="cosmic-profile-avatar-btn"
        title={`Profile: ${profileName} (${activeCompany?.name || 'Working Space'})`}
        aria-label="Profile and account menu"
      >
        <span>{profileInitial}</span>
      </button>

      {/* Chrome Image 2 Profile Popover Card */}
      {isOpen && (
        <div className="cosmic-profile-popover" role="menu">
          {/* Active Profile Header Card */}
          <div className="cosmic-popover-header">
            <div className="cosmic-popover-avatar-big">
              {profileInitial}
            </div>
            <div className="cosmic-popover-name">{profileName}</div>
            <div className="cosmic-popover-company-badge">
              <span>🏢</span>
              <span>{activeCompany?.name || 'My Working Space'}</span>
            </div>
          </div>

          {/* Quick Actions (All 6 Action Buttons from Global Settings) */}
          <div className="cosmic-popover-section">
            <div className="cosmic-popover-section-title">Quick Actions</div>

            {/* 1. Permanent Anchor: ⚙️ Settings */}
            {onOpenSettings && (
              <button
                type="button"
                className="cosmic-popover-item"
                onClick={() => {
                  setIsOpen(false)
                  onOpenSettings()
                }}
              >
                <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>⚙️</span>
                <span style={{ flex: 1 }}>Settings</span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>Ctrl+,</span>
              </button>
            )}

            {/* 2. 🌐 + Website */}

            {/* 3. 📁 + Freelancer Project Card */}
            {sidebarButtons.newProject !== false && onNewProject && (
              <button
                type="button"
                className="cosmic-popover-item"
                onClick={() => {
                  setIsOpen(false)
                  onNewProject()
                }}
              >
                <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>📁</span>
                <span style={{ flex: 1 }}>+ Freelancer Project Card</span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>+Proj</span>
              </button>
            )}

            {/* 4. 👤 + Profile */}
            {sidebarButtons.newProfile !== false && onOpenAddProfile && (
              <button
                type="button"
                className="cosmic-popover-item"
                onClick={() => {
                  setIsOpen(false)
                  onOpenAddProfile()
                }}
              >
                <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>👤</span>
                <span style={{ flex: 1 }}>+ Profile</span>
              </button>
            )}

            {/* 5. 🔭 Observer */}
            {sidebarButtons.observer !== false && onObserver && (
              <button
                type="button"
                className="cosmic-popover-item"
                onClick={() => {
                  setIsOpen(false)
                  onObserver()
                }}
              >
                <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>🔭</span>
                <span style={{ flex: 1 }}>Observer</span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>Live</span>
              </button>
            )}

            {/* 6. 👥 Profiles Hub */}
            {sidebarButtons.profilesHub !== false && (
              <button
                type="button"
                className="cosmic-popover-item"
                onClick={() => {
                  setIsOpen(false)
                  if (onOpenProfilesHub) onOpenProfilesHub()
                  else onOpenSettings?.()
                }}
              >
                <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>👥</span>
                <span style={{ flex: 1 }}>Profiles Hub</span>
              </button>
            )}
          </div>

          {/* Profile & Company Tools */}
          <div className="cosmic-popover-section">
            <button
              type="button"
              className="cosmic-popover-item"
              onClick={() => {
                setIsOpen(false)
                onOpenSettings?.()
              }}
            >
              <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>🔑</span>
              <span>Passwords and autofill</span>
            </button>
            <button
              type="button"
              className="cosmic-popover-item"
              onClick={() => {
                setIsOpen(false)
                onOpenSettings?.()
              }}
            >
              <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>✏️</span>
              <span>Customise profile</span>
            </button>
            {onOpenObservability && (
              <button
                type="button"
                className="cosmic-popover-item"
                onClick={() => {
                  setIsOpen(false)
                  onOpenObservability()
                }}
              >
                <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>📊</span>
                <span>Working Space Observability</span>
              </button>
            )}
          </div>

          {/* Companies Section (Directly Listed) */}
          <div className="cosmic-popover-section">
            <div
              className="cosmic-popover-section-title"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <span>Working Spaces</span>
              <button
                type="button"
                onClick={() => setShowAddCompanyModal(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#818cf8',
                  fontSize: '11px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  padding: '0 4px'
                }}
                title="Create new working space"
              >
                + New Working Space
              </button>
            </div>
            {companies.map((c) => {
              const isActive = c.id === activeCompany?.id
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`cosmic-popover-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    onSelectCompany(c)
                    setIsOpen(false)
                  }}
                  style={{
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? '#fff' : '#cbd5e1'
                  }}
                >
                  <span className="cosmic-icon-sm" style={{ display: 'inline-flex' }}>🏢</span>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.name}
                  </span>
                  {isActive && (
                    <span style={{ fontSize: '11px', color: '#818cf8', fontWeight: 700 }}>✓</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* 1-Field "Add Working Space" Modal (Settled in Grilling Round) */}
      {showAddCompanyModal && (
        <div className="cosmic-modal-overlay">
          <div className="cosmic-modal-card">
            <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '6px', color: '#FFFFFF' }}>
              Create New Working Space
            </h3>
            <p style={{ fontSize: '12px', color: '#8C94A6', marginBottom: '16px' }}>
              Enter the working space name. All profiles, project cards, and observability will be isolated to this working space.
            </p>

            <form onSubmit={handleCreateCompanySubmit}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#A0A8BA', marginBottom: '6px' }}>
                  COMPANY NAME
                </label>
                <input
                  type="text"
                  placeholder="e.g. Acme Corporation"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  className="cosmic-input"
                  autoFocus
                  required
                />
              </div>

              {error && (
                <div style={{ color: '#EF4444', fontSize: '12px', marginBottom: '12px' }}>
                  {error}
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowAddCompanyModal(false)}
                  className="cosmic-btn-secondary"
                  style={{ width: 'auto', padding: '8px 16px' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !newCompanyName.trim()}
                  className="cosmic-btn-primary"
                  style={{ width: 'auto', padding: '8px 18px', opacity: isSubmitting || !newCompanyName.trim() ? 0.6 : 1 }}
                >
                  {isSubmitting ? 'Creating...' : 'Create Working Space'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
