// Split from the former monolithic shared contract (T04). Pure types/helpers, no Electron.
import { platformCaps, suiteShortName } from '../../suites'
import type { AppId } from './model'

export function appLabel(appId: AppId): string {
  return suiteShortName(appId)
}

/** Cleans up raw titles or legacy captured strings like "channel (Channel) - Workspace" into a clean workspace name. */
export function sanitizeWorkspaceName(raw?: string): string {
  if (!raw) return ''
  let cleaned = raw.replace(/\s+/g, ' ').trim()
  // Reject notification/badge patterns
  if (/\d+\s+new\s+items?/i.test(cleaned) || /^new\s+item/i.test(cleaned) || /^\(\d+\)/.test(cleaned)) {
    return ''
  }
  // Strip trailing " | Slack" or " - Slack"
  cleaned = cleaned.replace(/\s*[|—–-]\s*Slack\s*$/i, '').trim()
  // Strip Slack channel prefix pattern: "channel (Channel) - WorkspaceName" or "#channel - WorkspaceName"
  if (cleaned.includes(' - ')) {
    const parts = cleaned.split(' - ')
    cleaned = parts[parts.length - 1]!.trim()
  } else if (cleaned.includes(' | ')) {
    const parts = cleaned.split(' | ')
    cleaned = parts[parts.length - 1]!.trim()
  }
  return cleaned
}

export function sidebarAppLabel(appId: AppId): string {
  return appLabel(appId)
}

/** Apps with a single web session (no workspace tree) declare no workspaces. */
export function appSupportsWorkspaces(appId: AppId): boolean {
  return platformCaps(appId).hasWorkspaces
}
