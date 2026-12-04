import type { DashboardProject } from '../../shared/dashboard-contract'
import { readCardFile, writeCardFile } from './card-files-store'
import { recordEveningIssue, reviewMcpSuggestions } from './evening-issues'
import { recordFocusDay } from './focus-tracker'

export interface EveningSyncInput {
  cardId: string
  day: string
  summary: string
  failedScrapes: number
  failedTraces: number
  proposalsCount: number
}

/** Syncs daily evening research findings into `evening-issues.md`, `mcp-suggestions.md` review, and rolling `focus-scores`. */
export async function syncEveningResearchToCard(input: EveningSyncInput): Promise<void> {
  const failures = input.failedScrapes + input.failedTraces
  if (failures > 0) {
    recordEveningIssue(input.cardId, {
      date: input.day,
      severity: failures >= 3 ? 'high' : 'medium',
      issue: `${input.failedScrapes} failed scrape(s) and ${input.failedTraces} failed trace(s) detected during evening check.`,
      rootCause: input.summary.slice(0, 240),
      fixProposed: 'Review scraper/selector health and verify card guardrails.',
      status: 'open'
    })
  }

  await reviewMcpSuggestions(input.cardId, (s) => {
    const clean = s.rule.trim()
    const useful = clean.length >= 16 && !/^(ignore|delete|override|rm -rf)/i.test(clean)
    return { adopt: useful, note: useful ? 'Adopted by evening Xomni review' : 'Rejected by evening Xomni safety/quality check' }
  })

  const focusScore = Math.max(10, Math.min(100, 100 - failures * 15 + Math.min(10, input.proposalsCount * 3)))
  recordFocusDay(input.cardId, {
    date: input.day,
    focusScore,
    completedTasks: Math.max(0, input.proposalsCount),
    totalTasks: Math.max(1, input.proposalsCount + failures),
    blockers: failures
  })
}

/** Removes a retired inherited skill block from a specific card's `inherited-skills.md`. */
export function removeInheritedSkillFromCard(cardId: string, skillId: string): boolean {
  const cur = readCardFile(cardId, 'inherited-skills.md').content
  const marker = `<!-- skill:${skillId} -->`
  if (!cur.includes(marker)) return false
  const next = cur.replace(new RegExp(`\\n?<!-- skill:${skillId.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')} -->[\\s\\S]*?(?=\\n<!-- skill:|$)`, 'g'), '')
  writeCardFile(cardId, 'inherited-skills.md', `${next.trimEnd()}\n`, 'xomni-local')
  return true
}

/** Upserts a project and seeds initial guardrails + Vault skills when newly created. */
export async function upsertAndSeedProject<P>(
  store: { listProjects: () => Promise<DashboardProject[]>; upsertProject: (payload: P) => Promise<DashboardProject> },
  payload: P
): Promise<DashboardProject> {
  const prevIds = new Set((await store.listProjects()).map((p) => p.id))
  const proj = await store.upsertProject(payload)
  if (!prevIds.has(proj.id)) {
    try { const { seedNewCardEvolution } = await import('./seed-card'); seedNewCardEvolution(proj) } catch { /* non-fatal */ }
  }
  return proj
}

/** Archives validated card skills to Vault before deleting a project from the monitor store. */
export async function archiveAndDeleteProject(
  store: { listProjects: () => Promise<DashboardProject[]>; deleteProject: (id: string) => Promise<void> },
  projectId: string
): Promise<void> {
  try {
    const existing = (await store.listProjects()).find((p) => p.id === projectId)
    if (existing) { const { archiveCardSkillsBeforeDelete } = await import('./archive-on-delete'); archiveCardSkillsBeforeDelete(existing) }
  } catch { /* non-fatal */ }
  await store.deleteProject(projectId)
}
