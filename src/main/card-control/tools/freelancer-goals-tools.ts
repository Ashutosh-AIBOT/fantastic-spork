import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { resolveRolePolicy } from '../../../shared/card-roles'
import { askAgentEngine, registerAgentMcp } from '../../laptop/agent-bridge'
import { cuaCoordinator } from '../cua-coordinator'
import type { CardControlDeps } from '../deps'
import {
  addFixGoalStep, type CodingController, handoverGoalsController, initFreelancerGoals,
  readFreelancerGoals, recordGoalStepReport, updateGoalStep, updateGoalsConfig, type VsCodeAgentKind
} from '../freelancer-goals'
import { getWatcherStatus, SAFE_VERIFY_CMD, startFreelancerWatcher, stopFreelancerWatcher, verifyTargetUrl, wakeWatcher } from '../freelancer-watcher'
import type { CardTool, ToolContext } from '../types'
import { callCuaTool } from './cua-runner'
import { ownProject } from './projects'
import { dispatchToVsCodeAgent } from './vscode-agent-dispatch'

const execFileAsync = promisify(execFile)
const isFreelancerType = (cardType?: string): boolean => cardType === 'freelance' || cardType === 'freelancer'
const CRITICAL_PATH_RE = /^(\/$|\/(etc|usr|bin|sbin|boot|sys|proc|dev|root)(\/|$)|.*\/(\.ssh|\.gnupg|\.aws)(\/|$))/i
const CRITICAL_CMD_RE = /\b(sudo|rm\s+-rf|mkfs|dd\s+if=|shutdown|reboot|passwd)\b|curl[^|]*\|\s*(ba)?sh/i

/** Xomni auto-reviews coding steps from Hermes/OpenClaw; only critical system threats require user permission. */
export function xomniReviewCodingStep(workspacePath: string, verifyCommand: string, fixIssue = ''): { approved: true } | { approved: false; reason: string } {
  const ws = workspacePath.trim()
  if (CRITICAL_PATH_RE.test(ws)) return { approved: false, reason: `Protected system/credential workspace blocked: ${ws}` }
  if (CRITICAL_CMD_RE.test(verifyCommand) || CRITICAL_CMD_RE.test(fixIssue)) {
    return { approved: false, reason: 'Critical system command detected (sudo/rm -rf/system modification).' }
  }
  if (verifyCommand && !SAFE_VERIFY_CMD.test(verifyCommand)) {
    return { approved: false, reason: `Non-allowlisted verifyCommand requires user permission: ${verifyCommand}` }
  }
  return { approved: true }
}

function assertFree(ctx: ToolContext, projectCardType?: string): void {
  const policy = resolveRolePolicy(ctx.card)
  const effectiveType = projectCardType ?? ctx.card?.cardType
  if (policy.canUseFreelancer === false || !isFreelancerType(effectiveType)) {
    throw new Error('Freelancer goals tools are scoped ONLY to the Freelancer Coding Project (L12) card.')
  }
}

async function resolveGoalProject(d: CardControlDeps, ctx: ToolContext, rawProjectId: unknown, allowCardFallback = false) {
  if (resolveRolePolicy(ctx.card).canUseFreelancer === false) {
    throw new Error('Freelancer goals tools are scoped ONLY to the Freelancer Coding Project (L12) card.')
  }
  const reqId = typeof rawProjectId === 'string' ? rawProjectId.trim() : ''
  if (ctx.card?.level === 'L12' && reqId && reqId !== ctx.card.id) {
    throw new Error(`out_of_scope: ${reqId} is not inside ${ctx.card.id}`)
  }
  const pid = ctx.card?.level === 'L12' ? ctx.card.id : reqId
  if (!pid) throw new Error('projectId is required.')
  const all = await d.projects.list()
  const existsInStore = all.some((x) => x.id === pid)
  const p = !existsInStore && allowCardFallback && ctx.card?.level === 'L12' ? null : await ownProject(d, ctx.personId, pid)
  assertFree(ctx, p?.cardType)
  return { p, cardId: p?.id ?? ctx.card?.id ?? pid }
}

function buildSpecialistPrompt(cardId: string, cardName: string, stepTitle: string, reqPath: string): string {
  const gFile = join(homedir(), '.cosmic', 'card-guardrails', `${cardId.replace(/[^a-z0-9._-]/gi, '_')}.md`)
  const guardrails = existsSync(gFile) ? readFileSync(gFile, 'utf8').slice(0, 600) : 'Follow clean architecture and <= 300 lines/file.'
  const req = existsSync(reqPath) ? readFileSync(reqPath, 'utf8').slice(0, 1200) : ''
  return [
    `[Freelancer Specialist Prompt · ${cardName}]`,
    `Active Step: ${stepTitle}`,
    `[Architecture & Guardrails]\n${guardrails}`,
    `[Security Rules] Validate inputs, no unsanitized eval/HTML injection, keep secrets out of logs.`,
    `[Requirements Context]\n${req}`
  ].join('\n\n')
}

