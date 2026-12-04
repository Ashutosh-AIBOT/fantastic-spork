import { execFile } from 'node:child_process'
import { lookup } from 'node:dns/promises'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { resolveRolePolicy } from '../../../shared/card-roles'
import { browserReadPage } from '../../research/browser-read'
import { atomicWriteFileSync } from '../../storage/atomic-write'
import { cuaCoordinator, type CuaUrgency } from '../cua-coordinator'
import type { CardTool, ToolContext } from '../types'
import { callCuaTool, CUA_ALLOWED_TOOLS, findCuaDriver } from './cua-runner'

const execFileAsync = promisify(execFile)
const safeId = (s: string): string => s.replace(/[^a-z0-9._-]/gi, '_').slice(0, 80) || 'default'
const defaultGuardrailsDir = (): string => join(homedir(), '.cosmic', 'card-guardrails')
const guardrailFile = (ctx: ToolContext, dir = defaultGuardrailsDir()): string => join(dir, `${safeId(ctx.card?.id || ctx.personId)}.md`)

function assertComputerUse(ctx: ToolContext): void {
  if (!resolveRolePolicy(ctx.card).canUseComputerUse) {
    throw new Error('Computer Use is allowed on L0-L11 cards (up to Profile Home) and the Freelancer Coding Project (L12) card only.')
  }
}

