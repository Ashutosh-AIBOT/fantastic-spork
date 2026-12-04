import type { DashboardProject, ProjectInsight } from '../../shared/dashboard-contract'
import { detectAgentAction, executeAgentAction, type AgentActionContext } from '../dashboard/agent-action-engine'
import { readCardWorldFeed } from '../card-runtime'
import { DEFAULT_FALLBACK_ID } from '../platforms/registry'
import { log } from '../logging'
import { logAgentChatActivity } from '../card-activity'
import { readCardFile } from '../skills-evolution/card-files-store'
import { getFocusSummary } from '../skills-evolution/focus-tracker'
import { listEveningIssues } from '../skills-evolution/evening-issues'
import type { CardControlDeps } from './deps'
import { cuaCoordinator } from './cua-coordinator'
import { type CodingController, handoverGoalsController, initFreelancerGoals, readFreelancerGoals } from './freelancer-goals'
import type { CardProcessRegistry } from './process-registry'

export interface CardAgentRunnerDeps {
  listProjects: () => Promise<DashboardProject[]>
  monitorStore: AgentActionContext['monitorStore']
  chatService?: AgentActionContext['chatService'] & {
    loadMessages?: (q: { projectId: string; channelId: string; limit?: number }) => Promise<{ messages: Array<{ userName?: string; userId?: string; text: string; atIso?: string }> }>
  }
  syncEngine?: AgentActionContext['syncEngine']
  getInsight?: (projectId: string) => Promise<ProjectInsight | null>
  aiProvider?: (projectId?: string) => Promise<{ chat: (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, opts?: { maxTokens?: number; temperature?: number }) => Promise<{ content: string }> } | null>
  listWorkspace?: () => Array<{ id: string; kind: string; title: string; pinTo: string[] }>
  knowledgeEvidence?: (projectId: string, q: string) => Promise<string>
  getParentBrief?: (personId: string) => Promise<string | null>
  recordWork?: (ev: { cardId: string; kind: 'note' | 'plan'; title: string; detail?: string; status: 'done' }, source: string) => void
  contentStudio?: CardControlDeps['contentStudio']
  processes?: CardProcessRegistry
}

async function gatherCardContext(p: DashboardProject, question: string, deps: CardAgentRunnerDeps) {
  const sources = (p.sources ?? []).filter((s) => s.enabled !== false)
  const channels = sources.flatMap((s) => (s.channels ?? []).map((c) => ({ sourceId: s.id, platform: (s as { platform?: string }).platform || p.appId || DEFAULT_FALLBACK_ID, id: c.id, name: c.name, agentWrite: Boolean(c.agentWrite), autoReply: Boolean(c.autoReply), persona: c.autoReplyPersona || 'professional' })))
  const threadSnippets: string[] = []
  let messageCount = 0
  if (deps.chatService?.loadMessages) {
    for (const ch of channels.slice(0, 6)) {
      const page = await deps.chatService.loadMessages({ projectId: p.id, channelId: ch.id, limit: 8 }).catch(() => ({ messages: [] }))
      const msgs = page.messages ?? []
      messageCount += msgs.length
      if (msgs.length > 0) {
        const lines = msgs.slice(-6).map((m) => `  - ${m.userName || m.userId || 'Someone'}: ${m.text.slice(0, 220)}`)
        threadSnippets.push(`### ${ch.platform.toUpperCase()} #${ch.name} (write=${ch.agentWrite}, autoReply=${ch.autoReply}/${ch.persona})\n${lines.join('\n')}`)
      }
    }
  }
  const insight = deps.getInsight ? await deps.getInsight(p.id).catch(() => null) : null
  const recentLogs = log.getRecent({ projectId: p.id }).slice(-8)
  const workspaceItems = (deps.listWorkspace?.() ?? []).filter((w) => w.pinTo.includes(p.id) || w.pinTo.includes('all'))
  const evidence = deps.knowledgeEvidence ? await deps.knowledgeEvidence(p.id, question).catch(() => '') : ''
  const worldFeed = await readCardWorldFeed(p, {
    searchKnowledge: deps.knowledgeEvidence ? async (q, limit) => [{ title: await deps.knowledgeEvidence!(p.id, q).then((t) => t.slice(0, 240)) }].slice(0, limit) : undefined
  }).catch(() => null)
  const guardrails = readCardFile(p.id, 'guardrails.md').content.slice(0, 1500)
  const customRules = readCardFile(p.id, 'custom-rules.md').content.slice(0, 1200)
  const inheritedSkills = readCardFile(p.id, 'inherited-skills.md').content.slice(0, 1200)
  const focus = getFocusSummary(p.id)
  const openIssues = listEveningIssues(p.id).filter((i) => i.status === 'open' || i.status === 'proposed').slice(-5)
  return { sources, channels, threadSnippets, messageCount, insight, recentLogs, workspaceItems, evidence, worldFeed, guardrails, customRules, inheritedSkills, focus, openIssues }
}

