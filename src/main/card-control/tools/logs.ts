import type { LogEntry, LogFilter } from '../../../shared/ipc-contract'
import { personCards, resolveOwnerSlug, resolvePersonSlug, resolveProfileHomeCardId } from '../../../shared/person-cards'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'
import { ownProject } from './projects'

const LEVELS = ['debug', 'info', 'warn', 'error'] as const

/** Logs the person may read: their own cards' logs, plus the app-wide ones when they own the laptop. */
export function logsTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'read_logs', title: 'Read logs', tier: 'read',
      description: 'Recent app logs (already redacted) for this profile: scope "card" = the profile and all its project cards, "project" = one project card (projectId), "laptop" = app-wide logs (laptop owner only). Filter by level, category or text.',
      input: {
        type: 'object',
        properties: {
          scope: { type: 'string', enum: ['card', 'project', 'laptop'] }, projectId: { type: 'string', maxLength: 200 },
          level: { type: 'string', enum: LEVELS }, category: { type: 'string', maxLength: 30 }, query: { type: 'string', maxLength: 200 },
          limit: { type: 'integer', minimum: 1, maximum: 500 }
        }
      },
      run: async (a, ctx) => {
        const base: LogFilter = { ...(a.level ? { level: a.level as LogFilter['level'] } : {}), ...(a.category ? { category: a.category as LogFilter['category'] } : {}), ...(a.query ? { query: String(a.query) } : {}) }
        const limit = typeof a.limit === 'number' ? a.limit : 100
        const people = (await d.listPeople?.().catch(() => [])) ?? []
        const slug = resolvePersonSlug(ctx.personId, people)
        const ownerSlug = resolveOwnerSlug(people)
        const scope = a.scope ?? (a.projectId ? 'project' : 'card')
        let list: LogEntry[]
        if (scope === 'project') {
          if (!a.projectId) throw new Error('projectId is needed for scope "project".')
          list = d.logs.recent({ ...base, projectId: (await ownProject(d, ctx.personId, String(a.projectId))).id })
        } else if (scope === 'laptop') {
          if (slug !== ownerSlug) throw new Error('Only the laptop owner’s card can read app-wide logs.')
          list = d.logs.recent(base).filter((e) => !e.projectId)
        } else {
          const allProjects = await d.projects.list()
          const ids = new Set(personCards(allProjects, ctx.personId, undefined, people).map((p) => p.id))
          ids.add(resolveProfileHomeCardId(ctx.personId, allProjects, people))
          list = d.logs.recent(base).filter((e) => !!e.projectId && (ids.has(e.projectId) || e.projectId.startsWith(`vp-${slug}-`)))
        }
        return list.slice(-limit)
      }
    },
    {
      name: 'get_card_full_logs', title: 'Read full card logs & live work', tier: 'read',
      description: 'Full combined view of one project card: live running processes, recent scrape runs, app logs, card activity events, and agent traces.',
      input: { type: 'object', properties: { projectId: { type: 'string', maxLength: 200 }, limit: { type: 'integer', minimum: 1, maximum: 200 } }, required: ['projectId'] },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        const limit = typeof a.limit === 'number' ? a.limit : 50
        return {
          projectId: p.id,
          cardName: p.name,
          cardType: p.cardType ?? 'freelance',
          workflowStatus: p.workflowStatus ?? 'active',
          processes: d.processes ? d.processes.list(p.id) : [],
          scrapeRuns: d.scrapeLogs ? d.scrapeLogs.forCard(p.id, limit) : [],
          appLogs: d.logs.recent({ projectId: p.id }).slice(-limit),
          activity: d.activity.read({ cardId: p.id, limit }),
          traces: d.traces ? d.traces.recent(p.id, limit) : []
        }
      }
    }
  ]
}