/** Browser Use (Profile-only), Computer Use (L0-L11 + Freelancer L12 via cua-driver) & Per-Card Guardrail MCP tools. */
export function skillsUseTools(guardrailsDir?: string): CardTool[] {
  const dir = guardrailsDir ?? defaultGuardrailsDir()
  return [
    {
      name: 'browser_use_task',
      title: 'Run isolated Browser Use web task (Profile cards only)',
      tier: 'act',
      cardPack: true,
      description: 'Opens a URL in an isolated browser profile to extract web data. Allowed on Profile cards (L10/L11); blocked on L12 project cards.',
      input: { type: 'object', properties: { url: { type: 'string', description: 'Target https:// URL' } }, required: ['url'] },
      run: async (args, ctx) => {
        if (!resolveRolePolicy(ctx.card).canUseBrowser) throw new Error('browser_use_task is forbidden on L12 Project cards (Profile cards only).')
        const url = String(args.url ?? '').trim()
        const page = await browserReadPage(url, { resolve: async (host) => (await lookup(host, { all: true })).map((x) => x.address) })
        return { url, title: page.title ?? '', contentPreview: page.text.slice(0, 2000), isolatedProfile: true }
      }
    },
    {
      name: 'computer_use_status',
      title: 'Check Computer Use driver, RAM & active Hub agents',
      tier: 'read',
      cardPack: true,
      description: 'Returns cua-driver binary status, live system RAM usage, RAM guard limit, and all active/queued Computer Use agents across cards.',
      input: { type: 'object', properties: {} },
      run: async (_args, ctx) => {
        assertComputerUse(ctx)
        const bin = findCuaDriver()
        const windows = bin ? await callCuaTool('list_windows', {}).catch(() => null) : null
        return { cuaDriverPath: bin, ...cuaCoordinator.getState(), windows: windows?.ok ? windows.result : undefined }
      }
    },
    {
      name: 'computer_use_toggle',
      title: 'Turn Computer Use ON/OFF for this card in the Hub',
      tier: 'act',
      cardPack: true,
      description: 'Turns Computer Use ON (joining the shared Computer Use Hub) or OFF for this card. Auto-turns OFF when tasks finish.',
      input: {
        type: 'object',
        properties: {
          enabled: { type: 'boolean' },
          task: { type: 'string', maxLength: 300 },
          resource: { type: 'string', maxLength: 60 },
          urgency: { type: 'string', enum: ['low', 'normal', 'high', 'critical'] },
          estimatedTimeSec: { type: 'integer' }
        },
        required: ['enabled']
      },
      run: async (args, ctx) => {
        assertComputerUse(ctx)
        const cardId = (typeof args.cardId === 'string' && args.cardId) ? args.cardId : (ctx.card?.id ?? ctx.personId)
        if (!args.enabled) return { enabled: false, ...cuaCoordinator.finishSession(cardId) }
        const res = cuaCoordinator.requestStart({
          cardId,
          cardName: ctx.card?.cardType ? `${ctx.card.cardType} (${cardId})` : cardId,
          level: ctx.card?.level ?? 'L0',
          agent: ctx.caller || 'mcp-agent',
          source: 'mcp',
          task: String(args.task ?? 'MCP Computer Use session'),
          resource: typeof args.resource === 'string' ? args.resource : undefined,
          urgency: (args.urgency as CuaUrgency) ?? 'normal',
          estimatedTimeSec: typeof args.estimatedTimeSec === 'number' ? args.estimatedTimeSec : 60
        })
        return { enabled: true, ...res }
      }
    },
    {
      name: 'computer_use_a2a_request',
      title: 'Send A2A resource handoff request between Computer Use agents',
      tier: 'act',
      cardPack: true,
      description: 'Sends an A2A negotiation message to another card agent holding a shared resource (e.g. browser) with task, urgency, and estimated time.',
      input: {
        type: 'object',
        properties: {
          toCardId: { type: 'string' },
          resource: { type: 'string' },
          task: { type: 'string' },
          urgency: { type: 'string', enum: ['low', 'normal', 'high', 'critical'] },
          estimatedTimeSec: { type: 'integer' }
        },
        required: ['toCardId', 'task']
      },
      run: async (args, ctx) => {
        assertComputerUse(ctx)
        const cardId = (typeof args.cardId === 'string' && args.cardId) ? args.cardId : (ctx.card?.id ?? ctx.personId)
        return cuaCoordinator.sendA2aMessage({
          fromCardId: cardId,
          fromLabel: `${ctx.caller || 'agent'} (${cardId})`,
          toCardId: String(args.toCardId),
          toLabel: String(args.toCardId),
          resource: typeof args.resource === 'string' ? args.resource : undefined,
          urgency: (args.urgency as CuaUrgency) ?? 'normal',
          estimatedTimeSec: typeof args.estimatedTimeSec === 'number' ? args.estimatedTimeSec : 60,
          message: String(args.task),
          outcome: 'info'
        })
      }
    },
    {
      name: 'computer_use_action',
      title: 'Execute a desktop Computer Use action via cua-driver',
      tier: 'approve',
      cardPack: true,
      description: `Runs an allowlisted cua-driver GUI action (${[...CUA_ALLOWED_TOOLS].join(', ')}). Checks RAM Guard & A2A resource lock; auto-turns OFF when finished unless keepOpen=true.`,
      input: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: [...CUA_ALLOWED_TOOLS] },
          args: { type: 'object' },
          resource: { type: 'string', description: 'Optional shared lock e.g. browser, vscode, desktop' },
          urgency: { type: 'string', enum: ['low', 'normal', 'high', 'critical'] },
          estimatedTimeSec: { type: 'integer' },
          keepOpen: { type: 'boolean', description: 'Keep Computer Use active after this call (default false -> auto-OFF)' }
        },
        required: ['action']
      },
      run: async (a, ctx) => {
        assertComputerUse(ctx)
        const cardId = (typeof a.cardId === 'string' && a.cardId) ? a.cardId : (ctx.card?.id ?? ctx.personId)
        const action = String(a.action ?? '').trim()
        const start = cuaCoordinator.requestStart({
          cardId,
          cardName: ctx.card?.cardType ? `${ctx.card.cardType} (${cardId})` : cardId,
          level: ctx.card?.level ?? 'L0',
          agent: ctx.caller || 'mcp-agent',
          source: 'mcp',
          task: `cua:${action}`,
          resource: typeof a.resource === 'string' ? a.resource : undefined,
          urgency: (a.urgency as CuaUrgency) ?? 'normal',
          estimatedTimeSec: typeof a.estimatedTimeSec === 'number' ? a.estimatedTimeSec : 30
        })
        if (start.session.status === 'queued') return { status: 'queued', ...start }
        try {
          const out = await callCuaTool(action, (a.args as Record<string, unknown>) ?? {})
          return { ...out, session: start.session }
        } finally {
          if (a.keepOpen !== true) cuaCoordinator.finishSession(cardId)
        }
      }
    },
    {
      name: 'computer_use_vscode_task',
      title: 'Run VS Code + Antigravity task via Computer Use (L0-L11 & Freelancer L12)',
      tier: 'approve',
      cardPack: true,
      description: 'Opens VS Code workspace and drives cua-driver Wayland-safe Computer Use. Auto-turns OFF when finished.',
      input: {
        type: 'object',
        properties: {
          workspacePath: { type: 'string' },
          task: { type: 'string' },
          extensionId: { type: 'string' }
        },
        required: ['workspacePath', 'task']
      },
      run: async (args, ctx) => {
        assertComputerUse(ctx)
        const cardId = (typeof args.cardId === 'string' && args.cardId) ? args.cardId : (ctx.card?.id ?? ctx.personId)
        const workspacePath = String(args.workspacePath ?? '').trim()
        const task = String(args.task ?? '').trim()
        const start = cuaCoordinator.requestStart({
          cardId, cardName: cardId, level: ctx.card?.level ?? 'L0', agent: ctx.caller || 'mcp-agent',
          source: 'mcp', task, resource: 'vscode', urgency: 'normal', estimatedTimeSec: 120
        })
        if (start.session.status === 'queued') return { status: 'queued', ...start }
        try {
          try { await execFileAsync('code', [workspacePath], { timeout: 10_000 }) } catch { /* headless */ }
          const cua = await callCuaTool('list_windows', {}).catch(() => null)
          return { status: 'dispatched', cardId, workspacePath, task, extensionId: String(args.extensionId ?? 'antigravity'), waylandEnv: 'CUA_DRIVER_RS_ENABLE_WAYLAND=1', cua }
        } finally {
          cuaCoordinator.finishSession(cardId)
        }
      }
    },
    {
      name: 'card_guardrails_read',
      title: 'Read this card/agent instruction & guardrail file',
      tier: 'read',
      cardPack: true,
      description: 'Reads this card’s own self-improving guardrails and instructions (strictly isolated per card).',
      input: { type: 'object', properties: {} },
      run: async (_args, ctx) => {
        const file = guardrailFile(ctx, dir)
        const content = existsSync(file) ? readFileSync(file, 'utf8') : '# Card Guardrails\n- Stay strictly within card role and hierarchy.\n'
        return { cardId: ctx.card?.id ?? ctx.personId, file, content }
      }
    },
    {
      name: 'card_guardrails_improve',
      title: 'Append an improved rule to this card’s guardrails',
      tier: 'write',
      cardPack: true,
      description: 'Appends a learned instruction or guardrail rule to this card’s own guardrails.md.',
      input: { type: 'object', properties: { rule: { type: 'string' } }, required: ['rule'] },
      run: async (args, ctx) => {
        const rule = String(args.rule ?? '').trim()
        if (!rule) throw new Error('rule is required')
        const file = guardrailFile(ctx, dir)
        mkdirSync(dir, { recursive: true, mode: 0o700 })
        const cur = existsSync(file) ? readFileSync(file, 'utf8') : '# Card Guardrails\n- Stay strictly within card role and hierarchy.\n'
        const next = `${cur.trimEnd()}\n- [${new Date().toISOString().slice(0, 10)}] ${rule}\n`
        atomicWriteFileSync(file, next, { mode: 0o600 })
        return { cardId: ctx.card?.id ?? ctx.personId, added: rule, totalLines: next.split('\n').length }
      }
    }
  ]
}
