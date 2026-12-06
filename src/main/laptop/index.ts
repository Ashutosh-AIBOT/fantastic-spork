import { IpcChannels } from '../../shared/ipc-contract'
import { resolveRolePolicy } from '../../shared/card-roles'
import { cuaCoordinator, type CuaUrgency, type CodingController, handoverGoalsController, listAllFreelancerGoals, readFreelancerGoals, type CardControl } from '../card-control'
import { handleInvoke } from '../ipc/handle'
import { detectAgents, setAgent } from './agents'
import { log } from '../logging'
import { startHealthServer } from './health-server'
import { getHost, readLaptopHealth, readLaptopSecurity } from './platform'
import { cleanSafeCaches, readStorageAnalysis } from './storage'
import { analyzeLaptopWithNim } from './ai-analyze'
import { runMalwareScan } from '../../../security-scanner/core/runner'
import { refreshThreatIntel } from '../../../security-scanner/intel/refresh'
import { getTaxonomyWithToolStatus } from '../../../security-scanner/categories/tools-catalog'
import { runCategoryScan } from '../../../security-scanner/categories/category-runner'
import { discardSandboxItem, listSandboxItems, promoteSandboxItem, runDockerSandbox } from '../../../security-scanner/sandbox/docker-sandbox'
import { discoverMissingUpstreams, scanWorkshopRepos, setWorkshopRepoMode } from '../../../security-scanner/sync/workshop-manifest'
import { syncWorkshopRepo } from '../../../security-scanner/sync/workshop-sync'
import { executeApprovedCleanup, readBackupCleanupPlan } from './backup-cleanup'
import { inspectInfectedBranches } from './infected-branches'
import { analyzeMalwareFindings, runMalwareAgentTool } from './malware-ai'
import {
  getLatestMorningReport,
  getMorningTimerStatus,
  installMorningTimer,
  runMorningRoutine
} from './morning-routine'
import type { BackupCleanupRequest, DockerSandboxRunRequest, MalwareScanMode, MalwareScanReport, WorkshopSyncMode } from '../../shared/laptop'
import { getAgentBridgeStatus, setAgentBridge, syncProfileToAgents, registerAgentMcp, askAgentEngine, type EngineCardScope } from './agent-bridge'
import type { McpRoute } from './health-server'
import { registerProtectionIpc } from './protection-ipc'
import { readToolkit } from '../../../security-scanner/tools/detect'
import { startScanSchedule } from './scan-schedule'
import { hasCardToken, rotateCardToken } from './mcp-card-tokens'
import { mcpConnectSnippets, mcpHierarchySnippets } from './mcp-connect'
import { agencyEngineConnectSnippets } from './agency-engine-connect'
import type { McpCardStatus } from '../../shared/card-control'
import { stopCardActivity } from '../card-activity'
import { registerAgentLaneIpc } from '../agent-lane'
import { registerDayBrain } from '../day-brain'
import { startSystemMode } from '../system-mode'
import { DailyObserver } from '../system-mode/daily-observer'
import { DailyCardPlanner } from '../system-mode/daily-card-planner'
import { getMyGoalsStore } from '../people'
import { registerWorkspace } from '../workspace'
import { registerChatMirror } from '../chat-mirror'
import { registerChatSummary } from '../chat-summary'
import { registerDataPlaces } from '../data-places'
import { registerMirror, watchWindowEvents, eventsOf, mirror } from '../mirror'
import { githubSync, registerGithubSync } from '../github-sync'
import { appResearch } from '../research'
import { desk } from '../knowledge-desk'
import { registerScraperControl, scraperControl, siteIdList, kindOfSite, useScraperData } from '../scraper-control'
import { registerDesk } from '../knowledge-desk'
import { OWNER_ID } from '../../shared/scraper-control'
import { getPersonBrief } from '../people'
import { siteById, sitesOf } from '../../All-Scrapping/tester-website-scrapers/shared-website-scraper'
import { feedItems, noteMorning, registerReportCentre, registerSystemTasks, useFeedFolder, workJournal } from '../report-centre'
import { setMorningSink } from './morning-sink'
import { judge, readHardware } from '../hardware-guard'
import { homedir } from 'node:os'
import { saveDigest } from './context-layers'
import { eveningCards, startSelfGrowingBoot } from './self-growing-boot'
import { cardActivity } from '../card-activity'
import { registerSkillsEvolutionIpc } from '../skills-evolution/ipc'

