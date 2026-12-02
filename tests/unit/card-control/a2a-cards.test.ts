import { describe, expect, it, vi } from 'vitest'
import { buildCardControl } from '../../../src/main/card-control/build'
import { createCardAgentRunner } from '../../../src/main/card-control/card-agent-runner'
import type { ToolOutcome } from '../../../src/main/card-control/types'
import { runContentStudio } from '../../../src/main/content-creation/studio'
import type { DashboardProject } from '../../../src/shared/dashboard-contract'
import { fakeDeps } from './fakes'

const ASH = { personId: 'vp-person-ashutosh', caller: 'mcp:agy' }
const THIAGO = { personId: 'vp-person-thiago', caller: 'mcp:hermes' }
const ok = (o: ToolOutcome): unknown => { if (o.status !== 'done') throw new Error(`expected done: ${JSON.stringify(o)}`); return o.result }

describe('A2A card-agent delegation & Content Creation studio', () => {
  it('create_profile_project works when profile only has its smart_ai Profile Home card', async () => {
    const f = fakeDeps()
    f.projects.splice(0, f.projects.length, {
      id: 'vp-ashutosh-card-profilehome', level: 'L11', name: 'Profile Home', clientName: 'Profile Home',
      profileId: 'vp-ashutosh-pr-content-1', companyId: 'vp-ashutosh-co-content',
      teamId: 'pending-home', appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'smart_ai', createdAt: ''
    })
    const c = buildCardControl(f.deps, () => undefined)
    const free = ok(await c.call('create_profile_project', { name: 'Client A Freelance', cardType: 'freelance', clientName: 'Alice Co', description: 'Slack client support', platforms: ['slack', 'teams'] }, ASH)) as { id: string; cardType: string; profileId: string; companyId: string; description: string; powers: Record<string, unknown> }
    const content = ok(await c.call('create_profile_project', { name: 'AI Content Studio', cardType: 'content_creation' }, ASH)) as { id: string; cardType: string; profileId: string; companyId: string }
    expect(free).toMatchObject({ cardType: 'freelance', profileId: 'vp-ashutosh-pr-content-1', companyId: 'vp-ashutosh-co-content', description: 'Slack client support' })
    expect(free.powers).toHaveProperty('slack')
    expect(free.powers).toHaveProperty('teams')
    expect(content).toMatchObject({ cardType: 'content_creation', profileId: 'vp-ashutosh-pr-content-1', companyId: 'vp-ashutosh-co-content' })

    const edited = ok(await c.call('update_profile_project', { projectId: free.id, description: 'Updated API milestones', customFields: { rate: '$60/hr' } }, ASH)) as { description: string; customFields: Record<string, string> }
    expect(edited.description).toBe('Updated API milestones')
    expect(edited.customFields.rate).toBe('$60/hr')

    const matched = ok(await c.call('list_card_types', { requirement: 'manage freelance client on slack and whatsapp' }, ASH)) as { totalUserCardTypes: number; bestReady: { id: string } | null }
    expect(matched.totalUserCardTypes).toBe(32)
    expect(matched.bestReady?.id).toBe('freelance')

    const study = ok(await c.call('create_profile_project', { name: 'Merchant Navy & DSA', cardType: 'personal_study_goal', description: 'Daily study & DSA prep' }, ASH)) as { cardType: string; description: string }
    expect(study).toMatchObject({ cardType: 'personal_study_goal', description: 'Daily study & DSA prep' })
  })

  it('ask_card_agent isolates cards per person and reads only the target card standalone context', async () => {
    const f = fakeDeps()
    const card: DashboardProject = {
      ...f.projects[0]!,
      sources: [{
        id: 'src-wa', kind: 'browser', platform: 'whatsapp', profileId: 'p1', workspaceId: 'whatsapp-main',
        workspaceName: 'WhatsApp', role: 'ours', backfillDays: 7, enabled: true, status: 'connected',
        createdAt: '', updatedAt: '',
        channels: [{ id: 'wa-1', name: 'Client Alice', agentWrite: true, autoReply: true, autoReplyPersona: 'friendly' }]
      }]
    }
    f.projects[0] = card
    const loadMessages = vi.fn(async () => ({ messages: [{ userName: 'Alice', text: 'Can we deploy v2 tonight?', atIso: '2026-12-01T10:00:00Z' }] }))
    const aiProvider = vi.fn(async () => ({ chat: vi.fn(async (msgs: Array<{ role: string; content: string }>) => ({ content: `Alice asked: ${msgs[1]!.content.includes('deploy v2 tonight') ? 'Can we deploy v2 tonight?' : 'none'}` })) }))
    f.deps.cardAgents = createCardAgentRunner({
      listProjects: () => f.deps.projects.list(),
      monitorStore: { listProjects: () => f.deps.projects.list() },
      chatService: { loadMessages: loadMessages as never, sendMessage: vi.fn(async () => ({ ok: true })) as never, invalidateActivityCache: vi.fn() },
      aiProvider,
      listWorkspace: () => [{ id: 'w1', kind: 'report', title: 'Sprint Brief', pinTo: [card.id] }]
    })
    const c = buildCardControl(f.deps, () => undefined)
    const res = ok(await c.call('ask_card_agent', { projectId: card.id, question: 'What did Alice ask?' }, ASH)) as { answer: string; contextStats: { messagesRead: number; channels: number } }
    expect(res.answer).toContain('Can we deploy v2 tonight?')
    expect(res.contextStats).toMatchObject({ messagesRead: 1, channels: 1 })
    expect(await c.call('ask_card_agent', { projectId: 'vp-thiago-card-content-1', question: 'status?' }, ASH)).toMatchObject({ status: 'error', error: 'No such project card on this profile.' })
    expect(await c.call('ask_card_agent', { projectId: card.id, question: 'status?' }, THIAGO)).toMatchObject({ status: 'error' })
  })

  it('runContentStudio researches trends, saves workspace script pinned to the card, and renders clip', async () => {
    const savedItems: Array<{ title: string; pinTo: string[]; body: string }> = []
    const workEvents: Array<{ title: string; cardId: string }> = []
    const proj: DashboardProject = {
      id: 'proj-content-1', name: 'Tech Shorts', clientName: 'Tech Shorts', profileId: 'p1',
      teamId: 't1', appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'content_creation', createdAt: ''
    }
    const out = await runContentStudio(
      { project: proj, personId: 'vp-person-ashutosh', topic: 'AI Agents in 2026', format: 'short', createClip: true },
      {
        userData: '/tmp',
        searchKnowledge: async () => [{ title: 'Agentic workflows surge', site: 'arxiv', url: 'https://example.com/1' }],
        listDesk: () => [{ title: 'OpenClaw update', source: 'desk', url: 'https://example.com/2' }],
        aiProvider: async () => ({ chat: async () => ({ content: JSON.stringify({ title: 'AI Agents 2026', hook: '3 shifts', script: 'Full narration', hashtags: '#ai', scenes: [{ heading: 'Hook', caption: 'Big shift', durationSec: 3 }, { heading: 'Action', caption: 'Build today', durationSec: 3 }] }) }) }),
        renderClip: async ({ outDir }) => ({ path: `${outDir}/clip.mp4`, durationSec: 6, format: 'short' }),
        saveWorkspace: (item) => { savedItems.push({ title: item.title, pinTo: item.pinTo, body: item.body }); return { ok: true, item: { id: 'ws-1', title: item.title } } },
        recordWork: (ev) => { workEvents.push({ title: ev.title, cardId: ev.cardId }) }
      }
    )
    expect(out).toMatchObject({ workspaceItemId: 'ws-1', title: 'AI Agents 2026', trendingUsed: 2, scenes: 2, clipPath: '/tmp/content-studio/proj-content-1/clip.mp4' })
    expect(savedItems[0]!.pinTo).toEqual(['proj-content-1'])
    expect(workEvents[0]!.cardId).toBe('proj-content-1')
  })
})
