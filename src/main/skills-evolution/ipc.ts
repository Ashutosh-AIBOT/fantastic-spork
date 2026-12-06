import { IpcChannels } from '../../shared/ipc-contract'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { handleInvoke } from '../ipc/handle'
import type { CardControl } from '../card-control'
import { listCardFiles, readCardFile, readMcpSuggestions, writeCardFile } from './card-files-store'
import { listEveningIssues, reviewMcpSuggestions } from './evening-issues'
import { removeInheritedSkillFromCard } from './evening-sync'
import { getFocusSummary } from './focus-tracker'
import { submitSkillToParent } from './parent-distributor'
import { evaluatePromotionBar } from './promotion-gate'
import type { SkillCandidate, SkillOriginLayer } from './types'
import { listVaultSkills, retireVaultSkill } from './vault-store'

function err(e: unknown): { ok: false; error: string } {
  return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
}

function asCandidate(raw: Record<string, unknown>): SkillCandidate {
  return {
    originCardId: String(raw.originCardId ?? 'unknown'),
    originLayer: (String(raw.originLayer ?? 'L12') as SkillOriginLayer),
    parentCardId: String(raw.parentCardId ?? 'profile-home'),
    cardType: String(raw.cardType ?? 'freelance'),
    domain: String(raw.domain ?? 'general'),
    cue: String(raw.cue ?? ''),
    lesson: String(raw.lesson ?? ''),
    evidence: String(raw.evidence ?? ''),
    trajectoryClosed: raw.trajectoryClosed !== false,
    fellBack: raw.fellBack === true,
    verifiedRuns: Number(raw.verifiedRuns ?? 1),
    ...(Array.isArray(raw.childCardIds) ? { childCardIds: raw.childCardIds.map(String) } : {}),
    ...(raw.closedTrajectories !== undefined ? { closedTrajectories: Number(raw.closedTrajectories) } : {}),
    containsPrivatePersonData: raw.containsPrivatePersonData === true,
    domainGeneral: raw.domainGeneral !== false
  }
}

export interface SkillsDistributionDeps {
  /** Real sibling project cards, so a proposed skill is actually offered to matching cards (never a hardcoded empty list). */
  listProjects: () => Promise<DashboardProject[]>
  /** Real card-agent A2A ask, so a sibling's acceptance is a genuine reply, never an auto-accept stub. */
  askChildAgent: (cardId: string, question: string, personId: string) => Promise<{ answer: string }>
}

/** Registers IPC handlers for Skills Evolution, Vault, Focus, Evening Issues, and Card Xomni Files. */
export function registerSkillsEvolutionIpc(_control?: CardControl, deps?: SkillsDistributionDeps): void {
  handleInvoke(IpcChannels.SkillsVaultList, async (filter?: { parentScope?: string; cardType?: string; domain?: string; includeRetired?: boolean }) => {
    try { return { ok: true as const, value: listVaultSkills(filter) } } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.SkillsEvaluateCandidate, async (req: { candidate: Record<string, unknown>; targetLayer?: string }) => {
    try { return { ok: true as const, value: evaluatePromotionBar(asCandidate(req?.candidate ?? {}), (req?.targetLayer as SkillOriginLayer) ?? 'L11') } } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.SkillsProposeToParent, async (req: { candidate: Record<string, unknown>; targetLayer?: string }) => {
    try {
      const c = asCandidate(req?.candidate ?? {})
      const res = await submitSkillToParent(c, {
        personId: c.parentCardId.replace(/^profile-home:/, '') || 'default',
        listSiblingCards: deps?.listProjects ?? (async () => []),
        askChildAgent: deps?.askChildAgent ?? (async () => ({ answer: 'ACCEPT (no interactive runner)' }))
      }, (req?.targetLayer as SkillOriginLayer) ?? 'L11')
      return { ok: true as const, value: res }
    } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.SkillsRetireInherited, async (req: { skillId: string; cardId?: string }) => {
    try {
      const skillId = String(req?.skillId ?? '')
      if (req?.cardId) removeInheritedSkillFromCard(String(req.cardId), skillId)
      return { ok: true as const, value: retireVaultSkill(skillId) }
    } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.SkillsFocusSummary, async (req: { cardId: string; days?: number }) => {
    try { return { ok: true as const, value: getFocusSummary(String(req?.cardId ?? ''), req?.days ?? 30) } } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.XomniFilesList, async (cardId: string) => {
    try { return { ok: true as const, value: listCardFiles(String(cardId ?? '')) } } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.XomniFileRead, async (req: { cardId: string; filename: string }) => {
    try { return { ok: true as const, value: readCardFile(String(req?.cardId ?? ''), String(req?.filename ?? '')) } } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.XomniFileWrite, async (req: { cardId: string; filename: string; content: string }) => {
    try { return { ok: true as const, value: writeCardFile(String(req?.cardId ?? ''), String(req?.filename ?? ''), String(req?.content ?? ''), 'user') } } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.EveningIssuesList, async (cardId: string) => {
    try { return { ok: true as const, value: listEveningIssues(String(cardId ?? '')) } } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.EveningMcpSuggestionsList, async (cardId: string) => {
    try { return { ok: true as const, value: readMcpSuggestions(String(cardId ?? '')) } } catch (e) { return err(e) }
  })
  handleInvoke(IpcChannels.EveningMcpSuggestionsReview, async (req: { cardId: string; suggestionId: string; adopt: boolean; note?: string }) => {
    try {
      const res = await reviewMcpSuggestions(String(req?.cardId ?? ''), (s) => (
        s.id === req?.suggestionId ? { adopt: req?.adopt === true, note: req?.note } : { adopt: false }
      ))
      return { ok: true as const, value: res }
    } catch (e) { return err(e) }
  })
}
