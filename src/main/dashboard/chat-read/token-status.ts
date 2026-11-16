import type { DashboardChatTokenStatus, DashboardProject } from '../../../shared/dashboard-contract'
import { maskKey } from '../ai-settings-store'

export interface TokenStatusEnv {
  projectFor(projectId: string): Promise<DashboardProject | null>
  tokenFor(project: DashboardProject): Promise<string | null>
  scopesFor(project: DashboardProject, token: string): Promise<string[] | null>
}

const NOT_FOUND: DashboardChatTokenStatus = {
  connected: false, source: 'none', teamName: null, maskedToken: null, scopes: null, canSend: null, missingWriteScope: false
}

/** Slack token health for Settings: connection, granted scopes (best effort) and whether replies are possible. */
export async function chatTokenStatus(env: TokenStatusEnv, projectId: string): Promise<DashboardChatTokenStatus> {
  const project = await env.projectFor(projectId)
  if (!project) return NOT_FOUND
  const source = project.tokenSource === 'manual' ? 'manual' : 'oauth'
  const teamName = project.teamName ?? project.teamId ?? null
  const token = await env.tokenFor(project)
  if (!token) return { connected: false, source, teamName, maskedToken: null, scopes: null, canSend: false, missingWriteScope: false }
  const scopes = await env.scopesFor(project, token)
  const canSend = scopes === null ? null : scopes.includes('chat:write')
  return { connected: true, source, teamName, maskedToken: maskKey(token), scopes, canSend, missingWriteScope: canSend === false }
}
