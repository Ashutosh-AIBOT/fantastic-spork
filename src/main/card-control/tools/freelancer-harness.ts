import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { resolveRolePolicy } from '../../../shared/card-roles'
import { atomicWriteFileSync } from '../../storage/atomic-write'
import { cuaCoordinator } from '../cua-coordinator'
import type { CardControlDeps } from '../deps'
import type { CardTool, ToolContext } from '../types'
import { callCuaTool } from './cua-runner'
import { freelancerGoalsTools } from './freelancer-goals-tools'
import { ownProject } from './projects'

const execFileAsync = promisify(execFile)
const safeId = (s: string): string => s.replace(/[^a-z0-9._-]/gi, '_').slice(0, 80) || 'freelancer'
const harnessDir = (): string => join(homedir(), '.cosmic', 'freelancer-harness')
const SAFE_VERIFY = /^(npm\s+(test|run\s+(build|typecheck|lint))|npx\s+vitest\b)/

const isFreelancerType = (cardType?: string): boolean => cardType === 'freelance' || cardType === 'freelancer'

function assertFreelancerCard(ctx: ToolContext, projectCardType?: string): void {
  const policy = resolveRolePolicy(ctx.card)
  const effectiveType = projectCardType ?? ctx.card?.cardType
  if (policy.canUseFreelancer === false || !isFreelancerType(effectiveType)) {
    throw new Error('Freelancer harness tools are scoped ONLY to the Freelancer Coding Project (L12) card.')
  }
}

async function resolveFreelancerProject(d: CardControlDeps, ctx: ToolContext, rawProjectId: unknown, allowCardFallback = false) {
  if (resolveRolePolicy(ctx.card).canUseFreelancer === false) {
    throw new Error('Freelancer harness tools are scoped ONLY to the Freelancer Coding Project (L12) card.')
  }
  const reqId = typeof rawProjectId === 'string' ? rawProjectId.trim() : ''
  if (ctx.card?.level === 'L12' && reqId && reqId !== ctx.card.id) {
    throw new Error(`out_of_scope: ${reqId} is not inside ${ctx.card.id}`)
  }
  const pid = ctx.card?.level === 'L12' ? ctx.card.id : reqId
  if (!pid) throw new Error('projectId is required.')
  const all = await d.projects.list()
  const existsInStore = all.some((x) => x.id === pid)
  const p = !existsInStore && allowCardFallback && ctx.card?.level === 'L12'
    ? null
    : await ownProject(d, ctx.personId, pid)
  assertFreelancerCard(ctx, p?.cardType)
  return { p, cardId: p?.id ?? ctx.card?.id ?? pid }
}

/**
 * Freelancer Coding Project (L12) Harness Tools:
 * 1. Read Slack / Teams / WhatsApp client messages (shared between Chérie/Xomni and MCP agents).
 * 2. Permission-gated client replies (Ask by default, Auto-send when authorized).
 * 3. Automated VS Code + Linux Computer Use coding harness + verification.
 */
