import React from 'react'
import { useAgentWorkingHubModal } from './agent-working-hub-modal/useAgentWorkingHubModal'
import { AgentWorkingHubModalAddPlatformPanel1 } from './agent-working-hub-modal/AgentWorkingHubModalAddPlatformPanel1'
export * from './agent-working-hub-modal/parts'
import { AgentWorkingHubModalProps } from './agent-working-hub-modal/parts'

export const AgentWorkingHubModal: React.FC<AgentWorkingHubModalProps> = (props) => {
  const c = useAgentWorkingHubModal(props)
  const { open, onClose } = c
  if (!open) return null
  return (
    <div
      className="add-platform-backdrop"
      style={{ zIndex: 1200 }}
      data-testid="agent-working-hub-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <AgentWorkingHubModalAddPlatformPanel1 c={c} />
    </div>
  )
}