/** Runs A2A queries & delegated tasks inside a card's standalone context (L2-L12). */
export function createCardAgentRunner(deps: CardAgentRunnerDeps): NonNullable<CardControlDeps['cardAgents']> {
  const findCard = async (projectId: string): Promise<DashboardProject> => {
    const p = (await deps.listProjects()).find((x) => x.id === projectId)
    if (p) return p
    const levelMatch = /^(L(?:[2-9]|1[0-2])):/i.exec(projectId)
    if (levelMatch || /^(void-01|milky-way|orion-spur|solar-system|earth|world-jobs|world-news|earthly-identity|workspace|profile:|profile-home)/.test(projectId)) {
      const prefixLevel: Array<[RegExp, string]> = [
        [/^void-01/, 'L2'], [/^milky-way/, 'L3'], [/^orion-spur/, 'L4'], [/^solar-system/, 'L5'],
        [/^earth(?::|$)/, 'L6'], [/^world-/, 'L7'], [/^earthly-identity/, 'L8'], [/^workspace/, 'L9'],
        [/^profile:/, 'L10'], [/^profile-home/, 'L11']
      ]
      const matched = prefixLevel.find(([re]) => re.test(projectId))?.[1]
      const level = (levelMatch ? levelMatch[1].toUpperCase() : matched ?? 'L10') as DashboardProject['level']
      return { id: projectId, name: projectId, level, clientName: projectId, profileId: 'default', teamId: 'system', teamName: 'System', appId: DEFAULT_FALLBACK_ID, tokenSource: 'oauth', sourcePreference: 'browser_only', sources: [], monitors: [], powers: {}, cardType: 'freelance', createdAt: new Date().toISOString() }
    }
    throw new Error(`Card "${projectId}" not found.`)
  }

  const ask: NonNullable<CardControlDeps['cardAgents']>['ask'] = async (projectId, question, personId) => {
    const p = await findCard(projectId)
    const ctx = await gatherCardContext(p, question, deps)
    const parentBrief = deps.getParentBrief ? await deps.getParentBrief(personId).catch(() => null) : null
    const contextParts = [
      `Card: ${p.name} (id=${p.id}, level=${p.level ?? 'L12'}, type=${p.cardType ?? 'freelance'}, client=${p.clientName || p.name}, status=${p.workflowStatus ?? 'active'})${p.description ? `\nDescription: ${p.description}` : ''}`,
      `[1. LOCAL CARD RULES — HIGHEST PRECEDENCE]\n${ctx.guardrails}\n${ctx.customRules}`,
      `[2. INHERITED PARENT SKILLS — LOWEST PRECEDENCE, OVERRIDABLE BY LOCAL RULES]\n${ctx.inheritedSkills}`,
      ctx.focus.priorities.length || ctx.focus.latestScore !== null ? `[3. FOCUS PRIORITIES (7d avg=${ctx.focus.rolling7dAvg}, trend=${ctx.focus.trend})]\n${ctx.focus.priorities.map((x) => `- ${x}`).join('\n') || 'None set'}` : '',
      ctx.openIssues.length ? `[4. OPEN EVENING ISSUES]\n${ctx.openIssues.map((i) => `- [${i.severity}] ${i.issue} (${i.status})`).join('\n')}` : '',
      parentBrief ? `Parent Profile Home alignment (read-only):\n${parentBrief.slice(0, 600)}` : '',
      `Connected platforms: ${ctx.sources.map((s) => (s as { platform?: string }).platform || p.appId || DEFAULT_FALLBACK_ID).join(', ') || 'none yet'}`,
      `Monitored channels (${ctx.channels.length}): ${ctx.channels.map((c) => `#${c.name} [${c.platform}]`).join(', ') || 'none'}`,
      ctx.insight ? `Latest insight (${ctx.insight.status}, ${ctx.insight.progress}%): ${ctx.insight.situationLine}${ctx.insight.recentLine ? `\nRecent: ${ctx.insight.recentLine}` : ''}${ctx.insight.blockers?.length ? `\nBlockers: ${ctx.insight.blockers.map((b) => b.what).join('; ')}` : ''}` : '',
      ctx.threadSnippets.length ? `Recent channel messages:\n${ctx.threadSnippets.join('\n\n')}` : 'Recent channel messages: none stored yet.',
      ctx.workspaceItems.length ? `Pinned workspace deliverables:\n${ctx.workspaceItems.map((w) => `- [${w.kind}] ${w.title} (id=${w.id})`).join('\n')}` : '',
      ctx.recentLogs.length ? `Recent card logs:\n${ctx.recentLogs.map((l) => `- [${l.level}/${l.category}] ${l.message}`).join('\n')}` : '',
      (() => { const g = readFreelancerGoals(p.id); return g ? `Freelancer Goals (${g.completionPercent}% complete, Active Controller: ${g.activeController}, Workspace: ${g.workspacePath}):\n${g.steps.map((s) => `- [${s.status}] ${s.title}${s.notes ? ` (${s.notes})` : ''}`).join('\n')}${g.lastVerify ? `\nLast Verify: testsOk=${g.lastVerify.testsOk}, browserOk=${g.lastVerify.browserOk}, screenshot=${g.lastVerify.screenshotPath ?? 'none'}` : ''}` : '' })(),
      ctx.evidence ? `Knowledge evidence:\n${ctx.evidence}` : ''
    ].filter(Boolean).join('\n\n')

    const provider = deps.aiProvider ? await deps.aiProvider(p.id).catch(() => null) : null
    let answer = ''
    if (provider) {
      try {
        const res = await provider.chat([
          { role: 'system', content: `You are Xomni, the dedicated card agent of "${p.name}" (${p.cardType ?? 'freelance'}). The Profile Home agent asked you a question over A2A. Answer strictly from this card's standalone context below — cite channel names, senders, deliverables, and what is missing if a channel has no messages yet.` },
          { role: 'user', content: `Question from Profile Home: ${question}\n\n---\n${contextParts.slice(0, 12000)}` }
        ], { maxTokens: 700, temperature: 0.2 })
        answer = res.content.trim()
      } catch { /* structured fallback below */ }
    }
    if (!answer) answer = contextParts
    log.project(p.id, 'info', 'a2a', `A2A ask from Profile Home: ${question.slice(0, 120)}`, { cardType: p.cardType ?? 'freelance', messages: ctx.messageCount }, p.name)
    logAgentChatActivity({ cardId: p.id, level: (p.level as 'L12') ?? 'L12', question: `[A2A] ${question}`, answer: answer.slice(0, 500) })
    return {
      projectId: p.id,
      cardName: p.name,
      cardType: p.cardType ?? 'freelance',
      clientName: p.clientName,
      agent: 'xomni',
      answer,
      contextStats: { sources: ctx.sources.length, channels: ctx.channels.length, messagesRead: ctx.messageCount, workspaceItems: ctx.workspaceItems.length, recentLogs: ctx.recentLogs.length }
    }
  }

  const act: NonNullable<CardControlDeps['cardAgents']>['act'] = async (projectId, task, personId, opts) => {
    const p = await findCard(projectId)
    const proc = deps.processes?.register({ cardId: p.id, kind: 'a2a_task', label: task })
    try {
      if (proc?.signal.aborted) throw new Error('Task aborted.')
      if ((p.cardType ?? 'freelance') === 'content_creation' && deps.contentStudio && /\b(video|clip|script|short|trend|studio|create)\b/i.test(task)) {
        const res = await deps.contentStudio.create({ projectId: p.id, topic: task, personId, createClip: !/\bno clip\b/i.test(task) })
        proc?.finish('completed')
        return { projectId: p.id, cardName: p.name, ok: true, reply: res.summary, actionType: 'content_studio' }
      }
      if (String(p.cardType ?? '') === 'freelance' || String(p.cardType ?? '') === 'freelancer') {
        const handoverMatch = /\bhandover(?:\s+to)?\s+(xomni|hermes|openclaw)\b/i.exec(task)
        if (handoverMatch) {
          const target = (handoverMatch[1]!.toLowerCase() === 'hermes' ? 'Hermes' : handoverMatch[1]!.toLowerCase() === 'openclaw' ? 'OpenClaw' : 'Xomni') as CodingController
          const goals = readFreelancerGoals(p.id) ? handoverGoalsController(p.id, target) : null
          cuaCoordinator.handoverSession(p.id, target, p.name, p.level ?? 'L12')
          proc?.finish('completed')
          return { projectId: p.id, cardName: p.name, ok: true, reply: goals ? `Controller handed over to ${target} (${goals.completionPercent}% complete, VS Code preserved).` : `Computer Use session handed over to ${target}.`, actionType: 'freelancer_handover' }
        }
        const wsMatch = /\bworkspace\s*[:=]\s*([^\s,;]+)(?:\s+steps\s*[:=]\s*(.+))?/i.exec(task)
        if (wsMatch && /\b(init|start|create|set)\b.*\bgoals?\b/i.test(task)) {
          const ws = wsMatch[1]!.trim()
          const steps = (wsMatch[2] ?? 'Scaffold project,Implement core logic & tests,Verify in browser').split(/[|;]/).map((s) => s.trim()).filter(Boolean)
          const goals = initFreelancerGoals({ cardId: p.id, cardName: p.name, workspacePath: ws, requirementsText: task, steps, controller: 'Xomni' })
          cuaCoordinator.requestStart({ cardId: p.id, cardName: p.name, level: p.level ?? 'L12', agent: 'Xomni', source: 'sidebar', task: steps[0] ?? task.slice(0, 80), resource: 'vscode', urgency: 'normal', estimatedTimeSec: 180 })
          proc?.finish('completed')
          return { projectId: p.id, cardName: p.name, ok: true, reply: `Initialized Freelancer goals (${goals.steps.length} steps) at \`${goals.workspacePath}\` with controller **${goals.activeController}**.`, actionType: 'freelancer_init_goals' }
        }
      }
      const prompt = opts?.channel && !task.includes('#') ? `/ai-ans #${opts.channel}${opts.persona ? ` [${opts.persona}]` : ''} : ${task}` : task
      const action = detectAgentAction(prompt, p)
      if (action) {
        const provider = deps.aiProvider ? await deps.aiProvider(p.id).catch(() => null) : null
        const llmGenerate = provider ? async (pr: string, sys?: string) => (await provider.chat([...(sys ? [{ role: 'system' as const, content: sys }] : []), { role: 'user' as const, content: pr }], { maxTokens: 600, temperature: 0.3 })).content : undefined
        const res = await executeAgentAction(action, { projectId: p.id, project: p, chatService: deps.chatService, syncEngine: deps.syncEngine, monitorStore: deps.monitorStore, llmGenerate })
        log.project(p.id, res.ok ? 'info' : 'warn', 'a2a', `A2A task (${action.type}): ${res.ok ? 'ok' : 'refused'}`, { channel: opts?.channel }, p.name)
        deps.recordWork?.({ cardId: p.id, kind: 'note', title: `${p.name}: ${action.type}`, detail: res.replyMarkdown.slice(0, 200), status: 'done' }, 'card-a2a')
        proc?.finish(res.ok ? 'completed' : 'failed')
        return { projectId: p.id, cardName: p.name, ok: res.ok, reply: res.replyMarkdown, actionType: action.type }
      }
      const asked = await ask(projectId, task, personId)
      proc?.finish('completed')
      return { projectId: p.id, cardName: p.name, ok: true, reply: asked.answer, actionType: 'ask' }
    } catch (err) {
      proc?.finish('failed')
      throw err
    }
  }

  return { ask, act }
}
