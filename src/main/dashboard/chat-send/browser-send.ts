import type { WebContentsView } from 'electron'
import type {
  DashboardProject, DashboardSendMessagePayload, DashboardSendMessageResult, ProjectSource, ProjectSourceChannel
} from '../../../shared/dashboard-contract'
import { canAgentWrite } from '../../../xomni'
import type { ChatSendEnv } from './env'

interface BrowserReader {
  initialize(): Promise<void>
  selectChat?(id: string, name?: string): Promise<boolean>
  postMessage(id: string, text: string, name?: string): Promise<boolean>
  dispose(): void
}
type ReaderOptions = { profileId: string; projectId: string; existingView: WebContentsView | null }

/** What differs between the two browser-based platforms; everything else is shared. */
interface BrowserPlatform {
  app: 'whatsapp' | 'teams'
  defaultTeamId: string
  postFailed: string
  /** WhatsApp must open the chat first (with one retry); Teams posts straight away. */
  openChat: boolean
  openFailed(name: string): string
  create(options: ReaderOptions): Promise<BrowserReader>
  post(reader: BrowserReader, id: string, text: string, name: string): Promise<boolean>
}

export const WHATSAPP: BrowserPlatform = {
  app: 'whatsapp', defaultTeamId: 'default', postFailed: 'Failed to post message to WhatsApp Web.', openChat: true,
  openFailed: (name) => `Could not open conversation with ${name} on WhatsApp Web.`,
  create: async (o) => new (await import('../../../All-Scrapping/suites-collection/full-control/whatsapp')).WhatsAppReaderView(o),
  post: (r, id, text, name) => r.postMessage(id, text, name)
}
export const TEAMS: BrowserPlatform = {
  app: 'teams', defaultTeamId: 'teams-home', postFailed: 'Failed to post message to Microsoft Teams.', openChat: false,
  openFailed: () => '',
  create: async (o) => new (await import('../../../All-Scrapping/suites-collection/full-control/teams')).TeamsReaderView(o),
  post: (r, id, text) => r.postMessage(id, text)
}

export interface BrowserSendInput {
  env: ChatSendEnv
  platform: BrowserPlatform
  project: DashboardProject
  source: ProjectSource
  channel: ProjectSourceChannel | undefined
  payload: DashboardSendMessagePayload
  text: string
}

/** Post a message through the WhatsApp Web or Teams page and record it locally. */
export async function sendViaBrowser(input: BrowserSendInput): Promise<DashboardSendMessageResult> {
  const { env, platform, project, source, channel, payload, text } = input
  const id = channel?.id || payload.channelId
  const name = channel?.name || payload.channelId
  if (payload.isAgent && channel && !canAgentWrite(channel)) {
    return { ok: false, code: 'permission_denied', error: `Agent write permission is disabled for #${name}. Enable it in Workspace Control.` }
  }
  try {
    const profileId = source.profileId || project.profileId
    const v = env.views
    const existingView =
      v.find?.(platform.app, project.id, profileId) ?? v.existingBrowser?.(profileId, platform.app) ??
      v.existingCard?.(project.id, platform.app) ?? v.orCreateCard?.(project.id, platform.app) ?? null
    const reader = await platform.create({ profileId, projectId: project.id, existingView })
    if (!existingView) await reader.initialize()
    const release = (): void => { if (!existingView) reader.dispose() }
    if (platform.openChat) {
      let selected = await reader.selectChat?.(id, name)
      if (!selected) {
        await new Promise((r) => setTimeout(r, 400))
        selected = await reader.selectChat?.(id, name)
      }
      if (!selected) { release(); return { ok: false, code: 'browser_error', error: platform.openFailed(name) } }
    }
    const ok = await platform.post(reader, id, text, name)
    release()
    if (!ok) return { ok: false, code: 'browser_error', error: platform.postFailed }
    const ts = `${(Date.now() / 1000).toFixed(6)}`
    const role = source.role ?? 'client'
    await env.deltaStore.appendMessages({
      profileId, teamId: source.workspaceId || platform.defaultTeamId, channelId: id, channelName: name, source: role,
      messages: [{ ts, user: 'You', text }]
    })
    env.invalidateActivityCache(project.id)
    return { ok: true, message: { channelId: id, channelName: name, source: role, ts, userId: 'me', userName: 'You', text, atIso: new Date().toISOString(), isMine: true } }
  } catch (err) {
    return { ok: false, code: 'browser_error', error: err instanceof Error ? err.message : String(err) }
  }
}
