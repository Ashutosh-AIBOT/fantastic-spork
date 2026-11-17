import { memo } from 'react'
import type { ProfileSidebarProps } from './profile-sidebar/props'
import { useProfileSidebar } from './profile-sidebar/use-profile-sidebar'
import { GoogleEmailBlock } from './profile-sidebar/GoogleEmailBlock'
import { NewCosmicBlock } from './profile-sidebar/NewCosmicBlock'
import { GlobalSidebarTree } from './profile-sidebar/GlobalSidebarTree'
import { BottomActions } from './profile-sidebar/BottomActions'

export const ProfileSidebar = memo(function ProfileSidebar(props: ProfileSidebarProps): React.JSX.Element {
  const c = useProfileSidebar(props)
  return (
    <aside className="sidebar" aria-label="Profiles" style={{ paddingTop: '8px' }}>
      <GoogleEmailBlock c={c} />
      <NewCosmicBlock c={c} />
      <GlobalSidebarTree c={c} />
      <BottomActions c={c} />
    </aside>
  )
})
