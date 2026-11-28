import type { ToolboxSettings } from '../settings'

export interface ConnectorAction { provider: string; operation: string; read: boolean }
/** The actions the pilot knows. GitHub is read-only; writes are listed so the settings page can show them as "needs approval" but they are never allowed by default. */
export const KNOWN_ACTIONS: readonly ConnectorAction[] = [
  { provider: 'github', operation: 'list_issues', read: true }, { provider: 'github', operation: 'get_issue', read: true }, { provider: 'github', operation: 'list_pull_requests', read: true },
  { provider: 'github', operation: 'get_file', read: true }, { provider: 'github', operation: 'search_repositories', read: true },
  { provider: 'github', operation: 'create_issue', read: false }, { provider: 'github', operation: 'create_comment', read: false }
]
export interface Policy { check: (provider: string, operation: string) => { allowed: boolean; needsApproval: boolean; reason?: string } }
/** Reads on an allow-listed action run; a write needs the owner's approval (and the allow-list entry); an unknown provider or operation is blocked. The whole connector is off unless its switch is on. */
export function buildPolicy(s: ToolboxSettings, allowed: readonly ConnectorAction[] = KNOWN_ACTIONS.filter((a) => a.read)): Policy {
  return {
    check(provider, operation) {
      if (!s.enabled || !s.tools.connector) return { allowed: false, needsApproval: false, reason: 'The connector is switched off.' }
      const known = KNOWN_ACTIONS.find((a) => a.provider === provider && a.operation === operation)
      if (!known) return { allowed: false, needsApproval: false, reason: 'That action is not known to the connector.' }
      if (!allowed.some((a) => a.provider === provider && a.operation === operation)) return { allowed: false, needsApproval: false, reason: 'That action is not on your allow-list.' }
      return { allowed: true, needsApproval: !known.read }
    }
  }
}
