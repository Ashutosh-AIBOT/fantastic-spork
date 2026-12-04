import type { DashboardProject } from '../../shared/dashboard-contract'
import { inferWorkDomain } from '../../shared/card-roles'
import { readCardFile, type CardFilesDirs } from './card-files-store'
import { evaluatePromotionBar } from './promotion-gate'
import type { VaultSkillRecord } from './types'
import { saveVaultSkill } from './vault-store'

function extractBulletRules(markdown: string): string[] {
  return markdown
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('- ') && l.length > 18)
    .map((l) => l.replace(/^- (?:\[\d{4}-\d{2}-\d{2}\]\s*)?/, '').trim())
    .filter((l) => !/^stay strictly within card role/i.test(l) && !/^local card rules always override/i.test(l))
}

/**
 * Archives validated local rules/skills from a card into `~/.cosmic/skills-vault/` before the card is trashed or permanently deleted.
 * Ensures learned domain knowledge survives card deletion.
 */
export function archiveCardSkillsBeforeDelete(
  card: Pick<DashboardProject, 'id' | 'name' | 'cardType' | 'profileId' | 'level'>,
  opts?: { vaultDir?: string; filesDirs?: CardFilesDirs }
): VaultSkillRecord[] {
  const archived: VaultSkillRecord[] = []
  const guardrails = readCardFile(card.id, 'guardrails.md', opts?.filesDirs).content
  const customRules = readCardFile(card.id, 'custom-rules.md', opts?.filesDirs).content
  const rules = [...new Set([...extractBulletRules(guardrails), ...extractBulletRules(customRules)])]
  const domain = inferWorkDomain({ id: card.id, level: (card.level as 'L12') ?? 'L12', cardType: card.cardType })
  const parentCardId = card.profileId ? `profile-home:${card.profileId}` : 'profile-home'

  rules.forEach((rule, idx) => {
    const candidate = {
      id: `archived-${card.id.slice(0, 24)}-${idx + 1}`,
      originCardId: card.id,
      originLayer: (card.level as 'L12') ?? 'L12',
      parentCardId,
      cardType: card.cardType ?? 'freelance',
      domain,
      cue: `Card ${card.name} (${card.cardType ?? 'freelance'}) execution`,
      lesson: rule,
      evidence: `Archived from ${card.id} before card deletion/purge`,
      trajectoryClosed: true,
      fellBack: false,
      verifiedRuns: 1,
      sourceCaseIds: [card.id]
    }
    const gate = evaluatePromotionBar(candidate, 'L11')
    if (gate.passed) {
      archived.push(saveVaultSkill(candidate, opts?.vaultDir))
    }
  })

  return archived
}
