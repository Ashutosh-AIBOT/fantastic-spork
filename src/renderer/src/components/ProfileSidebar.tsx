import { memo } from 'react'
import type { ProfileSidebarProps } from './profile-sidebar/props'
import { useProfileSidebar } from './profile-sidebar/use-profile-sidebar'
import { GoogleEmailBlock } from './profile-sidebar/GoogleEmailBlock'
import { NewCosmicBlock } from './profile-sidebar/NewCosmicBlock'
import { GlobalSidebarTree } from './profile-sidebar/GlobalSidebarTree'
import { useObservatory } from '../lib/cosmos'

export const ProfileSidebar = memo(function ProfileSidebar(props: ProfileSidebarProps): React.JSX.Element {
  const c = useProfileSidebar(props)
  const system = useObservatory((s) => s.view) === 'system'
  return (
    <aside className="sidebar" aria-label="Profiles" style={{ paddingTop: '8px' }}>
      {system ? null : <GoogleEmailBlock c={c} />}
      <NewCosmicBlock c={c} />
      <GlobalSidebarTree c={c} />
    </aside>
  )
})
