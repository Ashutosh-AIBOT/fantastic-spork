import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { archiveCardSkillsBeforeDelete } from '../../../src/main/skills-evolution/archive-on-delete'
import { writeCardFile } from '../../../src/main/skills-evolution/card-files-store'
import { findMatchingVaultSkills, listVaultSkills, retireVaultSkill, saveVaultSkill } from '../../../src/main/skills-evolution/vault-store'

const temps: string[] = []
function makeTmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'vault-test-'))
  temps.push(dir)
  return dir
}
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
})

describe('Vault persistence, retire flag, and archive-on-delete', () => {
  it('persists Markdown + index, filters retired skills, and matches new cards', () => {
    const vaultDir = makeTmp()
    const saved = saveVaultSkill({
      originCardId: 'proj-a',
      originLayer: 'L12',
      parentCardId: 'profile-home:ashutosh',
      cardType: 'freelance',
      domain: 'coding',
      cue: 'When editing electron-vite preload contracts',
      lesson: 'Update channels.ts, collections-api.ts, and preload/collections-api.ts together.',
      evidence: 'Verified typecheck:node and typecheck:web pass.',
      trajectoryClosed: true,
      fellBack: false,
      verifiedRuns: 2
    }, vaultDir)

    expect(findMatchingVaultSkills({ cardType: 'freelance' }, vaultDir).map((s) => s.id)).toContain(saved.id)
    const retired = retireVaultSkill(saved.id, vaultDir)
    expect(retired?.retired).toBe(true)
    expect(listVaultSkills({ includeRetired: false }, vaultDir)).toHaveLength(0)
    expect(listVaultSkills({ includeRetired: true }, vaultDir)).toHaveLength(1)
  })

  it('archives learned rules from guardrails.md into Vault before card deletion', () => {
    const root = makeTmp()
    const vaultDir = join(root, 'vault')
    const dirs = { xomniDir: join(root, 'xomni'), guardrailsDir: join(root, 'guardrails') }
    writeCardFile('proj-del', 'guardrails.md', '# Card Guardrails\n- Always run npm run build before pushing branch.\n', 'user', dirs)

    const archived = archiveCardSkillsBeforeDelete(
      { id: 'proj-del', name: 'Delete Test', cardType: 'freelance', profileId: 'ashutosh', level: 'L12' },
      { vaultDir, filesDirs: dirs }
    )
    expect(archived.length).toBeGreaterThanOrEqual(1)
    expect(listVaultSkills({}, vaultDir).some((s) => s.originCardId === 'proj-del')).toBe(true)
  })
})
