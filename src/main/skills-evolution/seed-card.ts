import type { DashboardProject } from '../../shared/dashboard-contract'
import { inferWorkDomain } from '../../shared/card-roles'
import { readCardFile, writeCardFile, type CardFilesDirs } from './card-files-store'
import { findMatchingVaultSkills } from './vault-store'

/**
 * Seeds a newly created card (from UI or MCP) with:
 * 1. Initial `guardrails.md` (role & scope boundary)
 * 2. Matching preserved Vault skills attached as low-priority `inherited-skills.md` (overridable by local rules).
 */
export function seedNewCardEvolution(
  card: Pick<DashboardProject, 'id' | 'name' | 'cardType' | 'profileId' | 'level'>,
  opts?: { vaultDir?: string; filesDirs?: CardFilesDirs }
): { seededGuardrails: boolean; inheritedCount: number } {
  const existingGuardrails = readCardFile(card.id, 'guardrails.md', opts?.filesDirs).content
  if (!existingGuardrails.includes(card.name)) {
    const header = `# Card Guardrails · ${card.name}\n- Stay strictly within ${card.cardType ?? 'freelance'} role and ${card.level ?? 'L12'} isolation.\n- Local Card Rules always override Inherited Parent Skills.\n`
    writeCardFile(card.id, 'guardrails.md', header, 'xomni-local', opts?.filesDirs)
  }

  const domain = inferWorkDomain({ id: card.id, level: (card.level as 'L12') ?? 'L12', cardType: card.cardType })
  const matches = findMatchingVaultSkills({ cardType: card.cardType ?? 'freelance', domain }, opts?.vaultDir)
  if (matches.length > 0) {
    const cur = readCardFile(card.id, 'inherited-skills.md', opts?.filesDirs).content
    const additions = matches
      .filter((s) => !cur.includes(`<!-- skill:${s.id} -->`))
      .slice(0, 10)
      .map((s) => [
        `\n<!-- skill:${s.id} -->`,
        `### ${s.id} (${s.cardType}/${s.domain}) · Priority: LOW (overridable by local rules)`,
        `- **Cue**: ${s.cue}`,
        `- **Lesson**: ${s.lesson}`,
        `- **Evidence**: ${s.evidence}`,
        ''
      ].join('\n'))
    if (additions.length > 0) {
      writeCardFile(card.id, 'inherited-skills.md', `${cur.trimEnd()}\n${additions.join('\n')}`, 'xomni-local', opts?.filesDirs)
    }
    return { seededGuardrails: true, inheritedCount: additions.length }
  }
  return { seededGuardrails: true, inheritedCount: 0 }
}
