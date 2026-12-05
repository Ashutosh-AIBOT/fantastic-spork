import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { ASHUTOSH_ID } from '../../voidsplan'
import { cuaCoordinator } from '../card-control/cua-coordinator'
import {
  type CodingController,
  handoverGoalsController,
  initFreelancerGoals,
  readFreelancerGoals
} from '../card-control/freelancer-goals'
import { getWatcherStatus, startFreelancerWatcher } from '../card-control/freelancer-watcher'
import { xomniReviewCodingStep } from '../card-control/tools/freelancer-goals-tools'
import { dispatchToVsCodeAgent } from '../card-control/tools/vscode-agent-dispatch'
import { askAgentEngine, registerAgentMcp } from '../laptop/agent-bridge'

const isFreelancerProject = (p?: DashboardProject): boolean => {
  const ct = String(p?.cardType ?? '')
  return ct === 'freelance' || ct === 'freelancer' || ct === 'coding_project'
}

const slugDir = (name: string): string =>
  join(homedir(), 'Desktop', name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'freelancer-project')

function ensureGoals(p: DashboardProject, reqOverride?: string) {
  return readFreelancerGoals(p.id) ?? initFreelancerGoals({
    cardId: p.id,
    cardName: p.name,
    workspacePath: slugDir(p.name),
    requirementsText: reqOverride?.trim() || p.description?.trim() || `Complete project deliverables for ${p.name}.`,
    steps: [`Scaffold & implement ${p.name} with unit tests`, 'Verify tests and live browser UI'],
    controller: 'Xomni',
    vscodeAgent: 'opencode'
  })
}

/** Context block injected into Xomni in-app Freelancer chat so Nemotron knows Goals, Workspace, and Hermes/OpenClaw/VS Code powers. */
export function freelancerChatContext(p?: DashboardProject): string {
  if (!isFreelancerProject(p) || !p) return ''
  const g = readFreelancerGoals(p.id)
  const lines = [
    `[Freelancer Coding & Agent Delegation Capabilities]`,
    `- Project: "${p.name}" (id=${p.id}, type=${p.cardType})`,
    `- Card Description / Goal: ${p.description || 'Not specified'}`,
    `- NEVER pretend you assigned a task or sent a Slack message to Hermes. The system executes real handovers automatically when commanded.`,
    `- You CAN assign & hand over tasks directly to Hermes (isolated profile card-${p.id}), OpenClaw, Antigravity (agy), or Claude with scoped --card MCP.`
  ]
  if (g) {
    lines.push(
      `- Active Goals (${g.completionPercent}% complete, Controller: ${g.activeController}, Workspace: ${g.workspacePath}, VS Code Agent: ${g.vscodeAgent ?? 'opencode'}):`,
      ...g.steps.map((s) => `  - [${s.status}] ${s.id}: ${s.title}`)
    )
  } else {
    lines.push(`- Goals not initialized yet; saying "start completing your goal" or "assign this task to hermes" will create ${slugDir(p.name)}.`)
  }
  return lines.join('\n')
}

const QUESTION_ONLY_RE = /^(?:can|could|would|do|does|is|are|tell me|what|how|why)\b/i
export const ASSIGN_RE = /\b(?:assign|hand\s*over|handover|give|delegate|send|switch|assig?n?e?)\b[\s\S]*\b(hermes|openclaw|antigravity|agy|claude|xomni)\b/i
const START_GOAL_RE = /\b(?:start\s+complet(?:e|ing)|execute|begin|run|work\s+on|build)\b[\s\S]*\b(?:goal|goals|task|project|step|coding|vscode|game|tic\s*tac\s*toe)\b/i
const STATUS_CHECK_RE = /\b(?:check|status|progress|start(?:ed)?\s+working|is\s+hermes|how\s+much)\b[\s\S]*\b(?:hermes|openclaw|antigravity|claude|goal|goals|working|task)\b/i
const CONFIRM_RE = /^(?:yes|yep|yeah|ok|okay|sure|haan|ha|confirm|do it|go ahead|kar do)[.!?\s]*$/i

