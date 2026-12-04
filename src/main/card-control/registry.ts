import { isToolAllowedByRole, resolveRolePolicy } from '../../shared/card-roles'
import { ApprovalQueue, type DecidedApproval, type PendingApproval } from './approvals'
import type { CardTool, McpToolListing, ToolArgs, ToolContext, ToolOutcome } from './types'
import { validateArgs } from './validate'

export interface AuditEntry {
  tool: string
  tier: CardTool['tier']
  personId: string
  caller: string
  status: 'done' | 'queued' | 'error' | 'approved' | 'rejected'
  /** Argument names only — values can be long or private and stay out of the log. */
  argKeys: string[]
  /** P15: the card session the call came from, when it was one. */
  cardId?: string
  error?: string
}

/**
 * P15: which tools a session may use. A person session (no card) and a card session on The Void (L1) or a Profile Home
 * (L11) get every tool; any other card gets the card pack only, scoped to itself and the cards inside it.
 */
export function toolAllowed(t: Pick<CardTool, 'cardPack'> & Partial<Pick<CardTool, 'name'>>, ctx: Pick<ToolContext, 'card'>): boolean {
  const policy = resolveRolePolicy(ctx.card)
  if (!isToolAllowedByRole(t.name, policy)) return false
  if (ctx.card?.hierarchy === 'observer' && ctx.card.level === 'L7') return true
  if (ctx.card?.hierarchy === 'identity' && ctx.card.level === 'L8') return true
  return Boolean(t.cardPack) || !ctx.card || ctx.card.level === 'L1' || ctx.card.level === 'L11'
}

export interface CardControl {
  list: () => McpToolListing[]
  /** The tools this session may call (what MCP `tools/list` shows it). */
  listFor: (ctx: Pick<ToolContext, 'card'>) => McpToolListing[]
  /** The same tools with their real tier, for the card's MCP & access page. */
  tiersFor: (ctx: Pick<ToolContext, 'card'>) => Array<{ name: string; title: string; tier: CardTool['tier'] }>
  call: (name: string, rawArgs: unknown, ctx: ToolContext) => Promise<ToolOutcome>
  approvals: () => { pending: PendingApproval[]; history: DecidedApproval[] }
  /** Proposes an approval item from trusted main-process services (e.g. evening research). */
  propose?: (tool: string, title: string, args: ToolArgs, ctx: ToolContext) => PendingApproval
  /** Only the card UI calls this (over IPC). There is no HTTP or MCP route to it. */
  decide: (approvalId: string, approved: boolean) => Promise<DecidedApproval>
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e))

function listing(t: CardTool): McpToolListing {
  return {
    name: t.name,
    title: t.title,
    description: `${t.description}${t.tier === 'approve' ? ' Needs the person’s approval in the card: the call returns an approvalId and runs only after they approve it.' : ''}`,
    inputSchema: t.input,
    annotations: { title: t.title, readOnlyHint: t.tier === 'read', destructiveHint: t.tier === 'approve', idempotentHint: t.tier === 'read', openWorldHint: false }
  }
}

/** The one place every agent call goes through: validate → tier policy → run → audit. */
export function createCardControl(tools: readonly CardTool[], audit: (e: AuditEntry) => void, queue = new ApprovalQueue()): CardControl {
  const byName = new Map<string, CardTool>()
  for (const t of tools) {
    if (byName.has(t.name)) throw new Error(`duplicate card tool: ${t.name}`)
    byName.set(t.name, t)
  }
  const note = (t: CardTool, ctx: { personId: string; caller: string; card?: ToolContext['card'] }, args: ToolArgs, status: AuditEntry['status'], error?: string): void => {
    try { audit({ tool: t.name, tier: t.tier, personId: ctx.personId, caller: ctx.caller, status, argKeys: Object.keys(args), ...(ctx.card ? { cardId: ctx.card.id } : {}), ...(error ? { error } : {}) }) } catch { /* the audit never breaks a call */ }
  }

  return {
    list: () => [...byName.values()].map(listing),
    listFor: (ctx) => [...byName.values()].filter((t) => toolAllowed(t, ctx)).map(listing),
    tiersFor: (ctx) => [...byName.values()].filter((t) => toolAllowed(t, ctx)).map((t) => ({ name: t.name, title: t.title, tier: t.tier })),
    async call(name, rawArgs, ctx) {
      const tool = byName.get(name)
      if (!tool) return { status: 'error', error: `unknown tool: ${name}` }
      if (!toolAllowed(tool, ctx)) {
        const error = `out_of_scope: ${tool.name} is not available to a ${ctx.card?.level} card session (card tools only)`
        note(tool, ctx, {}, 'error', error)
        return { status: 'error', error }
      }
      const checked = validateArgs(tool.input, rawArgs)
      if (!checked.ok) { note(tool, ctx, {}, 'error', checked.error); return { status: 'error', error: checked.error } }
      if (tool.tier === 'approve') {
        try {
          // A card session's request belongs to that card: it shows in that card's Permissions.
          const args = ctx.card && tool.cardPack ? { ...checked.args, cardId: ctx.card.id } : checked.args
          const item = queue.propose(tool.name, tool.title, args, ctx)
          note(tool, ctx, checked.args, 'queued')
          return { status: 'queued', approvalId: item.id, message: `Waiting for approval in the Profile Home card (Command Center → Approvals). Expires ${item.expiresAt}.` }
        } catch (e) { note(tool, ctx, checked.args, 'error', message(e)); return { status: 'error', error: message(e) } }
      }
      try {
        const result = await tool.run(checked.args, ctx)
        note(tool, ctx, checked.args, 'done')
        return { status: 'done', result }
      } catch (e) {
        note(tool, ctx, checked.args, 'error', message(e))
        return { status: 'error', error: message(e) }
      }
    },
    approvals: () => queue.list(),
    propose: (tool, title, args, ctx) => queue.propose(tool, title, args, ctx),
    async decide(approvalId, approved) {
      const taken = typeof queue.takeWithContext === 'function' ? queue.takeWithContext(approvalId) : (() => { const item = queue.take(approvalId); return item ? { item, card: undefined } : null })()
      if (!taken) throw new Error('this approval is unknown or has expired')
      const { item, card } = taken
      const tool = byName.get(item.tool)
      const ctx: ToolContext = { personId: item.personId, caller: item.caller, ...(card ? { card } : {}) }
      if (!tool) return queue.record(item, 'rejected', { ok: false, error: 'the tool no longer exists' })
      if (!approved) { note(tool, ctx, item.args, 'rejected'); return queue.record(item, 'rejected') }
      try {
        const result = await tool.run(item.args, ctx)
        note(tool, ctx, item.args, 'approved')
        return queue.record(item, 'approved', { ok: true, result })
      } catch (e) {
        note(tool, ctx, item.args, 'error', message(e))
        return queue.record(item, 'approved', { ok: false, error: message(e) })
      }
    }
  }
}
