import React, { useState, useEffect, useRef } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { AvatarMenuBody } from './avatar-menu/AvatarMenuBody'
import { useNavMode } from '../../lib/nav-mode'

interface ScopeAvatarMenuProps {
  activeCompany: Company | null
  companies: Company[]
  activeProfile: Profile | null
  profiles: Profile[]
  allProjects?: DashboardProject[]
  onSelectProject?: (projectId: string) => void
  activeProjectId?: string | null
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
  profiles,
  onSelectProfile,
  allProjects: _allProjects,
  onSelectProject: _onSelectProject,
  activeProjectId,
  onSelectCompany,
  onCreateCompany,
  onOpenObservability: _onOpenObservability,
  onOpenAddProfile,
  onOpenProfilesHub,
  onOpenSettings,
  onNewProject,
  onObserver,
  showProjectCards: _showProjectCards = true,
  onRenameProject: _onRenameProject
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
  const profileInitial = (profileName.trim().charAt(0) || '?').toUpperCase()
  const home = useNavMode((st) => st.mode) === 'home'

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
              <span>{home ? 'Home' : activeCompany?.name || 'My Working Space'}</span>
            </div>
          </div>

          <AvatarMenuBody
            activeCompany={activeCompany}
            companies={companies}
            activeProfile={activeProfile}
            profiles={profiles}
            onSelectProfile={onSelectProfile}
            allProjects={_allProjects}
            activeProjectId={activeProjectId}
            close={() => setIsOpen(false)}
            onSelectCompany={onSelectCompany}
            onSelectProject={_onSelectProject}
            onAddCompany={() => setShowAddCompanyModal(true)}
            onOpenAddProfile={onOpenAddProfile}
            onOpenProfilesHub={onOpenProfilesHub}
            onOpenSettings={onOpenSettings}
            onNewProject={onNewProject}
            onObserver={onObserver}
          />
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
