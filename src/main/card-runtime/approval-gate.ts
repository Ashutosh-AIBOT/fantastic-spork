export type ActionKind = 'publish' | 'send' | 'spend' | 'trade' | 'submit' | 'delete'

export interface ApprovalGateRequest {
  cardId: string
  kind: ActionKind
  title: string
  preview: string
  diff?: string
  autonomousEnabled?: boolean
}

export interface ApprovalGateDecision {
  requiresApproval: boolean
  summary: string
}

/** Enforces draft-first approval for irreversible/external card actions unless explicitly authorized. */
export function evaluateApprovalGate(req: ApprovalGateRequest): ApprovalGateDecision {
  const highRisk = req.kind === 'spend' || req.kind === 'trade' || req.kind === 'delete'
  if (req.autonomousEnabled && !highRisk) {
    return { requiresApproval: false, summary: `Autonomous policy enabled for ${req.kind}: ${req.title}` }
  }
  return {
    requiresApproval: true,
    summary: `[Approval required · ${req.kind}] ${req.title}${req.preview ? ` — ${req.preview.slice(0, 180)}` : ''}`
  }
}
