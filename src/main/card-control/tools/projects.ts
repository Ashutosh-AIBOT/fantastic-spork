import type { DashboardProject, ProjectCardType } from '../../../shared/dashboard-contract'
import { buildCardProject } from '../../../shared/create-card'
import type { Profile } from '../../../shared/types'
import { personCards } from '../../../shared/person-cards'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const STATUSES = ['active', 'stopped', 'removed', 'completed'] as const

/** What an agent sees of a project card: identity, type, status and setup — never vault keys or session wiring. */
export function projectView(p: DashboardProject): Record<string, unknown> {
  return {
    id: p.id, name: p.name, clientName: p.clientName, cardType: p.cardType ?? 'freelance', profileId: p.profileId,
    companyId: p.companyId, workflowStatus: p.workflowStatus ?? 'active', muted: Boolean(p.muted), hiddenInSidebar: Boolean(p.hiddenInSidebar),
    teamName: p.teamName, appId: p.appId, sources: (p.sources ?? []).map((s) => ({ id: s.id, kind: (s as { kind?: string }).kind })),
    powers: p.powers, scrapeMode: p.scrapeMode, scrapeSchedule: p.scrapeSchedule, createdAt: p.createdAt
  }
}

/** The person's project card with this id, or an error — an agent scoped to one person never reaches another's cards. */
export async function ownProject(d: CardControlDeps, personId: string, projectId: string, includeClosed = true): Promise<DashboardProject> {
  const all = await d.projects.list()
  const open = personCards(all, personId)
  const mine = open.find((p) => p.id === projectId)
  if (mine) return mine
  if (includeClosed) {
    const closed = all.find((p) => p.id === projectId && (p.workflowStatus === 'completed' || p.workflowStatus === 'removed'))
    if (closed && personCards([{ ...closed, workflowStatus: 'active' }], personId).length === 1) return closed
  }
  throw new Error('No such project card on this profile.')
}

/** The project cards under the profile: list, read, change their safe fields, and (with approval) delete one. */
export function projectTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'create_profile_project', title: 'Create a project card', tier: 'write',
      description: 'Create a new project card (freelance by default; any built type except the system ones) in this profile, like the Create card button. It starts with no powers switched on. Never deletes anything.',
      input: { type: 'object', properties: { name: { type: 'string', maxLength: 120 }, cardType: { type: 'string', maxLength: 60 }, profileId: { type: 'string', maxLength: 200 } }, required: ['name'] },
      run: async (a, ctx) => {
        const name = typeof a.name === 'string' ? a.name.trim() : ''
        if (!name) throw new Error('Give the card a name.')
        if (name.length > 120) throw new Error('The name is longer than 120 characters.')
        const mine = personCards(await d.projects.list(), ctx.personId)
        const profileId = typeof a.profileId === 'string' && a.profileId ? a.profileId : mine[0]?.profileId
        if (!profileId) throw new Error('This person has no profile with cards yet; create the first card in the app.')
        const sibling = mine.find((p) => p.profileId === profileId)
        if (!sibling) throw new Error('That is not one of this person\'s profiles.')
        const cardType = (typeof a.cardType === 'string' && a.cardType ? a.cardType : 'freelance') as ProjectCardType
        const card = buildCardProject({ name, profile: { id: profileId } as Profile, cardType })
        const real = sibling.teamId && !sibling.teamId.startsWith('pending-') && !sibling.teamId.startsWith('team-') ? sibling : null // the profile's real workspace, when its other cards have one
        return projectView(await d.projects.upsert({ ...card, ...(real ? { teamId: real.teamId, teamName: real.teamName ?? card.teamName } : {}) }))
      }
    },
    {
      name: 'list_profile_projects', title: 'List the profile’s project cards', tier: 'read',
      description: 'Every active project card of this profile (freelance, content, trading, business…), optionally of one card type.',
      input: { type: 'object', properties: { cardType: { type: 'string', maxLength: 60 } } },
      run: async (a, ctx) => personCards(await d.projects.list(), ctx.personId)
        .filter((p) => !a.cardType || (p.cardType ?? 'freelance') === a.cardType).map(projectView)
    },
    {
      name: 'get_profile_project', title: 'Read one project card', tier: 'read',
      description: 'One project card of this profile, with its recent logs.',
      input: { type: 'object', properties: { projectId: { type: 'string', maxLength: 200 } }, required: ['projectId'] },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        return { ...projectView(p), recentLogs: d.logs.recent({ projectId: p.id }).slice(-30) }
      }
    },
    {
      name: 'update_profile_project', title: 'Change a project card', tier: 'write',
      description: 'Rename a project card, change its client, status (active/stopped/completed/removed), mute it or hide it from the sidebar.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 }, name: { type: 'string', maxLength: 200 }, clientName: { type: 'string', maxLength: 200 },
          workflowStatus: { type: 'string', enum: STATUSES }, muted: { type: 'boolean' }, hiddenInSidebar: { type: 'boolean' }
        },
        required: ['projectId']
      },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        if (p.system) throw new Error('System cards cannot be changed.')
        const patch: Partial<DashboardProject> = {}
        if (typeof a.name === 'string' && a.name.trim()) patch.name = a.name.trim()
        if (typeof a.clientName === 'string') patch.clientName = a.clientName.trim()
        if (typeof a.workflowStatus === 'string') patch.workflowStatus = a.workflowStatus as DashboardProject['workflowStatus']
        if (typeof a.muted === 'boolean') patch.muted = a.muted
        if (typeof a.hiddenInSidebar === 'boolean') patch.hiddenInSidebar = a.hiddenInSidebar
        if (Object.keys(patch).length === 0) throw new Error('Nothing to change.')
        return projectView(await d.projects.upsert({ ...p, ...patch }))
      }
    },
    {
      name: 'delete_profile_project', title: 'Delete a project card', tier: 'approve',
      description: 'Delete a project card for good. To only close it, use update_profile_project with workflowStatus "removed".',
      input: { type: 'object', properties: { projectId: { type: 'string', maxLength: 200 } }, required: ['projectId'] },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        if (p.system) throw new Error('System cards cannot be deleted.')
        await d.projects.remove(p.id)
        return { deleted: p.id, name: p.name }
      }
    }
  ]
}
