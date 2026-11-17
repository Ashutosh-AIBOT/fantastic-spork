import React from 'react'
import { useTeamsControlModal } from './teams-control-modal/useTeamsControlModal'
import { TeamsControlModalAddPlatformPanel1 } from './teams-control-modal/TeamsControlModalAddPlatformPanel1'
export * from './teams-control-modal/parts'
import { TeamsControlModalProps } from './teams-control-modal/parts'

export function TeamsControlModal(props: TeamsControlModalProps) : React.JSX.Element | null {
  const c = useTeamsControlModal(props)
  const { open, onClose } = c
  if (!open) return null
  return (
    <div className="add-platform-backdrop" onClick={onClose} style={{ zIndex: 99999 }}>
      <TeamsControlModalAddPlatformPanel1 c={c} />
    </div>
  )
}
