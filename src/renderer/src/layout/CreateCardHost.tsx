import React from 'react'
import { CreateCardModal } from '../components/cards/CreateCardModal'
import { useDashboardStore } from '../hooks/useDashboard'
import { useCreateCardUi } from '../lib/create-card-ui'

/** The create-card window opened from the avatar menu, with the chosen card type preselected. Mount once in the app. */
export function CreateCardHost({ profileId }: { profileId: string }): React.JSX.Element | null {
  const { type, close } = useCreateCardUi()
  if (!type) return null
  return (
    <CreateCardModal
      key={type}
      isOpen
      initialType={type}
      profileId={profileId}
      onClose={close}
      onCardCreated={async () => { close(); await useDashboardStore.getState().loadSnapshot() }}
    />
  )
}
