import { OmniboxBar } from '../components/browser/OmniboxBar'
import type { AppCtx } from './use-app'
import { useTopbarAdapter } from './use-topbar-adapter'

export function AppTopbar({ c }: { c: AppCtx }): React.JSX.Element | null {
  const props = useTopbarAdapter(c)
  return <OmniboxBar {...props} />
}
