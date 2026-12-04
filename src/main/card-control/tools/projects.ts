import type { DashboardProject, ProjectCardType } from '../../../shared/dashboard-contract'
import { daysLeftInTrash, isCardTrashed, markCardTrashed, restoreTrashedCard } from '../../../shared/card-trash'
import { buildCardProject } from '../../../shared/create-card'
import { profileHomeCardId } from '../../../shared/profile-home'
import type { Profile } from '../../../shared/types'
import { belongsToPerson, personCards, resolvePersonSlug, trashedCards } from '../../../shared/person-cards'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'
import { archiveCardSkillsBeforeDelete } from '../../skills-evolution/archive-on-delete'
import { seedNewCardEvolution } from '../../skills-evolution/seed-card'

const STATUSES = ['active', 'stopped', 'removed', 'completed'] as const

/** What an agent sees of a project card: identity, type, status and setup — never vault keys or session wiring. */
export function projectView(p: DashboardProject): Record<string, unknown> {
  return {
    id: p.id, name: p.name, ...(p.description ? { description: p.description } : {}), clientName: p.clientName, cardType: p.cardType ?? 'freelance', profileId: p.profileId,
    companyId: p.companyId, workflowStatus: p.workflowStatus ?? 'active', muted: Boolean(p.muted), hiddenInSidebar: Boolean(p.hiddenInSidebar),
    ...(p.deletedAt ? { deletedAt: p.deletedAt, purgeAt: p.purgeAt, deletedBy: p.deletedBy, daysLeft: daysLeftInTrash(p) } : {}),
    teamName: p.teamName, appId: p.appId, sources: (p.sources ?? []).map((s) => ({ id: s.id, kind: (s as { kind?: string }).kind })),
    powers: p.powers, customFields: p.customFields, scrapeMode: p.scrapeMode, scrapeSchedule: p.scrapeSchedule, createdAt: p.createdAt
  }
}

/** The person's project card with this id, or an error — an agent scoped to one person never reaches another's cards. */
export async function ownProject(d: CardControlDeps, personId: string, projectId: string, includeClosed = true): Promise<DashboardProject> {
  const [all, people] = await Promise.all([d.projects.list(), d.listPeople?.().catch(() => []) ?? []])
  const open = personCards(all, personId, undefined, people)
  const mine = open.find((p) => p.id === projectId)
  if (mine) return mine
  if (includeClosed) {
    const closed = all.find((p) => p.id === projectId && (p.workflowStatus === 'completed' || isCardTrashed(p)))
    if (closed && personCards([{ ...closed, workflowStatus: 'active', deletedAt: undefined, purgeAt: undefined }], personId, undefined, people).length === 1) return closed
  }
  throw new Error('No such project card on this profile.')
}

