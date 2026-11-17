import React from 'react'
import { useAgentPromptHubModal } from './agent-prompt-hub-modal/useAgentPromptHubModal'
import { AgentPromptHubModalAddPlatformPanel1 } from './agent-prompt-hub-modal/AgentPromptHubModalAddPlatformPanel1'
export * from './agent-prompt-hub-modal/parts'
import { AgentPromptHubModalProps } from './agent-prompt-hub-modal/parts'

export const AgentPromptHubModal: React.FC<AgentPromptHubModalProps> = (props) => {
  const c = useAgentPromptHubModal(props)
  const { open, onClose } = c
  if (!open) return null
  return (
    <div
      className="add-platform-backdrop"
      style={{ zIndex: 1200 }}
      data-testid="agent-prompt-hub-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <AgentPromptHubModalAddPlatformPanel1 c={c} />
    </div>
  )
}
