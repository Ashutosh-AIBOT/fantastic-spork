import { memo } from 'react'
import type { ProfileSidebarProps } from './profile-sidebar/props'
import { useProfileSidebar } from './profile-sidebar/use-profile-sidebar'
import { GoogleEmailBlock } from './profile-sidebar/GoogleEmailBlock'
import { NewCosmicBlock } from './profile-sidebar/NewCosmicBlock'
import { GlobalSidebarTree } from './profile-sidebar/GlobalSidebarTree'
import { useObservatory } from '../lib/cosmos'
import { useDashboardStore } from '../hooks/useDashboard'
import { isProfileHomeId } from '../../../shared/profile-home'

export const ProfileSidebar = memo(function ProfileSidebar(props: ProfileSidebarProps): React.JSX.Element {
  const c = useProfileSidebar(props)
  const view = useObservatory((s) => s.view)
  const selectedCardId = useDashboardStore((s) => s.cosmicSelectedCardId)
  const system = view === 'system' || isProfileHomeId(selectedCardId) // Profile Home is open: no Google sign-in, only that card
  return (
    <aside className="sidebar" aria-label="Profiles" style={{ paddingTop: '8px' }}>
      {system ? null : <GoogleEmailBlock c={c} />}
      <NewCosmicBlock c={c} />
      <GlobalSidebarTree c={c} />
    </aside>
  )
})
