import type {
  DashboardProject, DashboardSendMessagePayload, DashboardSendMessageResult, DashboardSource, ProjectSource
} from '../../../shared/dashboard-contract'
import type { ChatWorkspace, ChatWorkspaceContext } from '../chat-types'
import { checkAgentWrite } from '../../../xomni'
import { postViaDirectApiOrBrowser } from '../direct-dispatch-helper'
import { MISSING_SCOPE_MESSAGE, NOT_CONNECTED_MESSAGE, describeSlackSendFailure } from '../../../All-Scrapping/suites-collection/full-control/slack'
import { findChannel, findMonitor, findSourceWithChannel } from './channel-match'
import type { ChatSendEnv } from './env'

type Monitor = { channelId: string; channelName: string }

/** The watched channel the message goes to, or why it cannot go anywhere. */
function resolveMonitor(workspace: ChatWorkspace, owning: ProjectSource | undefined, ref: string): Monitor | undefined {
  const watched = findMonitor(workspace.monitors, ref)
  if (watched) return watched
  const ch = findChannel(owning, ref)
  return ch ? { channelId: ch.id, channelName: ch.name || ch.id } : undefined
}

/** Send to Slack: with the team token when allowed, else (or when it fails) through the Direct API / browser. */
export async function sendViaSlack(
  env: ChatSendEnv, project: DashboardProject, payload: DashboardSendMessagePayload, text: string
): Promise<DashboardSendMessageResult> {
  // Normalise both sides so name-based lookups work (e.g. "agentworkprojecttesting" matches Slack ID "C08ABC123")
  const owningSource = findSourceWithChannel(project.sources, payload.channelId, true)
  const source: DashboardSource = payload.source ?? (owningSource?.role === 'ours' ? 'ours' : 'client')
  const workspace = await env.workspaceFor(project, source, owningSource?.id)
  if (!workspace) {
    return { ok: false, code: 'not_connected', error: 'Our team workspace is not connected. Connect it in Global settings.' }
  }
  const monitor = resolveMonitor(workspace, owningSource, payload.channelId)
  if (!monitor) return { ok: false, code: 'channel_not_found', error: 'That channel is not watched by this project.' }

  if (payload.isAgent) {
    // One shared rule, checked on the OWNING source's entry (a stale duplicate cannot block it).
    const byRef = checkAgentWrite(project, payload.channelId, owningSource?.id)
    const perm = byRef.entry ? byRef : checkAgentWrite(project, monitor.channelId, owningSource?.id)
    if (!perm.allowed) {
      return { ok: false, code: 'permission_denied', error: `Agent write permission is disabled for #${monitor.channelName}. Enable it in Workspace Control.` }
    }
  }

  const token = workspace.token
  const browserSource =
    owningSource ??
    (project.sources ?? []).find(
      (s) => s.kind === 'browser' && s.enabled !== false &&
        (s.workspaceId === workspace.teamId || s.workspaceId === project.teamId || s.platform === 'slack')
    )
  const v = env.views
  const viaBrowser = async (): Promise<DashboardSendMessageResult> => {
    if (!browserSource) return { ok: false, code: 'missing_scope', error: MISSING_SCOPE_MESSAGE }
    return postViaDirectApiOrBrowser({
      project, browserSource, monitor, text, source, workspace, deltaStore: env.deltaStore,
      getViews: () => [
        v.find?.('slack', project.id, workspace.profileId),
        v.existingCard?.(project.id, 'slack'),
        v.existingBrowser?.(browserSource.profileId ?? project.profileId, 'slack')
      ],
      log: (m) => env.log(m),
      toChatMessage: env.toChatMessage
    })
  }

  // Priority 1: the user explicitly configured this card as browser_only
  if (project.sourcePreference === 'browser_only' && browserSource) return viaBrowser()
  if (!token) return browserSource ? viaBrowser() : { ok: false, code: 'not_connected', error: NOT_CONNECTED_MESSAGE }

  if (source === 'client') {
    const scopes = await env.scopesFor(project, token)
    if (scopes && scopes.length > 0 && !scopes.includes('chat:write')) {
      if (browserSource) return viaBrowser()
      return { ok: false, code: 'missing_scope', missingScope: 'chat:write', error: MISSING_SCOPE_MESSAGE }
    }
  }

  try {
    const sent = await env.pollerFactory().postMessage({ token, channelId: monitor.channelId, text })
    let context: ChatWorkspaceContext | null = null
    try {
      context = await env.workspaceContext(project, token, { profileId: workspace.profileId, teamId: workspace.teamId })
    } catch {
      // message still succeeded; names fall back to ids
    }
    const selfUserId = context?.selfUserId ?? (source === 'client' ? project.selfUserId : undefined) ?? undefined
    // Persist locally so the reply survives reloads and the next sync dedupes it.
    await env.deltaStore.appendMessages({
      profileId: workspace.profileId, teamId: workspace.teamId, channelId: monitor.channelId,
      channelName: monitor.channelName, source, messages: [{ ts: sent.ts, user: selfUserId, text }]
    })
    return {
      ok: true,
      message: env.toChatMessage(project, monitor, { ts: sent.ts, user: selfUserId, text }, context, source)
    }
  } catch (err) {
    let fallbackError: string | undefined
    if (browserSource) {
      env.log(`[dashboard] Token postMessage failed (${(err as Error)?.stack ?? String(err)}), falling back to browser/Direct API`)
      const fallback = await viaBrowser()
      if (fallback.ok) return fallback
      fallbackError = fallback.error // keep it: the user must see why the fallback failed too
    }
    const slackError = (err as Error & { slackError?: string }).slackError
    env.log(`[dashboard] send failed ${JSON.stringify({ projectId: project.id, channelId: monitor.channelId, workspaceId: workspace.teamId, slackError, fallbackError })}`)
    return { ok: false, ...describeSlackSendFailure({ channelName: monitor.channelName, slackError, fallbackError }) }
  }
}
