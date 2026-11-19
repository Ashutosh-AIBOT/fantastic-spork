// The one hook of the WhatsApp control page: composes state, discovery, toggles and actions into the object `c` the screens read.
import type { ControlHost } from '../../../../../../components/kit'
import type { DashboardProject, ProjectSource } from '../../../../../../shared/dashboard-contract'
import { useControlState } from './use-control-state'
import { useChannelDiscovery } from './use-channel-discovery'
import { useEmbedHidden } from './use-embed-hidden'
import { useChannelView } from './use-channel-view'
import { useChannelToggles } from './use-channel-toggles'
import { useControlActions } from './use-control-actions'

export interface WhatsAppControlPageProps {
  open: boolean
  onClose: () => void
  project: DashboardProject
  source: ProjectSource
  onSaved?: () => void
  host: ControlHost
}

export function useControlModal(props: WhatsAppControlPageProps) {
  const { open, onClose, project, source, onSaved, host } = props
  const syncNow = host.useStore((s) => s.syncNow)
  const updateSource = host.useStore((s) => s.updateSource)
  const loadSnapshot = host.useStore((s) => s.loadSnapshot)

  const state = useControlState(source)
  useChannelDiscovery(open, project, source, state)
  useEmbedHidden(open)
  const view = useChannelView(state.channels, state.channelSearch)
  const toggles = useChannelToggles(state.channels, state)
  const actions = useControlActions(project, source, onSaved, { syncNow, updateSource, loadSnapshot }, state)

  return { open, onClose, project, source, onSaved, host, syncNow, updateSource, loadSnapshot, ...state, ...view, ...toggles, ...actions }
}

export type WhatsAppControlCtx = ReturnType<typeof useControlModal>