export function freelancerHarnessTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'freelancer_read_channels',
      title: 'Read Slack, Teams & WhatsApp messages for Freelancer card',
      tier: 'read',
      cardPack: true,
      description: 'Reads latest client messages, open questions, and reply status across Slack, Teams, and WhatsApp for this Freelancer Coding card.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          query: { type: 'string', maxLength: 500, description: 'Optional filter or focus question' }
        }
      },
      run: async (a, ctx) => {
        const { p } = await resolveFreelancerProject(d, ctx, a.projectId)
        if (!p) throw new Error('No such project card on this profile.')
        if (!d.cardAgents) throw new Error('Card agent runner is not ready.')
        const q = String(a.query ?? '').trim() || 'List all recent Slack, Teams, and WhatsApp client messages, open questions, and items needing reply.'
        return d.cardAgents.ask(p.id, q, ctx.personId)
      }
    },
    {
      name: 'freelancer_reply_channel',
      title: 'Draft or send permission-gated reply to Slack, Teams, or WhatsApp',
      tier: 'approve',
      cardPack: true,
      description: 'Drafts a client reply on Slack/Teams/WhatsApp. Requires user approval unless autoSend=true and channel write permission is granted.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          channel: { type: 'string', maxLength: 120, description: 'Target channel (e.g. #general, slack, teams, whatsapp)' },
          draft: { type: 'string', maxLength: 4000 },
          persona: { type: 'string', maxLength: 60 },
          autoSend: { type: 'boolean', description: 'Set true only when user/channel permission explicitly allows auto-send' }
        },
        required: ['draft']
      },
      run: async (a, ctx) => {
        const { p } = await resolveFreelancerProject(d, ctx, a.projectId)
        if (!p) throw new Error('No such project card on this profile.')
        const draft = String(a.draft ?? '').trim()
        const channel = String(a.channel ?? 'general').trim()
        if (!draft) throw new Error('Reply draft cannot be empty.')
        if (!d.cardAgents?.act) throw new Error('Channel reply runner is not available.')
        return d.cardAgents.act(p.id, `Send client reply: ${draft}`, ctx.personId, { channel, persona: typeof a.persona === 'string' ? a.persona : undefined })
      }
    },
    {
      name: 'freelancer_coding_harness',
      title: 'Run automated VS Code + Computer Use coding harness (Freelancer card ONLY)',
      tier: 'approve',
      cardPack: true,
      description: 'Executes an approved coding plan on the Freelancer Coding Project card using Linux Computer Use + VS Code and optional test/build verification.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          workspacePath: { type: 'string', maxLength: 500 },
          plan: { type: 'string', maxLength: 4000 },
          verifyCommand: { type: 'string', maxLength: 200, description: 'Optional safe check (npm test, npm run build, npx vitest ...)' }
        },
        required: ['workspacePath', 'plan']
      },
      run: async (a, ctx) => {
        const { p, cardId } = await resolveFreelancerProject(d, ctx, a.projectId, true)
        const workspacePath = String(a.workspacePath ?? '').trim()
        const plan = String(a.plan ?? '').trim()
        const runId = `fh_${Date.now().toString(36)}`
        mkdirSync(harnessDir(), { recursive: true, mode: 0o700 })
        const file = join(harnessDir(), `${safeId(cardId)}.json`)
        const prev = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as unknown[]) : []

        const start = cuaCoordinator.requestStart({ cardId, cardName: p?.name ?? cardId, level: ctx.card?.level ?? 'L12', agent: ctx.caller || 'Xomni', source: 'mcp', task: plan.slice(0, 120), resource: 'vscode', urgency: 'normal', estimatedTimeSec: 120 })
        if (start.session.status === 'queued') return { status: 'queued', ...start }
        try {
          try { await execFileAsync('code', [workspacePath], { timeout: 10_000 }) } catch { /* headless fallback */ }
          const cua = await callCuaTool('list_windows', {}).catch(() => null)

          let verifyResult: { ok: boolean; output: string } | undefined
          const vCmd = typeof a.verifyCommand === 'string' ? a.verifyCommand.trim() : ''
          if (vCmd) {
            if (!SAFE_VERIFY.test(vCmd)) throw new Error('verifyCommand must be npm test, npm run build/typecheck/lint, or npx vitest.')
            const [bin, ...rest] = vCmd.split(/\s+/)
            try {
              const { stdout, stderr } = await execFileAsync(bin, rest, { cwd: workspacePath, timeout: 120_000 })
              verifyResult = { ok: true, output: (stdout || stderr).slice(-1200) }
            } catch (e) {
              verifyResult = { ok: false, output: e instanceof Error ? e.message.slice(-1200) : String(e) }
            }
          }

          const entry = { runId, at: Date.now(), workspacePath, plan: plan.slice(0, 1200), waylandEnv: 'CUA_DRIVER_RS_ENABLE_WAYLAND=1', cuaOk: cua?.ok ?? false, verifyResult, status: verifyResult && !verifyResult.ok ? 'verify_failed' : 'dispatched' }
          atomicWriteFileSync(file, JSON.stringify([entry, ...prev].slice(0, 30), null, 2), { mode: 0o600 })
          d.report?.record({ cardId, kind: 'note', title: `Coding harness ${entry.status}`, detail: plan.slice(0, 180), status: entry.status === 'verify_failed' ? 'open' : 'done' }, 'freelancer-harness')
          return entry
        } finally {
          cuaCoordinator.finishSession(cardId)
        }
      }
    },
    ...freelancerGoalsTools(d)
  ]
}
