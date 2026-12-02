import type { CardLevelId } from '../../shared/card-levels'
/**
 * Card control: one list of tools that lets an agent (Hermes, OpenClaw, Claude Code…) read and change
 * everything of one Profile Home card — the profile, its project cards, logs, laptop health, security
 * scans, repo sync and cleanup — through MCP. Every tool declares a tier; the tier decides whether it runs
 * at once or waits for the person to approve it in the card.
 */

/**
 * - `read`: reads only, runs at once.
 * - `write`: changes the card's own data (answers, targets, tries, check-ins, chat, project fields); runs at once, logged.
 * - `act`: starts a laptop job that changes nothing irreversibly (scans, feed updates, repo sync, safe cache clean); runs at once, logged.
 * - `approve`: can delete or promote things on the laptop; queued until the person approves it in the card UI.
 */
export type ToolTier = 'read' | 'write' | 'act' | 'approve'

/** A small JSON-schema subset: what the validator understands. */
export interface ArgSchema {
  type: 'object'
  properties: Record<string, PropSchema>
  required?: readonly string[]
}
export type PropSchema =
  | { type: 'string'; description?: string; enum?: readonly string[]; maxLength?: number }
  | { type: 'integer'; description?: string; minimum?: number; maximum?: number }
  | { type: 'boolean'; description?: string }
  | { type: 'array'; description?: string; items: { type: 'string' }; maxItems?: number }
  | { type: 'object'; description?: string }

export interface ToolContext {
  /** The person whose card the caller is scoped to (from the MCP server's launch arguments). */
  personId: string
  /** Who called: `mcp:<agent>` or `ui`. */
  caller: string
  /**
   * P15: the card an MCP session was launched for (`--card <id>`), with its hierarchy path (root first, the card last).
   * Absent for the classic person session (`--person`), which acts as that person's Profile Home.
   */
  card?: { id: string; level: CardLevelId; path: Array<{ level: CardLevelId; id: string; name?: string }>; hierarchy?: 'observer' | 'identity'; role?: string; cardType?: string }
}

export type ToolArgs = Record<string, unknown>

export interface CardTool {
  name: string
  title: string
  description: string
  tier: ToolTier
  /** P15: a card-pack tool works on any level's card (scoped by its path); the rest belong to a person's Profile Home. */
  cardPack?: boolean
  input: ArgSchema
  run: (args: ToolArgs, ctx: ToolContext) => Promise<unknown>
}

/** What a call returns to the agent. */
export type ToolOutcome =
  | { status: 'done'; result: unknown }
  | { status: 'queued'; approvalId: string; message: string }
  | { status: 'error'; error: string }

/** The MCP `tools/list` entry of a tool, with the standard annotations agents use to judge risk. */
export interface McpToolListing {
  name: string
  title: string
  description: string
  inputSchema: ArgSchema
  annotations: { title: string; readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean; openWorldHint: boolean }
}