export async function executeHandoverAndDispatch(
  p: DashboardProject,
  controller: CodingController,
  taskText: string,
  launchVsCode: boolean
): Promise<string> {
  const goals = ensureGoals(p, taskText)
  const updated = handoverGoalsController(p.id, controller)
  cuaCoordinator.handoverSession(p.id, controller, p.name, 'L12')
  const personId = p.personId || ASHUTOSH_ID
  const agentKey = controller === 'Hermes' ? 'hermes' : controller === 'OpenClaw' ? 'openclaw' : controller === 'Antigravity' ? 'agy' : controller === 'Claude' ? 'claude' : null
  let agentReply = ''
  if (agentKey) {
    await registerAgentMcp(agentKey, personId, p.id).catch(() => undefined)
    const nextStep = updated.steps.find((s) => s.status !== 'done')
    const taskMsg = `Task assigned by Xomni for "${p.name}" (${p.id}). Workspace: ${goals.workspacePath}. Requirements: ${taskText}.${nextStep ? ` Active step ${nextStep.id}: ${nextStep.title}. Use your cosmic-card MCP tools and report progress via card_agent_report_to_xomni.` : ''}`
    agentReply = await askAgentEngine(agentKey, taskMsg, personId, { cardId: p.id, level: 'L12', label: p.name, cardType: p.cardType, workspacePath: goals.workspacePath })
  }
  let vsInfo = ''
  if (launchVsCode) {
    const step = updated.steps.find((s) => s.status !== 'done') ?? updated.steps[0]
    if (step && xomniReviewCodingStep(goals.workspacePath, goals.verifyCommand ?? '', '').approved) {
      const vscodeAgent = /\bagy\b|\bantigravity\b/i.test(taskText) ? 'antigravity' : (goals.vscodeAgent ?? 'opencode')
      const d = await dispatchToVsCodeAgent({ cardId: p.id, workspacePath: goals.workspacePath, prompt: taskText, vscodeAgent, controller, stepId: step.id, personId })
      startFreelancerWatcher(p.id, { verifyCommand: goals.verifyCommand, verifyUrl: goals.verifyUrl, vscodeAgent, stepId: step.id, personId })
      vsInfo = `\n- **VS Code (${vscodeAgent})**: ${d.ok ? `Opened \`${goals.workspacePath}\` (${d.mode}, session \`${d.sessionId ?? 'active'}\`)` : `Failed: ${d.error}`}`
    }
  }
  return [
    `✅ **Assigned & Handed Over to ${controller}** (shared instance with scoped \`--card ${p.id}\` MCP connected).`,
    `- **Workspace**: \`${goals.workspacePath}\` · **Goals**: ${updated.completionPercent}% complete${vsInfo}`,
    agentReply ? `\n**${controller} Live Response:**\n${agentReply}` : ''
  ].filter(Boolean).join('\n')
}

/** Executes imperative Freelancer delegation, status check, or goal-execution commands typed directly in Xomni chat. */
export async function maybeRunFreelancerChatAction(
  question: string,
  p?: DashboardProject,
  history: Array<{ role: string; content: string }> = []
): Promise<string | null> {
  if (!isFreelancerProject(p) || !p) return null
  const q = question.trim()
  if (!q) return null

  if (CONFIRM_RE.test(q)) {
    const prevAssistant = [...history].reverse().find((m) => m.role === 'assistant')?.content ?? ''
    const prevMatch = prevAssistant.match(/\b(hermes|openclaw|antigravity|agy|claude)\b/i)
    if (prevMatch) {
      const raw = prevMatch[1].toLowerCase()
      const controller: CodingController = raw === 'hermes' ? 'Hermes' : raw === 'openclaw' ? 'OpenClaw' : raw === 'claude' ? 'Claude' : 'Antigravity'
      const prevUser = [...history].reverse().find((m) => m.role === 'user' && !CONFIRM_RE.test(m.content))?.content ?? p.description ?? p.name
      return executeHandoverAndDispatch(p, controller, prevUser, /\b(?:vscode|opencode|agy|folder|desktop|tic\s*tac\s*toe|build|create)\b/i.test(`${prevUser} ${prevAssistant}`))
    }
  }

  if (STATUS_CHECK_RE.test(q)) {
    const g = readFreelancerGoals(p.id)
    if (!g) return `⚠️ **Not Started Yet**: No workspace or \`goals.json\` has been initialized for **${p.name}** yet. Say \`assign this task to hermes\` or \`start completing your goal\` to create \`${slugDir(p.name)}\` and start.`
    const files = existsSync(g.workspacePath) ? readdirSync(g.workspacePath).filter((f) => !f.startsWith('.')) : []
    const cua = cuaCoordinator.getState().sessions.find((s) => s.cardId === p.id)
    const watcher = getWatcherStatus(p.id)
    return [
      `📊 **Live Status for ${p.name}**`,
      `- **Active Controller**: \`${g.activeController}\` (scoped \`--card ${p.id}\` MCP)`,
      `- **Goals Progress**: **${g.completionPercent}%** (${g.steps.filter((s) => s.status === 'done').length}/${g.steps.length} steps done)`,
      `- **Workspace**: \`${g.workspacePath}\` (${files.length ? `files: ${files.slice(0, 12).join(', ')}` : 'empty'})`,
      `- **VS Code / CUA**: ${cua ? `${cua.status.toUpperCase()} (${cua.task})` : 'IDLE/OFF'} · **Watcher**: ${watcher.active ? 'RUNNING' : 'IDLE'}`,
      ...g.steps.map((s) => `- [${s.status}] \`${s.id}\`: ${s.title}`)
    ].join('\n')
  }

  if (QUESTION_ONLY_RE.test(q)) return null

  const assignMatch = q.match(ASSIGN_RE)
  if (assignMatch) {
    const raw = assignMatch[1].toLowerCase()
    const controller: CodingController =
      raw === 'hermes' ? 'Hermes' : raw === 'openclaw' ? 'OpenClaw' : raw === 'claude' ? 'Claude' : raw === 'xomni' ? 'Xomni' : 'Antigravity'
    return executeHandoverAndDispatch(p, controller, q, /\b(?:vscode|opencode|agy|folder|desktop|tic\s*tac\s*toe|build|create)\b/i.test(q))
  }

  if (START_GOAL_RE.test(q)) {
    const goals = ensureGoals(p, q)
    const step = goals.steps.find((s) => s.status !== 'done') ?? goals.steps[0]
    if (!step) return `All goals for **${p.name}** are already 100% complete.`
    const review = xomniReviewCodingStep(goals.workspacePath, goals.verifyCommand ?? '', '')
    if (!review.approved) return `⚠️ **Xomni Security Guard**: ${review.reason}`
    const personId = p.personId || ASHUTOSH_ID
    const dispatch = await dispatchToVsCodeAgent({ cardId: p.id, workspacePath: goals.workspacePath, prompt: `Project: ${p.name}\nRequirements: ${p.description || step.title}\nStep: ${step.title}`, vscodeAgent: goals.vscodeAgent ?? 'opencode', controller: goals.activeController, stepId: step.id, personId })
    startFreelancerWatcher(p.id, { verifyCommand: goals.verifyCommand, verifyUrl: goals.verifyUrl, vscodeAgent: goals.vscodeAgent ?? 'opencode', stepId: step.id, personId })
    return `🚀 **Started Goal Step \`${step.id}\`**: ${step.title}\n- **Controller**: ${goals.activeController} · **Workspace**: \`${goals.workspacePath}\`\n- **VS Code Dispatch**: ${dispatch.ok ? `Opened (${dispatch.mode}, session \`${dispatch.sessionId ?? 'active'}\`)` : `Failed: ${dispatch.error}`}`
  }

  return null
}
