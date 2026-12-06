/** Card control, as the card UI sees it: the tools agents can call and the actions waiting for approval. */

export interface CardToolInfo {
  name: string
  title: string
  description: string
  annotations: { readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean; openWorldHint: boolean }
}

export interface PendingApproval {
  id: string
  tool: string
  title: string
  args: Record<string, unknown>
  personId: string
  caller: string
  requestedAt: string
  expiresAt: string
}

export interface DecidedApproval extends PendingApproval {
  decision: 'approved' | 'rejected' | 'expired'
  decidedAt: string
  outcome?: { ok: boolean; result?: unknown; error?: string }
}

export interface ApprovalsState {
  pending: PendingApproval[]
  history: DecidedApproval[]
}

/** Something that can never be deleted by any cleanup. */
export interface ProtectedItemView {
  path: string
  reason: string
  addedAt: string
  source: 'default' | 'user'
}

/** An item a cleanup moved to the Cosmic trash; restorable until `purgeAfter`. */
export interface TrashItemView {
  id: string
  originalPath: string
  trashedAt: string
  reason: string
  by: string
  purgeAfter: string
}

export type HierarchyControllerRole = 'observer' | 'identity'

export interface HierarchyControllerConnect {
  role: HierarchyControllerRole
  label: string
  scopeDescription: string
  connect: { claude: string; agy: string; hermes: string; openclaw: string }
}

/** P15: what the card's MCP & access page shows. Never a token: only whether the card has its own. */
export interface McpCardStatus {
  cardId: string
  tokenPresent: boolean
  tools: Array<{ name: string; title: string; tier: 'read' | 'write' | 'act' | 'approve' }>
  connect: { claude: string; agy: string; hermes: string; openclaw: string }
  /** Present on L7 (Observer) and L8 (Identity) cards: a dedicated single MCP controlling the entire subtree. */
  hierarchyController?: HierarchyControllerConnect
  /** The project/phase/ticket/quality-gate tracker (agency-engine): one tracker for every project, so its connect snippets are the same on every card. */
  agencyEngine: { connect: { claude: string; agy: string; hermes: string; openclaw: string } }
}
