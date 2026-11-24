import React from 'react'
import type { Profile } from '../../../shared/types'
import { NewCardWindow } from '../components/cards/NewCardWindow'
import { useDashboardStore } from '../hooks/useDashboard'
import { useProfileStore } from '../hooks/useProfiles'
import { useCreateCardUi } from '../lib/create-card-ui'

export interface CreateCardHostProps {
  /** The profiles of the current working space. */
  profiles: readonly Profile[]
  activeProfileId: string | null
  companyName?: string
  isBasicActive: boolean
  setToast: (msg: string | null) => void
  onAddProfile: () => void
}

/** The one create-card window, opened by every add-card button through `useCreateCardUi`. After creating, it opens the new card. Mount once in the app. */
export function CreateCardHost({ profiles, activeProfileId, companyName, isBasicActive, setToast, onAddProfile }: CreateCardHostProps): React.JSX.Element | null {
  const { type, close } = useCreateCardUi()
  if (!type) return null
  return (
    <NewCardWindow
      profiles={profiles}
      activeProfileId={activeProfileId}
      companyName={companyName}
      initialCardType={type}
      onAddProfile={onAddProfile}
      onClose={close}
      onCreated={(projectId) => {
        close()
        const dash = useDashboardStore.getState()
        if (isBasicActive) dash.setBasicNavigation(projectId, 'dashboard')
        else dash.setCosmicNavigation(dash.snapshot?.projects.find((p) => p.project.id === projectId)?.project.profileId || 'all', projectId)
        useProfileStore.getState().clearActiveApp()
        setToast('New Project Card created.')
      }}
    />
  )
}