export function freelancerGoalsTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'freelancer_set_goals',
      title: 'Initialize Freelancer workspace, requirements folder & Goals checklist',
      tier: 'write',
      cardPack: true,
      description: 'Creates the project workspace folder, stores requirements in the card folder, sets incremental Goals with Xomni as default controller, and starts the background watcher.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          workspacePath: { type: 'string', maxLength: 500 },
          requirements: { type: 'string', maxLength: 6000 },
          steps: { type: 'array', items: { type: 'string' } },
          vscodeAgent: { type: 'string', enum: ['opencode', 'antigravity'] },
          verifyCommand: { type: 'string', maxLength: 200 },
          verifyUrl: { type: 'string', maxLength: 300 }
        },
        required: ['workspacePath', 'requirements', 'steps']
      },
      run: async (a, ctx) => {
        const { p, cardId } = await resolveGoalProject(d, ctx, a.projectId, true)
        const cardName = p?.name ?? cardId
        const steps = Array.isArray(a.steps) ? a.steps.map(String).filter(Boolean) : []
        const vscodeAgent = (a.vscodeAgent === 'antigravity' ? 'antigravity' : 'opencode') as VsCodeAgentKind
        const verifyCommand = typeof a.verifyCommand === 'string' ? a.verifyCommand.trim() || undefined : undefined
        const verifyUrl = typeof a.verifyUrl === 'string' ? a.verifyUrl.trim() || undefined : undefined
        const state = initFreelancerGoals({ cardId, cardName, workspacePath: String(a.workspacePath), requirementsText: String(a.requirements), steps, controller: 'Xomni', vscodeAgent, verifyCommand, verifyUrl })
        cuaCoordinator.requestStart({ cardId, cardName, level: ctx.card?.level ?? 'L12', agent: 'Xomni', source: 'sidebar', task: steps[0] ?? 'Freelancer Goals initialized', resource: 'vscode', urgency: 'normal', estimatedTimeSec: 180 })
        startFreelancerWatcher(cardId, { verifyCommand, verifyUrl, vscodeAgent, personId: ctx.personId })
        d.report?.record({ cardId, kind: 'note', title: `Goals initialized (${steps.length} steps)`, detail: state.workspacePath, status: 'open' }, 'freelancer-goals')
        return state
      }
    },
    {
      name: 'freelancer_get_goals',
      title: 'Read Freelancer Goals progress & active controller',
      tier: 'read',
      cardPack: true,
      description: 'Reads goals.json (activeController, completionPercent, remaining steps, requirementsDir, lastVerify) so any controller can resume seamlessly.',
      input: { type: 'object', properties: { projectId: { type: 'string', maxLength: 200 } } },
      run: async (a, ctx) => {
        const { cardId } = await resolveGoalProject(d, ctx, a.projectId, true)
        const state = readFreelancerGoals(cardId)
        if (!state) return { initialized: false, cardId, watcherActive: false }
        return { initialized: true, ...state, watcherActive: getWatcherStatus(cardId).active }
      }
    },
    {
      name: 'freelancer_handover_controller',
      title: 'Hand over Freelancer card control (Xomni <-> Hermes <-> OpenClaw)',
      tier: 'act',
      cardPack: true,
      description: 'Registers scoped MCP for the target controller, transfers coding & Computer Use ownership without closing VS Code, and pings the new controller to resume.',
      input: {
        type: 'object',
        properties: { projectId: { type: 'string', maxLength: 200 }, controller: { type: 'string', enum: ['Xomni', 'Hermes', 'OpenClaw', 'Antigravity', 'Claude'] } },
        required: ['controller']
      },
      run: async (a, ctx) => {
        const { cardId } = await resolveGoalProject(d, ctx, a.projectId, true)
        const controller = String(a.controller) as CodingController
        const goals = handoverGoalsController(cardId, controller)
        const session = cuaCoordinator.handoverSession(cardId, controller, goals.cardName, ctx.card?.level ?? 'L12')
        let mcpRegistered = false
        if (controller === 'Hermes' || controller === 'OpenClaw' || controller === 'Antigravity' || controller === 'Claude') {
          const agentKey = controller === 'Hermes' ? 'hermes' : controller === 'OpenClaw' ? 'openclaw' : controller === 'Antigravity' ? 'agy' : 'claude'
          try { await registerAgentMcp(agentKey, ctx.personId, cardId); mcpRegistered = true } catch { /* best-effort */ }
          const nextStep = goals.steps.find((s) => s.status !== 'done')
          const resumeMsg = `Controller handover active for Freelancer card "${goals.cardName}" (${cardId}). Completion: ${goals.completionPercent}%. Workspace: ${goals.workspacePath}.${nextStep ? ` Resume step ${nextStep.id}: ${nextStep.title}` : ''}`
          void askAgentEngine(agentKey, resumeMsg, ctx.personId, { cardId, level: 'L12', label: goals.cardName, cardType: 'freelancer', workspacePath: goals.workspacePath }).catch(() => undefined)
        }
        d.report?.record({ cardId, kind: 'note', title: `Controller switched to ${controller}`, detail: `Completion: ${goals.completionPercent}% (VS Code preserved)`, status: 'open' }, 'freelancer-goals')
        return { goals, session, mcpRegistered, resumedController: controller, systemTasksLockedTo: 'Xomni', vscodePreservedAlive: true }
      }
    },
    {
      name: 'freelancer_step_report',
      title: 'Report step completion or blocker from VS Code coding agent to active controller',
      tier: 'act',
      cardPack: true,
      description: 'Called by the VS Code coding agent (OpenCode / Antigravity) when a step is ready_for_review or blocked, notifying the active controller and waking the Watch-and-Review loop.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          stepId: { type: 'string', maxLength: 80 },
          status: { type: 'string', enum: ['ready_for_review', 'blocked'] },
          summary: { type: 'string', maxLength: 1000 },
          verifyCommand: { type: 'string', maxLength: 200 },
          verifyUrl: { type: 'string', maxLength: 300 },
          reportedBy: { type: 'string', maxLength: 60 }
        },
        required: ['stepId', 'status']
      },
      run: async (a, ctx) => {
        const { cardId } = await resolveGoalProject(d, ctx, a.projectId, true)
        const stepId = String(a.stepId).trim()
        const status = String(a.status) as 'ready_for_review' | 'blocked'
        const summary = typeof a.summary === 'string' ? a.summary.trim() : undefined
        const reportedBy = typeof a.reportedBy === 'string' ? a.reportedBy.trim() : (ctx.caller || 'vscode-agent')
        const goals = recordGoalStepReport(cardId, { stepId, status, summary, reportedBy })
        cuaCoordinator.sendA2aMessage({
          fromCardId: cardId, fromLabel: `${reportedBy} (VS Code)`, toCardId: cardId, toLabel: `${goals.activeController} (${goals.cardName})`,
          resource: 'vscode', urgency: status === 'blocked' ? 'high' : 'normal', estimatedTimeSec: 30,
          message: `Step ${stepId} reported ${status}${summary ? `: ${summary.slice(0, 180)}` : ''}`, outcome: status === 'blocked' ? 'queued' : 'info'
        })
        d.report?.record({ cardId, kind: 'note', title: `VS Code reported ${stepId}: ${status}`, detail: summary ?? '', status: 'open' }, 'freelancer-step-report')
        if (status === 'ready_for_review') {
          const reviewResult = await wakeWatcher(cardId, {
            stepId,
            verifyCommand: typeof a.verifyCommand === 'string' ? a.verifyCommand.trim() : goals.verifyCommand,
            verifyUrl: typeof a.verifyUrl === 'string' ? a.verifyUrl.trim() : goals.verifyUrl,
            personId: ctx.personId
          })
          return { ok: true, controller: goals.activeController, goals: readFreelancerGoals(cardId) ?? goals, reviewResult }
        }
        return { ok: true, controller: goals.activeController, goals, blocked: true }
      }
    },
    {
      name: 'freelancer_step_execute',
      title: 'Execute & verify one incremental Freelancer Goal step',
      tier: 'act',
      cardPack: true,
      description: 'Xomni auto-reviews & approves safe coding steps from Hermes/OpenClaw (escalating to user ONLY on critical system threats). Dispatches to VS Code (opencode/antigravity) and verifies tests + screenshot.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          stepId: { type: 'string', maxLength: 80 },
          markDone: { type: 'boolean' },
          verifyCommand: { type: 'string', maxLength: 200 },
          verifyUrl: { type: 'string', maxLength: 300 },
          fixIssue: { type: 'string', maxLength: 400 },
          vscodeAgent: { type: 'string', enum: ['opencode', 'antigravity'] },
          dispatch: { type: 'boolean' }
        },
        required: ['stepId']
      },
      run: async (a, ctx) => {
        const { cardId } = await resolveGoalProject(d, ctx, a.projectId, true)
        const cur = readFreelancerGoals(cardId)
        if (!cur) throw new Error(`No goals initialized for ${cardId}`)
        const step = cur.steps.find((s) => s.id === String(a.stepId))
        if (!step) throw new Error(`Unknown stepId: ${String(a.stepId)}`)

        const vCmd = typeof a.verifyCommand === 'string' ? a.verifyCommand.trim() : (cur.verifyCommand ?? '')
        const vUrl = typeof a.verifyUrl === 'string' ? a.verifyUrl.trim() : (cur.verifyUrl ?? '')
        const fixText = typeof a.fixIssue === 'string' ? a.fixIssue.trim() : ''
        const review = xomniReviewCodingStep(cur.workspacePath, vCmd, fixText)
        if (!review.approved) {
          d.report?.record({ cardId, kind: 'note', title: 'Xomni escalated critical step', detail: review.reason, status: 'open' }, 'xomni-guard')
          return { status: 'requires_user_permission', blockedBy: 'Xomni', reason: review.reason, message: 'Critical system-level risk detected; explicit user permission required.' }
        }
        d.report?.record({ cardId, kind: 'note', title: `Xomni auto-approved ${step.id}`, detail: `Caller ${ctx.caller || cur.activeController} cleared for ${cur.workspacePath}`, status: 'done' }, 'xomni-guard')
        const vscodeAgent = (a.vscodeAgent === 'antigravity' || a.vscodeAgent === 'opencode' ? a.vscodeAgent : (cur.vscodeAgent ?? 'opencode')) as VsCodeAgentKind
        updateGoalsConfig(cardId, { vscodeAgent, ...(vCmd ? { verifyCommand: vCmd } : {}), ...(vUrl ? { verifyUrl: vUrl } : {}) })
        const prompt = buildSpecialistPrompt(cardId, cur.cardName, step.title, join(cur.requirementsDir, 'REQUIREMENTS.md'))

        if (typeof a.fixIssue === 'string' && a.fixIssue.trim()) {
          const goals = addFixGoalStep(cardId, `Fix: ${a.fixIssue.slice(0, 80)}`, a.fixIssue)
          const dispatchRes = a.dispatch !== false
            ? await dispatchToVsCodeAgent({ cardId, workspacePath: cur.workspacePath, prompt: `${prompt}\n\n[Fix Issue]\n${a.fixIssue}`, vscodeAgent, controller: cur.activeController, stepId: step.id, personId: ctx.personId }).catch(() => null)
            : null
          return { specialistPrompt: prompt, goals, dispatch: dispatchRes }
        }

        const dispatchRes = a.dispatch !== false
          ? await dispatchToVsCodeAgent({
            cardId, workspacePath: cur.workspacePath, prompt, vscodeAgent, controller: cur.activeController, stepId: step.id, personId: ctx.personId,
            onComplete: () => { void wakeWatcher(cardId, { stepId: step.id, verifyCommand: vCmd || undefined, verifyUrl: vUrl || undefined, vscodeAgent, personId: ctx.personId }) }
          }).catch(() => null)
          : null
        startFreelancerWatcher(cardId, { verifyCommand: vCmd || undefined, verifyUrl: vUrl || undefined, vscodeAgent, stepId: step.id, personId: ctx.personId })

        let testsOk = true
        let output = ''
        if (vCmd) {
          if (!SAFE_VERIFY_CMD.test(vCmd)) throw new Error('Unsafe verifyCommand')
          const [bin, ...rest] = vCmd.split(/\s+/)
          try {
            const r = await execFileAsync(bin!, rest, { cwd: cur.workspacePath, timeout: 120_000 })
            output = (r.stdout || r.stderr).slice(-800)
          } catch (e) { testsOk = false; output = e instanceof Error ? e.message.slice(-800) : String(e) }
        }

        let screenshotPath: string | undefined
        let browserOk = true
        if (vUrl) {
          const shotDir = join(cur.requirementsDir, '..', 'screenshots')
          mkdirSync(shotDir, { recursive: true })
          screenshotPath = join(shotDir, `${step.id}.png`)
          const urlOk = await verifyTargetUrl(vUrl)
          const cap = await callCuaTool('get_desktop_state', { screenshot_out_file: screenshotPath }).catch(() => null)
          browserOk = urlOk && Boolean(cap?.ok)
        }

        const status = !testsOk || !browserOk ? 'needs_fix' : a.markDone === false ? 'in_progress' : 'done'
        const next = updateGoalStep(cardId, step.id, status, output || undefined, { testsOk, browserOk, screenshotPath, summary: status }, undefined)
        if (next.completionPercent === 100) { stopFreelancerWatcher(cardId); cuaCoordinator.finishSession(cardId) }
        return { specialistPrompt: prompt, dispatch: dispatchRes, goals: next, computerUseActive: next.completionPercent < 100 }
      }
    }
  ]
}