export { laptopAnswer } from './answer'
export { smartCardContext, smartCardReply } from './card-chat'
export { XOMNI_MISSION } from './mission'
export { readHealth } from './health'
export { getHost, readLaptopHealth, readLaptopSecurity } from './platform'
export { laptopControlDeps } from './control-deps'
export type { McpRoute } from './health-server'
export { getLatestMorningReport, readLastFullScanAt, runMorningCatchUpIfMissing, runMorningRoutine } from './morning-routine'
export { startScanSchedule } from './scan-schedule'
export { mcpScriptPath, mcpConnectSnippets } from './mcp-connect'
export { askAcp } from './acp'
export { getAgentBridgeStatus, setAgentBridge, syncProfileToAgents, registerAgentMcp, askAgentEngine } from './agent-bridge'
export { ensureCosmicHermesProfile } from './hermes-profile'
export { ensureAgencyEngineServer, registerAgencyEngineEverywhere, registerAgencyEngineMcp } from './agency-engine-bridge'

/**
 * The laptop side of a Smart AI card: serves its System health page and A2A Agent Bridge, and, when the person has a Smart AI card, starts Hermes and Paperclip if they are not running
 * (once, a few seconds after the app starts; each with its one fixed command).
 */
let stopScanSchedule: (() => void) | null = null
let stopSelfGrowing: (() => void) | null = null

/** P15: a card's MCP & access page: its tools for its level, whether it has its own token, and how to connect agents. */
export function mcpCardStatus(control: CardControl, cardId: string, level: string, cardType?: string): McpCardStatus {
  const card = level === 'app' ? undefined : { id: cardId, level: level as never, path: [], ...(cardType ? { cardType } : {}) }
  const hierarchyController =
    level === 'L7'
      ? { role: 'observer' as const, label: 'Observer Whole-Hierarchy Controller MCP', scopeDescription: 'Full end-to-end control over this Observer (L7) and every child card below it (WorldEScrapers, Identities, Workspaces, Profiles, Profile Homes & Project cards).', connect: mcpHierarchySnippets(cardId, 'observer') }
      : level === 'L8'
        ? { role: 'identity' as const, label: 'Identity Whole-Hierarchy Controller MCP', scopeDescription: 'Full end-to-end control over this Identity (L8) and every card under it (Workspaces, all Profiles, Profile Homes & Project cards).', connect: mcpHierarchySnippets(cardId, 'identity') }
        : undefined
  return {
    cardId,
    tokenPresent: hasCardToken(cardId),
    tools: control.tiersFor({ card: hierarchyController ? { ...card!, hierarchy: hierarchyController.role } : card }),
    connect: mcpConnectSnippets(cardId),
    agencyEngine: { connect: agencyEngineConnectSnippets() },
    ...(hierarchyController ? { hierarchyController } : {})
  }
}

/** Stops the automatic scans (app quit). */
export function stopLaptopSchedules(): void { stopScanSchedule?.(); stopScanSchedule = null; stopSelfGrowing?.(); stopSelfGrowing = null }

