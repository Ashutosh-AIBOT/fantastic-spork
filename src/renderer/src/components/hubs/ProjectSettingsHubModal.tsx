import React from 'react'
import { useProjectSettingsHubModal } from './project-settings-hub-modal/useProjectSettingsHubModal'
import { ProjectSettingsHubModalAddPlatformPanel1 } from './project-settings-hub-modal/ProjectSettingsHubModalAddPlatformPanel1'
export * from './project-settings-hub-modal/parts'
import { ProjectSettingsHubModalProps } from './project-settings-hub-modal/parts'

export const ProjectSettingsHubModal: React.FC<ProjectSettingsHubModalProps> = (props) => {
  const c = useProjectSettingsHubModal(props)
  const { open, onClose } = c
  if (!open) return null
  return (
    <div
      className="add-platform-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300
      }}
      data-testid="project-settings-hub-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <ProjectSettingsHubModalAddPlatformPanel1 c={c} />
    </div>
  )
}
