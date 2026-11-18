import React, { useState, useEffect, useRef } from 'react'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'
import type { DashboardProject } from '../../../../shared/dashboard-contract'
import { AvatarMenuBody } from './avatar-menu/AvatarMenuBody'
import { useHomeView } from '../../lib/cosmos'
import { NewWorkspaceWindow } from './nav-mode/NewWorkspaceWindow'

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

  const profileName = activeProfile?.customName || activeProfile?.displayName || 'Work'
  const profileInitial = (profileName.trim().charAt(0) || '?').toUpperCase()
  const home = useHomeView()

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

      {showAddCompanyModal && <NewWorkspaceWindow onCreate={async (name) => { await onCreateCompany(name); setIsOpen(false) }} onClose={() => setShowAddCompanyModal(false)} />}
    </div>
  )
}