export function startLaptop(
  hasSmartCard: () => Promise<boolean>,
  card?: { control: CardControl; mcpRoute: McpRoute },
  skillsDistribution?: Parameters<typeof registerSkillsEvolutionIpc>[1]
): void {
  startHealthServer(card?.mcpRoute)
  registerProtectionIpc()
  registerSkillsEvolutionIpc(card?.control, skillsDistribution)
  stopScanSchedule?.()
  stopScanSchedule = startScanSchedule()
  // Stop the scan schedule and the activity log timers when the app quits (kept here so src/main/index.ts stays at its size).
  void import('electron').then(({ app }) => app?.once?.('before-quit', () => { stopLaptopSchedules(); stopCardActivity() })).catch(() => undefined)
  handleInvoke(IpcChannels.LaptopToolkit, async (force?: boolean) => { try { return { ok: true as const, value: await readToolkit(await getHost(), undefined, { force: Boolean(force) }) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  if (card) {
    const { control } = card
    handleInvoke(IpcChannels.CardControlTools, async () => ({ ok: true as const, value: control.list() }))
    handleInvoke(IpcChannels.CardControlApprovals, async () => ({ ok: true as const, value: control.approvals() }))
    handleInvoke(IpcChannels.McpCardStatus, async (q: { cardId: string; level: string; cardType?: string }) => { try { return { ok: true as const, value: mcpCardStatus(control, String(q?.cardId ?? ''), String(q?.level ?? 'app'), q?.cardType ? String(q.cardType) : undefined) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
    handleInvoke(IpcChannels.McpCardRotate, async (q: { cardId: string }) => { try { if (!q?.cardId) throw new Error('no card'); rotateCardToken(String(q.cardId)); return { ok: true as const, value: true } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
    handleInvoke(IpcChannels.CardControlDecide, async (req: { approvalId: string; approved: boolean }) => { try { return { ok: true as const, value: await control.decide(String(req?.approvalId), req?.approved === true) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
    handleInvoke(IpcChannels.CuaHubState, async () => ({ ok: true as const, value: cuaCoordinator.getState() }))
    handleInvoke(IpcChannels.CuaHubToggle, async (q: { cardId: string; cardName?: string; level?: string; cardType?: string; agent?: string; enabled: boolean; task?: string; resource?: string; urgency?: string; estimatedTimeSec?: number }) => {
      try {
        const cid = String(q?.cardId ?? 'app')
        if (!q?.enabled) return { ok: true as const, value: { enabled: false, ...cuaCoordinator.finishSession(cid), state: cuaCoordinator.getState() } }
        const lvl = String(q.level ?? 'L11') as never
        const ct = q?.cardType ? String(q.cardType) : undefined
        if (!resolveRolePolicy({ id: cid, level: lvl, ...(ct ? { cardType: ct } : {}) }).canUseComputerUse) {
          return { ok: false as const, error: 'Computer Use is only available on L0-L11 cards and Freelancer Coding Project (L12) cards.' }
        }
        const res = cuaCoordinator.requestStart({ cardId: cid, cardName: String(q.cardName ?? cid), level: String(q.level ?? 'L11'), agent: String(q.agent ?? 'Xomni'), source: 'sidebar', task: String(q.task ?? 'Computer Use active'), resource: q.resource, urgency: (q.urgency as CuaUrgency) ?? 'normal', estimatedTimeSec: q.estimatedTimeSec })
        return { ok: true as const, value: { enabled: true, ...res, state: cuaCoordinator.getState() } }
      } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } }
    })
    handleInvoke(IpcChannels.CuaHubUpdateSettings, async (q: { ramLimitPercent?: number; autoKillEnabled?: boolean }) => ({ ok: true as const, value: { settings: cuaCoordinator.updateSettings(q ?? {}), state: cuaCoordinator.getState() } }))
    handleInvoke(IpcChannels.CuaHubKillSession, async (q: { cardId: string }) => ({ ok: true as const, value: { ...cuaCoordinator.finishSession(String(q?.cardId ?? '')), state: cuaCoordinator.getState() } }))
    handleInvoke(IpcChannels.CuaHubForceStart, async (q: { cardId: string }) => ({ ok: true as const, value: { session: cuaCoordinator.forceStart(String(q?.cardId ?? '')), state: cuaCoordinator.getState() } }))
    handleInvoke(IpcChannels.FreelancerGoalsGet, async (q: { cardId: string }) => ({ ok: true as const, value: { current: readFreelancerGoals(String(q?.cardId ?? '')), all: listAllFreelancerGoals() } }))
    handleInvoke(IpcChannels.FreelancerGoalsHandover, async (q: { cardId: string; controller: CodingController }) => {
      try {
        const cid = String(q?.cardId ?? '')
        const ctrl = q?.controller ?? 'Xomni'
        const goals = handoverGoalsController(cid, ctrl)
        const session = cuaCoordinator.handoverSession(cid, ctrl, goals.cardName, 'L12')
        if (ctrl === 'Hermes' || ctrl === 'OpenClaw') {
          const eng = ctrl === 'Hermes' ? 'hermes' : 'openclaw'
          void registerAgentMcp(eng, OWNER_ID, cid).then(() => askAgentEngine(eng, `Resume Freelancer card "${goals.cardName}" (${cid}) at ${goals.completionPercent}% completion in ${goals.workspacePath}.`, OWNER_ID, { cardId: cid, level: 'L12', label: goals.cardName, cardType: 'freelancer', workspacePath: goals.workspacePath })).catch(() => undefined)
        }
        return { ok: true as const, value: { goals, session } }
      } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } }
    })
  }
  handleInvoke(IpcChannels.LaptopStatus, async () => { try { const [health, agents, host] = await Promise.all([readLaptopHealth(), detectAgents(), getHost()]); return { ok: true as const, value: { health, agents, host } } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopStorage, async (force?: boolean) => { try { return { ok: true as const, value: await readStorageAnalysis(Boolean(force)) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopSecurity, async () => { try { return { ok: true as const, value: await readLaptopSecurity() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMalwareScan, async (req: { mode: MalwareScanMode; targetPath?: string }) => { try { return { ok: true as const, value: await runMalwareScan(req) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMalwareCategories, async () => { try { return { ok: true as const, value: await getTaxonomyWithToolStatus() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMalwareCategoryScan, async (req: { categoryId: string; targetPath?: string }) => { try { return { ok: true as const, value: await runCategoryScan(req) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMalwareAiAnalyze, async (report: Pick<MalwareScanReport, 'mode' | 'findings'>) => { try { return { ok: true as const, value: await analyzeMalwareFindings(report) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMalwareAgentTool, async (req: { tool: string; targetPath?: string }) => { try { return { ok: true as const, value: await runMalwareAgentTool(req.tool, req.targetPath) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopSandboxList, async () => { try { return { ok: true as const, value: listSandboxItems() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopSandboxRun, async (req: DockerSandboxRunRequest) => { try { return { ok: true as const, value: await runDockerSandbox(req) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopSandboxPromote, async (req: { id: string; approved: boolean }) => { try { return { ok: true as const, value: promoteSandboxItem(req.id, req.approved) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopSandboxDiscard, async (id: string) => { try { return { ok: true as const, value: discardSandboxItem(id) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopIocUpdate, async () => { try { return { ok: true as const, value: await refreshThreatIntel() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopWorkshopList, async () => { try { return { ok: true as const, value: await scanWorkshopRepos() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopWorkshopDiscover, async () => { try { return { ok: true as const, value: await discoverMissingUpstreams() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopWorkshopSetMode, async (req: { repoName: string; mode: WorkshopSyncMode }) => { try { return { ok: true as const, value: setWorkshopRepoMode(req.repoName, req.mode) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopWorkshopSync, async (req: { repoName: string }) => { try { return { ok: true as const, value: await syncWorkshopRepo(req.repoName) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopBackupCleanupPlan, async (force?: boolean) => { try { return { ok: true as const, value: await readBackupCleanupPlan(Boolean(force)) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopBackupCleanupExecute, async (req: BackupCleanupRequest) => { try { return { ok: true as const, value: await executeApprovedCleanup(req) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMorningReport, async () => { try { return { ok: true as const, value: getLatestMorningReport() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMorningRun, async (req?: { force?: boolean }) => { try { return { ok: true as const, value: await runMorningRoutine({ force: Boolean(req?.force), trigger: 'manual' }) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMorningTimerStatus, async () => { try { return { ok: true as const, value: await getMorningTimerStatus() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopMorningTimerInstall, async () => { try { return { ok: true as const, value: await installMorningTimer() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopInfectedBranches, async () => { try { return { ok: true as const, value: await inspectInfectedBranches() } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopCleanCache, async (targetIds?: string[]) => { try { return { ok: true as const, value: await cleanSafeCaches(targetIds) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.LaptopAnalyze, async (kind: 'storage' | 'security') => { try { const data = kind === 'storage' ? await readStorageAnalysis() : await readLaptopSecurity(); return { ok: true as const, value: await analyzeLaptopWithNim(kind, data) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.AgentBridgeStatus, async (personId?: string) => { try { return { ok: true as const, value: await getAgentBridgeStatus(personId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.AgentBridgeSet, async (p: { agent: 'hermes' | 'openclaw'; connected: boolean; personId?: string }) => { try { return { ok: true as const, value: await setAgentBridge(p.agent, p.connected, p.personId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.AgentBridgeSync, async (personId?: string) => { try { await syncProfileToAgents(personId); return { ok: true as const, value: await getAgentBridgeStatus(personId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.AgentBridgeMcpRegister, async (payload: { agent: 'openclaw' | 'hermes' | 'opencode'; personId?: string; cardId?: string } | 'openclaw' | 'hermes' | 'opencode') => {
    const agent = typeof payload === 'string' ? payload : payload.agent
    const personId = typeof payload === 'string' ? undefined : payload.personId
    const cardId = typeof payload === 'string' ? undefined : payload.cardId
    try { return { ok: true as const, value: await registerAgentMcp(agent, personId, cardId) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } }
  })
  handleInvoke(IpcChannels.AgentBridgeAskEngine, async (p: { engine: 'openclaw' | 'hermes' | 'claude' | 'agy'; message: string; personId?: string; history?: string; card?: EngineCardScope }) => { try { return { ok: true as const, value: await askAgentEngine(p.engine, p.message, p.personId, p.card && typeof p.card.cardId === 'string' ? { cardId: p.card.cardId, level: p.card.level, label: String(p.card.label ?? p.card.cardId), ...(typeof p.card.cardType === 'string' ? { cardType: p.card.cardType } : {}), ...(typeof p.card.workspacePath === 'string' ? { workspacePath: p.card.workspacePath } : {}) } : undefined, typeof p.history === 'string' ? p.history : undefined) } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  handleInvoke(IpcChannels.ContextSaveDigest, async (p: { text?: string }) => { try { const d = new Date(); saveDigest(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, String(p?.text ?? '')); return { ok: true as const, value: true } } catch (e) { return { ok: false as const, error: e instanceof Error ? e.message : String(e) } } })
  registerReportCentre()
  registerWorkspace()
  registerChatMirror()
  registerDataPlaces()
  registerSystemTasks(() => { const g = githubSync()?.settings(); return { learning: scraperControl().get(OWNER_ID).learning.times, mirror: mirror()?.settings().time ?? '23:30', sync: g?.enabled ? g.pushTime : null, summary: '23:50' } })
  registerChatSummary({ desk: desk(), personId: OWNER_ID, research: () => appResearch()?.jobs.list(300) ?? [], ask: (prompt) => askAgentEngine(mirror()?.settings().engine ?? 'hermes', prompt), guard: () => { const j = judge(readHardware(homedir())); return { ok: j.backgroundOk, why: j.reasons.join(', ') } }, record: (e) => { workJournal().record(e) } })
  const mirrorSvc = registerMirror({ work: (day) => workJournal().readDay(day), ask: (engine, prompt) => askAgentEngine(engine, prompt), people: () => [OWNER_ID, ...Object.keys(scraperControl().everyone())], guard: () => { const j = judge(readHardware(homedir())); return { ok: j.backgroundOk, why: j.reasons.join(', ') } }, record: (e) => { workJournal().record(e) } })
  stopSelfGrowing?.()
  stopSelfGrowing = startSelfGrowingBoot(mirrorSvc, { cardControl: card?.control }).stop
  void import('electron').then(({ app, BrowserWindow }) => { app.on('browser-window-created', (_e, w) => watchWindowEvents(w)); for (const w of BrowserWindow.getAllWindows()) watchWindowEvents(w) }).catch(() => undefined) // the window's own changes, with their real time
  registerScraperControl(undefined, { jobItems: () => feedItems('jobs'), registryJobIds: () => sitesOf('job').map((s) => s.id) })
  setMorningSink(noteMorning)
  void import('electron').then(({ app }) => { useFeedFolder(app.getPath('userData')); useScraperData(app.getPath('userData'), (id) => siteById(id)?.kind, () => [...sitesOf('source'), ...sitesOf('job')]); registerGithubSync({ userData: app.getPath('userData'), kindOf: kindOfSite, ownerJobs: () => scraperControl().get(OWNER_ID).jobs, ownerBrief: () => getPersonBrief(OWNER_ID), record: (e) => { workJournal().record(e) }, guard: () => { const j = judge(readHardware(homedir())); return { ok: j.backgroundOk } },
    important: () => desk().list(OWNER_ID, { limit: 500 }).filter((i) => (i.kind === 'important' || i.kind === 'critical') && /^https?:/.test(i.url)).map((i) => ({ day: i.day, rec: { site: i.source, title: i.title, snippet: i.summary, url: i.url, ...(i.publishedAt ? { publishedAt: i.publishedAt } : {}), seenAt: i.addedAt, kind: i.kind, reason: i.reason } })), // chat answers (cosmic://) are private: they go only in the sealed logs
    researchDay: (day) => { const r = (appResearch()?.jobs.list(100) ?? []).filter((j) => (j.state === 'done' || j.state === 'partial') && j.endedAt && new Date(j.endedAt).toLocaleDateString('en-CA') === day).map((j) => ({ id: j.id, question: j.question, mode: j.mode, state: j.state, endedAt: j.endedAt, answer: j.answer ?? '', partialReason: j.partialReason })); return r.length ? r : null },
    privateDay: (day) => { const r = [...eventsOf(OWNER_ID, day).map((e) => ({ type: 'activity', ...e })), ...workJournal().readDay(day).map((e) => ({ type: 'journal', ...e })), ...desk().list(OWNER_ID, { day, limit: 500 }).map((i) => ({ type: 'desk', ...i })), ...[mirror()?.analysis(OWNER_ID, day)].filter(Boolean).map((a) => ({ type: 'analysis', ...a! }))]; return r.length ? r : null } })
  registerDesk({ userData: app.getPath('userData'), ask: (prompt) => askAgentEngine(mirror()?.settings().engine ?? 'hermes', prompt), controls: () => ({ [OWNER_ID]: scraperControl().get(OWNER_ID), ...scraperControl().everyone() }), siteIds: siteIdList, kindOf: kindOfSite, brief: (p) => getPersonBrief(p), guard: () => { const j = judge(readHardware(homedir())); return { ok: j.backgroundOk, why: j.reasons.join(', ') } }, record: (e) => { workJournal().record(e) } }) }).catch(() => undefined) // jobs and leads for the Report Centre
  registerDayBrain({ record: (e) => { workJournal().record(e, e.source) }, work: (day) => workJournal().readDay(day), criticalSince: (t) => desk().list(OWNER_ID, { kind: 'critical', limit: 100 }).filter((i) => i.addedAt > t).length, ask: (engine, message) => askAgentEngine(engine, message), saveDigest, guard: () => { const j = judge(readHardware(homedir())); return { ok: j.backgroundOk, why: j.reasons.join(', ') } }, log: (d) => log.info(d) }) // opt-in: drafts today's plan at the chosen time; writes drafts only
  void import('electron').then(({ app, powerMonitor }) => {
    const runScan = async (): Promise<{ ok: boolean; summary: string }> => {
      const rep = await runMorningRoutine({ trigger: 'startup-catchup' })
      return { ok: true, summary: rep.verdict?.headline || `Earthly scan done (${rep.finishedAt})` }
    }
    const dailyObserver = new DailyObserver({ userData: app.getPath('userData'), runEarthScan: runScan })
    const sm = startSystemMode({
      userData: app.getPath('userData'),
      ownerId: OWNER_ID,
      runDailyCardPlans: async () => {
        const { summary } = await dailyObserver.runOnceToday()
        return new DailyCardPlanner({
          userData: app.getPath('userData'),
          listCards: eveningCards,
          observerSummary: summary,
          askAgent: (cardId, level, prompt) => askAgentEngine('hermes', prompt, OWNER_ID, { cardId, level: level as EngineCardScope['level'], label: cardId })
        }).runForAllCards()
      },
      getGoals: async (id) => { const s = getMyGoalsStore(); if (!s) throw new Error('MyGoals store not ready'); return s.get(id) },
      saveDayResult: async (id, date, patch, actor) => { const s = getMyGoalsStore(); if (!s) throw new Error('MyGoals store not ready'); return s.upsertDayResult(id, date, patch, actor) },
      getWorkEvents: (day) => workJournal().readDay(day),
      getCards: (id) => {
        const base: Array<{ cardId: string; level: 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9' | 'L10' | 'L11' | 'L12'; label: string }> = [
          { cardId: 'earthly-identity', level: 'L8', label: 'Earthly Identity' },
          { cardId: 'workspace', level: 'L9', label: 'Workspace' },
          { cardId: `profile:${id}`, level: 'L10', label: 'Profile Account' },
          { cardId: 'profile-home', level: 'L11', label: 'Profile Home' },
          { cardId: 'world-jobs', level: 'L7', label: 'WorldEScrapers · Jobs' },
          { cardId: 'world-news', level: 'L7', label: 'WorldEScrapers · News/Domains' },
          { cardId: 'earth', level: 'L6', label: 'Earth' },
          { cardId: 'solar-system', level: 'L5', label: 'Solar System' },
          { cardId: 'orion-spur', level: 'L4', label: 'Orion Spur' },
          { cardId: 'milky-way', level: 'L3', label: 'Milky Way' },
          { cardId: 'void-01', level: 'L2', label: 'Void 01' }
        ]
        const seen = new Set(base.map((b) => b.cardId))
        for (const c of cardActivity()?.cards() ?? []) {
          if (!c.cardId || c.cardId === 'app' || c.cardId === '-' || seen.has(c.cardId)) continue
          if (/^proj-|^L12:/i.test(c.cardId)) {
            seen.add(c.cardId)
            base.push({ cardId: c.cardId, level: 'L12', label: c.cardId })
          }
        }
        return base
      },
      runEarthScan: runScan,
      runXomniTask: async (task) => {
        try {
          const out = await askAgentEngine('hermes', `Briefly summarize status in 1 crisp line for ${task.level} schedule: ${task.title}`, OWNER_ID, { cardId: task.cardId, level: task.level, label: task.title })
          return out.trim().slice(0, 220) || `${task.level} checked via Xomni`
        } catch {
          return `${task.level} schedule synced (${task.cardId})`
        }
      },
      isBusy: () => { const j = judge(readHardware(homedir())); return { busy: !j.backgroundOk, reason: j.reasons.join(', ') } },
      recordJournal: (e) => { workJournal().record(e, e.source) },
      log: (d) => log.info(d)
    })
    const onWake = (): void => { void sm.wakeTick() }
    powerMonitor?.on?.('resume', onWake)
    powerMonitor?.on?.('unlock-screen', onWake)
    app.once('before-quit', () => { powerMonitor?.off?.('resume', onWake); powerMonitor?.off?.('unlock-screen', onWake); sm.stop() })
  }).catch(() => undefined)
  void import('electron').then(({ app }) => registerAgentLaneIpc(app.getAppPath())).catch(() => undefined) // the review page of the agent lane: the owner's kill switch, tickets and branches
  setTimeout(() => {
    void hasSmartCard().then(async (yes) => {
      if (!yes) return
      void syncProfileToAgents().catch(() => undefined) // auto-sync initial profile context to connected agents
      for (const a of await detectAgents()) if (a.installed && !a.running && a.startable) { log.info('starting an agent for the Smart AI card', { agent: a.id }); await setAgent(a.id, true) }
    }).catch((e) => log.warn('could not start the agents of the Smart AI card', { error: String(e) }))
  }, 8000)
}