/** The project cards under the profile: list, read, change their safe fields, and (with approval) delete one. */
export function projectTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'create_profile_project', title: 'Create a project card', tier: 'write',
      description: 'Create any ready project card (freelance, content_creation, auto_job_apply, personal_study_goal…) in this profile. Optionally set clientName, description, platforms and a daily/weekly schedule. Call list_card_types first if unsure which of the 32 card types fits.',
      input: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 120 }, cardType: { type: 'string', maxLength: 60 }, profileId: { type: 'string', maxLength: 200 },
          clientName: { type: 'string', maxLength: 120 }, description: { type: 'string', maxLength: 2000 },
          platforms: { type: 'array', items: { type: 'string' }, maxItems: 10, description: 'Optional platform suite IDs to enable.' },
          schedule: { type: 'object', description: 'Optional initial schedule { title, type: "daily"|"weekly", time: "HH:MM", day?: 0-6 }.' }
        },
        required: ['name']
      },
      run: async (a, ctx) => {
        const name = typeof a.name === 'string' ? a.name.trim() : ''
        if (!name) throw new Error('Give the card a name.')
        if (name.length > 120) throw new Error('The name is longer than 120 characters.')
        const all = await d.projects.list()
        const people = (await d.listPeople?.().catch(() => [])) ?? []
        const mine = personCards(all, ctx.personId, undefined, people)
        const slug = resolvePersonSlug(ctx.personId, people)
        const reqProfileId = typeof a.profileId === 'string' && a.profileId ? a.profileId : undefined
        const ownHome = all.find((p) => p.cardType === 'smart_ai' && (reqProfileId ? p.profileId === reqProfileId : belongsToPerson(p, slug, ctx.personId)))
        const profileId = reqProfileId ?? mine[0]?.profileId ?? ownHome?.profileId
        if (!profileId) throw new Error('This person has no profile yet; open Profile Home once in the app.')
        const sibling = mine.find((p) => p.profileId === profileId) ?? (ownHome?.profileId === profileId ? ownHome : undefined)
        if (!sibling) throw new Error('That is not one of this person\'s profiles.')
        const cardType = (typeof a.cardType === 'string' && a.cardType ? a.cardType : 'freelance') as ProjectCardType
        const platforms = Array.isArray(a.platforms) ? a.platforms.filter((x): x is string => typeof x === 'string') : undefined
        const card = buildCardProject({
          name, profile: { id: profileId } as Profile, cardType,
          clientName: typeof a.clientName === 'string' ? a.clientName : undefined,
          description: typeof a.description === 'string' ? a.description : undefined,
          platforms
        })
        const real = sibling.teamId && !sibling.teamId.startsWith('pending-') && !sibling.teamId.startsWith('team-') ? sibling : null // the profile's real workspace, when its other cards have one
        const saved = await d.projects.upsert({ ...card, ...(ctx.personId ? { personId: ctx.personId } : {}), ...(sibling.companyId ? { companyId: sibling.companyId } : {}), ...(real ? { teamId: real.teamId, teamName: real.teamName ?? card.teamName } : {}) })
        try { seedNewCardEvolution(saved) } catch { /* best-effort seeding */ }
        const homeId = ownHome?.id ?? (ctx.card?.level === 'L11' ? ctx.card.id : profileHomeCardId(slug))
        const storedHomePath = d.cards?.pathOf(homeId)
        const rawHomePath = storedHomePath ?? (ctx.card?.level === 'L11' && ctx.card.path.length > 0 ? ctx.card.path : [])
        const homePath = rawHomePath.some((s) => s.level === 'L11')
          ? rawHomePath
          : [...rawHomePath, { level: 'L11' as const, id: homeId, name: ownHome?.name ?? 'Profile Home' }]
        if (!storedHomePath) d.activity?.savePath?.(homeId, homePath)
        const cardPath = [...homePath, { level: 'L12' as const, id: saved.id, name: saved.name }]
        d.activity?.savePath?.(saved.id, cardPath)
        const sch = a.schedule && typeof a.schedule === 'object' ? (a.schedule as Record<string, unknown>) : null
        if (d.cards) {
          const title = sch && typeof sch.title === 'string' && sch.title.trim() ? sch.title.trim() : `${saved.name} · Daily check`
          const cadence = sch?.type === 'weekly' ? { type: 'weekly' as const, day: Number(sch.day ?? 1), time: String(sch.time ?? '09:00') } : { type: 'daily' as const, time: String(sch?.time ?? '09:00') }
          d.cards.addSchedule({ cardId: saved.id, cardPath, title, cadence })
        }
        return projectView(saved)
      }
    },
    {
      name: 'list_profile_projects', title: 'List the profile’s project cards', tier: 'read',
      description: 'Every active project card of this profile (freelance, content, trading, business…), optionally of one card type.',
      input: { type: 'object', properties: { cardType: { type: 'string', maxLength: 60 } } },
      run: async (a, ctx) => personCards(await d.projects.list(), ctx.personId, undefined, (await d.listPeople?.().catch(() => [])) ?? [])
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
      description: 'Edit a project card: rename it, update its description/client/customFields, change scrape mode/schedule, status (active/stopped/completed/removed), mute it or hide it from the sidebar.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 }, name: { type: 'string', maxLength: 200 }, clientName: { type: 'string', maxLength: 200 },
          description: { type: 'string', maxLength: 2000 }, customFields: { type: 'object' },
          scrapeMode: { type: 'string', enum: ['per_approval', 'autonomous', 'scheduled'] }, scrapeSchedule: { type: 'string', maxLength: 100 },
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
        if (typeof a.description === 'string') patch.description = a.description.trim()
        if (a.customFields && typeof a.customFields === 'object') {
          const cf = { ...(p.customFields ?? {}) }
          for (const [k, v] of Object.entries(a.customFields as Record<string, unknown>).slice(0, 20)) if (typeof v === 'string') cf[k.slice(0, 60)] = v.slice(0, 1000)
          patch.customFields = cf
        }
        if (typeof a.scrapeMode === 'string') patch.scrapeMode = a.scrapeMode as DashboardProject['scrapeMode']
        if (typeof a.scrapeSchedule === 'string') patch.scrapeSchedule = a.scrapeSchedule.trim()
        if (typeof a.workflowStatus === 'string') {
          patch.workflowStatus = a.workflowStatus as DashboardProject['workflowStatus']
          if (a.workflowStatus === 'active') { patch.deletedAt = undefined; patch.purgeAt = undefined; patch.deletedBy = undefined }
        }
        if (typeof a.muted === 'boolean') patch.muted = a.muted
        if (typeof a.hiddenInSidebar === 'boolean') patch.hiddenInSidebar = a.hiddenInSidebar
        if (Object.keys(patch).length === 0) throw new Error('Nothing to change.')
        return projectView(await d.projects.upsert({ ...p, ...patch }))
      }
    },
    {
      name: 'trash_profile_project', title: 'Move a project card to 7-day Trash', tier: 'write',
      description: 'Soft-delete a project card by moving it to Trash for 7 days (all chats, history, sources, and schedules stay safe). Auto-deletes permanently after 1 week unless restored from All Profile Cards.',
      input: { type: 'object', properties: { projectId: { type: 'string', maxLength: 200 } }, required: ['projectId'] },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        if (p.system) throw new Error('System cards cannot be deleted.')
        try { archiveCardSkillsBeforeDelete(p) } catch { /* best-effort skill preservation */ }
        const saved = await d.projects.upsert(markCardTrashed(p, ctx.caller))
        return { trashed: saved.id, name: saved.name, deletedAt: saved.deletedAt, purgeAt: saved.purgeAt, daysLeft: daysLeftInTrash(saved) }
      }
    },
    {
      name: 'restore_profile_project', title: 'Restore a trashed project card', tier: 'write',
      description: 'Restore a trashed project card back to active state with all its history, chats, sources, and schedules intact.',
      input: { type: 'object', properties: { projectId: { type: 'string', maxLength: 200 } }, required: ['projectId'] },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        if (!isCardTrashed(p)) return { ...projectView(p), alreadyActive: true }
        return projectView(await d.projects.upsert(restoreTrashedCard(p)))
      }
    },
    {
      name: 'list_trashed_projects', title: 'List project cards in 7-day Trash', tier: 'read',
      description: 'List trashed project cards for this profile, showing remaining days before permanent auto-deletion.',
      input: { type: 'object', properties: {} },
      run: async (_a, ctx) => trashedCards(await d.projects.list(), ctx.personId, undefined, (await d.listPeople?.().catch(() => [])) ?? []).map(projectView)
    },
    {
      name: 'delete_profile_project', title: 'Permanently delete a project card', tier: 'approve',
      description: 'Permanently delete a project card right away without 7-day Trash recovery (requires owner approval). Use trash_profile_project for normal reversible deletion.',
      input: { type: 'object', properties: { projectId: { type: 'string', maxLength: 200 } }, required: ['projectId'] },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        if (p.system) throw new Error('System cards cannot be deleted.')
        try { archiveCardSkillsBeforeDelete(p) } catch { /* best-effort skill preservation */ }
        await d.projects.remove(p.id)
        return { deleted: p.id, name: p.name }
      }
    }
  ]
}
