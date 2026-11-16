import type {
  DashboardChatPage, DashboardChatQueryPayload, DashboardProject, ProjectSource
} from '../../../shared/dashboard-contract'
import type { ChatRow, ChatWorkspace, ChatWorkspaceContext } from '../chat-types'
import type { DashboardDeltaStore } from '../delta-store'
import { compareTs } from '../delta-store'
import type { ChatSendEnv } from '../chat-send'
import { clampLimit, isDisplayable, selectChatPage } from './page'
import { toChatMessage } from './to-chat-message'

export type ChatReadEnv = Pick<ChatSendEnv, 'projectFor' | 'workspaceFor' | 'workspaceContext' | 'deltaStore'>
type Monitor = { channelId: string; channelName: string }

const strip = (v: string): string => v.replace(/^[#@]+/, '').toLowerCase()
const withoutYou = (v: string): string => v.replace(/\s*\(?you\)?$/i, '')
const EMPTY: DashboardChatPage = { messages: [], nextBeforeTs: null, hasMore: false }

/** Watched channels that the typed channel (id, #name, "name (you)") points at. */
function monitorsFor(workspace: ChatWorkspace, query: string): Monitor[] {
  if (!query) return workspace.monitors
  const target = strip(query)
  return workspace.monitors.filter((m) => {
    if (m.channelId === query || m.channelName === query) return true
    const name = strip(m.channelName)
    return name === target || strip(m.channelId) === target || withoutYou(name) === target || withoutYou(target) === name
  })
}

/** The source that lists this channel (matched by lower-cased id or name only). */
function sourceForChannel(project: DashboardProject, chId: string, chName?: string): ProjectSource | undefined {
  const id = chId.toLowerCase()
  const name = (chName || '').toLowerCase()
  return (project.sources ?? []).find((s) =>
    (s.channels ?? []).some((c) => {
      const cid = c.id.toLowerCase()
      const cname = c.name.toLowerCase()
      return cid === id || cname === id || (name && (cid === name || cname === name))
    })
  )
}

/** Stored messages of one channel; WhatsApp and Teams may have been stored under their alternate workspace id. */
async function loadDelta(store: DashboardDeltaStore, project: DashboardProject, workspace: ChatWorkspace, channelId: string, channelName?: string) {
  const src = sourceForChannel(project, channelId, channelName)
  const profileId = src?.profileId || workspace.profileId
  let teamId = src?.workspaceId || workspace.teamId
  if (!teamId && src?.platform === 'whatsapp') teamId = 'default'
  if (!teamId && src?.platform === 'teams') teamId = 'teams-home'
  let delta = await store.load(profileId, teamId, channelId)
  if (!delta && src?.platform === 'whatsapp') delta = await store.load(profileId, teamId === 'default' ? 'whatsapp-web' : 'default', channelId)
  if (!delta && src?.platform === 'teams') delta = await store.load(profileId, teamId === 'teams-home' ? 'default' : 'teams-home', channelId)
  return delta
}

export async function loadChatMessages(env: ChatReadEnv, payload: DashboardChatQueryPayload): Promise<DashboardChatPage> {
  const project = await env.projectFor(payload.projectId)
  if (!project) return EMPTY
  const source = payload.source ?? 'client'
  const workspace = await env.workspaceFor(project, source)
  if (!workspace) return EMPTY
  const query = (payload.channelId || '').trim()
  let monitors = monitorsFor(workspace, query)
  if (query && monitors.length === 0) {
    const direct = await loadDelta(env.deltaStore, project, workspace, query)
    if (direct) monitors = [{ channelId: query, channelName: direct.channel.name || query }]
    else {
      const target = strip(query)
      const fuzzy = workspace.monitors.find((m) => { const n = strip(m.channelName); return n.includes(target) || target.includes(n) })
      if (fuzzy) monitors = [fuzzy]
    }
  }
  const rows: ChatRow[] = []
  for (const monitor of monitors) {
    const delta = await loadDelta(env.deltaStore, project, workspace, monitor.channelId, monitor.channelName)
    for (const msg of delta?.messages ?? []) {
      if (isDisplayable(msg)) rows.push({ msg, channelId: monitor.channelId, channelName: monitor.channelName })
    }
  }
  rows.sort((a, b) => compareTs(a.msg.ts, b.msg.ts))
  const { page, hasMore, nextBeforeTs } = selectChatPage(rows, payload.beforeTs, clampLimit(payload.limit))
  let context: ChatWorkspaceContext | null = null
  try {
    if (workspace.token) context = await env.workspaceContext(project, workspace.token, { profileId: workspace.profileId, teamId: workspace.teamId })
  } catch {
    // names fall back to Slack ids
  }
  return { messages: page.map((row) => toChatMessage(project, row, row.msg, context, source)), nextBeforeTs, hasMore }
}
