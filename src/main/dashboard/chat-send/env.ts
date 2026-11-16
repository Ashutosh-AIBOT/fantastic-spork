import type { AppId } from '../../../shared/types'
import type { WebContentsView } from 'electron'
import type {
  DashboardChatMessage,
  DashboardProject,
  DashboardSource
} from '../../../shared/dashboard-contract'
import type { DashboardDeltaStore, DashboardStoredMessage } from '../delta-store'
import type { ChatPoller, ChatWorkspace, ChatWorkspaceContext } from '../chat-types'

/** Everything sending a chat message needs from the chat service, as one small injectable surface. */
export interface ChatSendEnv {
  projectFor(projectId: string): Promise<DashboardProject | null>
  workspaceFor(project: DashboardProject, source: DashboardSource, owningSourceId?: string): Promise<ChatWorkspace | null>
  workspaceContext(
    project: DashboardProject,
    token: string,
    identity?: { profileId: string; teamId: string; label?: string }
  ): Promise<ChatWorkspaceContext>
  scopesFor(project: DashboardProject, token: string): Promise<string[] | null>
  pollerFactory(): ChatPoller
  deltaStore: DashboardDeltaStore
  log(msg: string): void
  toChatMessage(
    project: DashboardProject,
    row: { channelId: string; channelName: string },
    msg: DashboardStoredMessage,
    context: ChatWorkspaceContext | null,
    source: DashboardSource
  ): DashboardChatMessage
  invalidateActivityCache(projectId?: string): void
  views: {
    find?: (appId: AppId, projectId?: string, profileId?: string) => WebContentsView | null
    existingBrowser?: (profileId: string, appId: AppId) => WebContentsView | null
    existingCard?: (projectId: string, appId: AppId) => WebContentsView | null
    orCreateCard?: (projectId: string, appId: AppId) => WebContentsView | null
  }
}
