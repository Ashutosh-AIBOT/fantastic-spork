import type { DashboardProject } from '../../shared/dashboard-contract'
import { readCardFile, writeCardFile, type CardFilesDirs } from './card-files-store'
import { evaluatePromotionBar } from './promotion-gate'
import type { PromotionGateResult, SkillCandidate, SkillOriginLayer, VaultSkillRecord } from './types'
import { saveVaultSkill } from './vault-store'

export interface ParentDistributionDeps {
  listSiblingCards: () => Promise<DashboardProject[]>
  askChildAgent: (childCardId: string, question: string, personId: string) => Promise<{ answer: string }>
  personId: string
  vaultDir?: string
  filesDirs?: CardFilesDirs
}

export interface DistributionOutcome {
  accepted: boolean
  gate: PromotionGateResult
  vaultRecord?: VaultSkillRecord
  askedChildren: Array<{ cardId: string; cardName: string; accepted: boolean; reason: string }>
}

function appendInheritedSkill(childCardId: string, skill: VaultSkillRecord, filesDirs?: CardFilesDirs): void {
  const cur = readCardFile(childCardId, 'inherited-skills.md', filesDirs).content
  if (cur.includes(`<!-- skill:${skill.id} -->`)) return
  const block = [
    `\n<!-- skill:${skill.id} -->`,
    `### ${skill.id} (${skill.cardType}/${skill.domain}) · Priority: LOW (overridable by local rules)`,
    `- **Origin**: ${skill.originLayer} (${skill.originCardId}) · Verified runs: ${skill.verifiedRuns}`,
    `- **Cue**: ${skill.cue}`,
    `- **Lesson**: ${skill.lesson}`,
    `- **Evidence**: ${skill.evidence}`,
    ''
  ].join('\n')
  writeCardFile(childCardId, 'inherited-skills.md', `${cur.trimEnd()}\n${block}`, 'xomni-local', filesDirs)
}

function childAcceptedReply(answer: string): boolean {
  const low = answer.trim().toLowerCase()
  if (!low) return false
  if (/\b(reject|decline|do not accept|not relevant|skip|no thanks|conflict)\b/.test(low)) return false
  return true
}

/**
 * No-Bypass Parent Distribution:
 * 1. Child submits candidate skill to parent (never directly to siblings).
 * 2. Parent evaluates the Strict 5-Gate Promotion Bar.
 * 3. Parent saves validated skill to `~/.cosmic/skills-vault/` (persists even if child is deleted).
 * 4. Parent asks matching active child cards via `ask_card_agent` before attaching as low-priority `inherited-skills.md`.
 */
export async function submitSkillToParent(
  candidate: SkillCandidate,
  deps: ParentDistributionDeps,
  targetLayer: SkillOriginLayer = 'L11'
): Promise<DistributionOutcome> {
  const gate = evaluatePromotionBar(candidate, targetLayer)
  if (!gate.passed) {
    return { accepted: false, gate, askedChildren: [] }
  }

  const vaultRecord = saveVaultSkill(candidate, deps.vaultDir)
  const siblings = await deps.listSiblingCards()
  const matching = siblings.filter((c) => {
    if (c.id === candidate.originCardId) return false
    if (c.workflowStatus && c.workflowStatus !== 'active') return false
    if (c.deletedAt) return false
    const ct = c.cardType ?? 'freelance'
    return ct === candidate.cardType || (candidate.domain !== 'general' && ct.includes(candidate.domain))
  })

  const askedChildren: DistributionOutcome['askedChildren'] = []
  const prompt = [
    `Parent Profile Home has a validated skill (${vaultRecord.id}) from ${candidate.originLayer} (${candidate.originCardId}).`,
    `Cue: ${vaultRecord.cue}`,
    `Lesson: ${vaultRecord.lesson}`,
    `Accept as low-priority inherited skill (your local guardrails.md & custom-rules.md always override it)? Reply ACCEPT or REJECT with brief reason.`
  ].join('\n')

  for (const child of matching) {
    try {
      const res = await deps.askChildAgent(child.id, prompt, deps.personId)
      const ok = childAcceptedReply(res.answer)
      if (ok) appendInheritedSkill(child.id, vaultRecord, deps.filesDirs)
      askedChildren.push({ cardId: child.id, cardName: child.name, accepted: ok, reason: res.answer.slice(0, 200) })
    } catch (err) {
      askedChildren.push({
        cardId: child.id,
        cardName: child.name,
        accepted: false,
        reason: err instanceof Error ? err.message : String(err)
      })
    }
  }

  return { accepted: true, gate, vaultRecord, askedChildren }
}

/** Marks an inherited skill as retired in a child card's `inherited-skills.md` without deleting Vault truth. */
export function retireInheritedSkillOnCard(cardId: string, skillId: string, filesDirs?: CardFilesDirs): boolean {
  const cur = readCardFile(cardId, 'inherited-skills.md', filesDirs).content
  const marker = `<!-- skill:${skillId} -->`
  if (!cur.includes(marker)) return false
  const next = cur.replace(marker, `${marker}\n> [RETIRED locally by card]`)
  writeCardFile(cardId, 'inherited-skills.md', next, 'user', filesDirs)
  return true
}
