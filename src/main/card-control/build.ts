import { ApprovalQueue } from './approvals'
import type { CardControlDeps } from './deps'
import { createCardControl, type AuditEntry, type CardControl } from './registry'
import { laptopTools } from './tools/laptop'
import { logsTools } from './tools/logs'
import { profileTools } from './tools/profile'
import { withJournal } from './tools/profile-journal'
import { projectTools } from './tools/projects'
import { protectionTools } from './tools/protection'
import { activityTools } from './tools/activity'
import { securityTools } from './tools/security'
import { vaultTools } from './tools/vault'
import { workshopTools } from './tools/workshop'
import { cardTools as cardPackTools } from './tools/card'
import { keyTools } from './tools/keys'
import { knowledgeTools } from './tools/knowledge'
import { toolboxTools } from './tools/toolbox'
import { researchTools } from './tools/research'
import { reportTools } from './tools/report'
import { workspaceTools } from './tools/workspace'
import { deskTools } from './tools/desk'
import { mirrorTools } from './tools/mirror'
import { scraperTools } from './tools/scraper'
import { a2aCardTools } from './tools/a2a-cards'
import { myGoalsTools } from './tools/my-goals'
import { systemModeTools } from './tools/system-mode'
import { hierarchyTools } from './tools/hierarchy'
import { memoryTools } from './tools/memory'
import { skillsUseTools } from './tools/skills-use'
import { skillsEvolutionTools } from './tools/skills-evolution'
import { xomniFilesTools } from './tools/xomni-files'
import { freelancerHarnessTools } from './tools/freelancer-harness'
import { agencyEngineTools } from './tools/agency-engine'
import type { CardTool } from './types'

/** Every tool of the card, in the order agents see them. */
export function cardTools(d: CardControlDeps, approvals: () => ReturnType<ApprovalQueue['list']>): CardTool[] {
  return [
    ...withJournal(d, profileTools(d)),
    ...projectTools(d),
    ...logsTools(d),
    ...activityTools(d),
    ...laptopTools(d),
    ...securityTools(d),
    ...workshopTools(d),
    ...protectionTools(d),
    ...vaultTools(d),
    ...cardPackTools(d),
    ...keyTools(d),
    ...knowledgeTools(d),
    ...toolboxTools(d),
    ...researchTools(d),
    ...reportTools(d),
    ...workspaceTools(d),
    ...deskTools(d),
    ...mirrorTools(d),
    ...scraperTools(d),
    ...a2aCardTools(d),
    ...myGoalsTools(d),
    ...systemModeTools(),
    ...hierarchyTools(),
    ...memoryTools(d),
    ...skillsUseTools(),
    ...skillsEvolutionTools(d),
    ...xomniFilesTools(),
    ...freelancerHarnessTools(d),
    ...agencyEngineTools(),
    {
      name: 'list_approvals', title: 'List approval requests', tier: 'read', cardPack: true,
      description: 'Actions waiting for the person’s approval, and the outcome of recent ones (find your approvalId here).',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => {
        const all = approvals()
        const mine = <T extends { personId: string; args?: Record<string, unknown> }>(xs: T[]): T[] => xs.filter((x) => {
          if (x.personId !== ctx.personId) return false
          if (!ctx.card || ctx.card.level === 'L1' || ctx.card.level === 'L11') return true
          const targetId = typeof x.args?.cardId === 'string' ? x.args.cardId : typeof x.args?.projectId === 'string' ? x.args.projectId : undefined
          return targetId === ctx.card.id
        })
        return { pending: mine(all.pending), history: mine(all.history).slice(0, 30) }
      }
    }
  ]
}

/** Builds the card control for the app: real tools, one approval queue, audit to the given sink. */
export function buildCardControl(d: CardControlDeps, audit: (e: AuditEntry) => void): CardControl {
  const queue = new ApprovalQueue()
  return createCardControl(cardTools(d, () => queue.list()), audit, queue)
}
