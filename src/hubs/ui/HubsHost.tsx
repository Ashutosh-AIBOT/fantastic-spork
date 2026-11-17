import React from 'react'
import { HubsModal } from './HubsModal'
import { useHubsUi } from './hubs-ui-store'

/** Mount once in the app: shows the hubs window when a button asks for it. */
export function HubsHost({ companyId, readOnly }: { companyId: string; readOnly?: boolean }): React.JSX.Element {
  const { open, hide } = useHubsUi()
  return <HubsModal open={open} onClose={hide} companyId={companyId} readOnly={readOnly} />
}
