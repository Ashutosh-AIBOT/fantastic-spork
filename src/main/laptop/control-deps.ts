import type { CardControlDeps } from '../card-control'
import { runCategoryScan } from '../../../security-scanner/categories/category-runner'
import { getTaxonomyWithToolStatus } from '../../../security-scanner/categories/tools-catalog'
import { updateIocFeeds } from '../../../security-scanner/core/ioc-feeds'
import { runMalwareScan } from '../../../security-scanner/core/runner'
import { discardSandboxItem, listSandboxItems, promoteSandboxItem, runDockerSandbox } from '../../../security-scanner/sandbox/docker-sandbox'
import { discoverMissingUpstreams, scanWorkshopRepos, setWorkshopRepoMode } from '../../../security-scanner/sync/workshop-manifest'
import { syncWorkshopRepo } from '../../../security-scanner/sync/workshop-sync'
import { safeDeleter } from '../../../security-scanner/cleanup/safe-delete'
import { getAgentBridgeStatus, syncProfileToAgents } from './agent-bridge'
import { analyzeLaptopWithNim } from './ai-analyze'
import { executeApprovedCleanup, readBackupCleanupPlan } from './backup-cleanup'
import { readHealth } from './health'
import { inspectInfectedBranches } from './infected-branches'
import { MALWARE_AGENT_TOOLS, runMalwareAgentTool } from './malware-ai'
import { getLatestMorningReport, getMorningTimerStatus, runMorningRoutine } from './morning-routine'
import { readSecurityReport } from './security'
import { cleanSafeCaches, readStorageAnalysis } from './storage'

/** The laptop side of card control: live readings, scans, sandbox, repo sync, cleanup and the morning routine. */
export function laptopControlDeps(): Pick<CardControlDeps, 'laptop' | 'security' | 'workshop' | 'agents' | 'protection'> {
  const del = safeDeleter()
  return {
    laptop: {
      health: readHealth, storage: readStorageAnalysis, security: readSecurityReport, cleanCaches: cleanSafeCaches,
      analyze: async (kind) => analyzeLaptopWithNim(kind, kind === 'storage' ? await readStorageAnalysis() : await readSecurityReport())
    },
    security: {
      agentToolNames: MALWARE_AGENT_TOOLS,
      scan: runMalwareScan, categories: getTaxonomyWithToolStatus, categoryScan: runCategoryScan,
      agentTool: runMalwareAgentTool, iocUpdate: updateIocFeeds, infectedBranches: inspectInfectedBranches,
      sandboxList: listSandboxItems, sandboxRun: runDockerSandbox,
      sandboxPromote: (id) => promoteSandboxItem(id, true), sandboxDiscard: discardSandboxItem
    },
    workshop: {
      list: scanWorkshopRepos, discover: discoverMissingUpstreams, setMode: setWorkshopRepoMode, sync: syncWorkshopRepo,
      cleanupPlan: readBackupCleanupPlan, cleanupExecute: executeApprovedCleanup,
      morningReport: getLatestMorningReport, morningRun: () => runMorningRoutine({ force: true, trigger: 'manual' }), timerStatus: getMorningTimerStatus
    },
    protection: {
      list: () => del.registry.list(), add: (p, r) => del.registry.add(p, r), remove: (p) => del.registry.remove(p), check: (p) => del.check(p),
      listTrash: () => del.listTrash(), restore: (id) => del.restore(id), purge: (ids) => del.purge(ids)
    },
    agents: { status: getAgentBridgeStatus, syncProfile: async (id) => { await syncProfileToAgents(id); return getAgentBridgeStatus(id) } }
  }
}
