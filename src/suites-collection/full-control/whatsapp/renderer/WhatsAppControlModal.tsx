import React from 'react'
import { useWhatsAppControlModal } from './whats-app-control-modal/useWhatsAppControlModal'
import { WhatsAppControlModalAddPlatformPanel1 } from './whats-app-control-modal/WhatsAppControlModalAddPlatformPanel1'
export * from './whats-app-control-modal/parts'
import { WhatsAppControlModalProps } from './whats-app-control-modal/parts'

export function WhatsAppControlModal(props: WhatsAppControlModalProps) : React.JSX.Element | null {
  const c = useWhatsAppControlModal(props)
  const { open, onClose } = c
  if (!open) return null
  return (
    <div className="add-platform-backdrop" onClick={onClose} style={{ zIndex: 99999 }}>
      <WhatsAppControlModalAddPlatformPanel1 c={c} />
    </div>
  )
}
