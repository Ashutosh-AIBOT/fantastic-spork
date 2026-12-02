import { describe, expect, it, vi } from 'vitest'
import { buildCardControl } from '../../src/main/card-control/build'
import { createCardAgentRunner } from '../../src/main/card-control/card-agent-runner'
import { orchestrateProfileXomni } from '../../src/main/collections/profile-xomni-orchestrator'
import { fakeDeps } from './card-control/fakes'

function setup() {
  const f = fakeDeps()
  f.projects.splice(0, f.projects.length, {
    id: 'vp-ashutosh-card-profilehome', level: 'L11', name: 'Profile Home', clientName: 'Profile Home',
    profileId: 'vp-ashutosh-pr-content-1', companyId: 'vp-ashutosh-co-content',
    teamId: 'pending-home', appId: 'slack', tokenSource: 'oauth', monitors: [], cardType: 'smart_ai', createdAt: ''
  })
  const addedSchedules: Array<{ cardId: string; title: string }> = []
  f.deps.cards = {
    pathOf: (id) => (id === 'vp-ashutosh-card-profilehome' ? [{ level: 'L1', id: 'L1:the-void' }, { level: 'L10', id: 'L10:vp-ashutosh-pr-content-1' }, { level: 'L11', id: id }] : null),
    schedules: () => [],
    addSchedule: (q) => { addedSchedules.push({ cardId: q.cardId, title: q.title }); return { id: 's1', cardId: q.cardId, title: q.title, cadence: q.cadence, enabled: true, createdAt: '2026-12-01T00:00:00Z' } },
    systemJobs: () => []
  }
  f.deps.cardAgents = createCardAgentRunner({
    listProjects: () => f.deps.projects.list(),
    monitorStore: { listProjects: () => f.deps.projects.list() },
    getParentBrief: (pid) => f.deps.brief(pid),
    aiProvider: async () => ({ chat: async () => ({ content: 'Client Slack & WhatsApp synced: milestone 1 approved.' }) })
  })
  const control = buildCardControl(f.deps, () => undefined)
  return { ...f, control, addedSchedules }
}

describe('Profile Home Xomni orchestrator (MCP-parity & 31-card matching)', () => {
  it('creates a Freelancer card with platforms + description + schedule and updates it', async () => {
    const { control, projects, addedSchedules } = setup()
    const chat = vi.fn(async (msgs: Array<{ role: string; content: string }>) => {
      const u = msgs.at(-1)?.content ?? ''
      if (u.includes('Create Acme')) {
        return JSON.stringify({ op: 'create_card', name: 'Acme Dev', cardType: 'freelance', clientName: 'Acme Corp', description: 'Slack + WhatsApp support', platforms: ['slack', 'whatsapp'], schedule: { title: 'Morning client check', type: 'daily', time: '09:30' } })
      }
      return JSON.stringify({ op: 'update_card', cardName: 'Acme Dev', description: 'Updated scope: React + FastAPI', workflowStatus: 'active' })
    })

    const createdReply = await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'Create Acme freelancer card', chat })
    expect(createdReply).toContain('Created **Acme Dev**')
    const card = projects.find((p) => p.name === 'Acme Dev')
    expect(card).toMatchObject({ cardType: 'freelance', clientName: 'Acme Corp', description: 'Slack + WhatsApp support', profileId: 'vp-ashutosh-pr-content-1' })
    expect(card?.powers?.slack?.enabled).toBe(true)
    expect(card?.powers?.whatsapp?.enabled).toBe(true)
    expect(addedSchedules).toEqual([{ cardId: card!.id, title: 'Morning client check' }])

    const editedReply = await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'Edit Acme Dev card description', chat })
    expect(editedReply).toContain('Updated **Acme Dev**')
    expect(projects.find((p) => p.id === card!.id)?.description).toBe('Updated scope: React + FastAPI')
  })

  it('asks a child card agent via A2A and checks all 31 cards before proposing a new card in chat', async () => {
    const { control } = setup()
    await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'create freelancer card Client Alpha' })
    const a2aReply = await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'ask Client Alpha: what is client status?' })
    expect(a2aReply).toContain('From Client Alpha agent (A2A)')
    expect(a2aReply).toContain('milestone 1 approved')

    const studyReply = await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'create personal study goal card Merchant Navy & DSA' })
    expect(studyReply).toContain('personal_study_goal')

    const unmatched = await orchestrateProfileXomni({
      control,
      projectId: 'vp-ashutosh-card-profilehome',
      message: 'suggest card for: hydroponic rooftop farming telemetry controller'
    })
    expect(unmatched).toContain('Suggested New Card Concept')
    expect(unmatched).toContain('no card was created automatically')
  })

  it('deletes a card to 7-day trash, lists trashed cards, and restores it with history intact', async () => {
    const { control, projects } = setup()
    await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'create freelancer card Client Beta' })
    const createdId = projects.find((p) => p.name === 'Client Beta')!.id

    const trashReply = await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'delete Client Beta card' })
    expect(trashReply).toContain('Trash')
    expect(trashReply).toContain('7 days')
    expect(projects.find((p) => p.id === createdId)?.workflowStatus).toBe('removed')

    const listTrashReply = await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'show trashed cards' })
    expect(listTrashReply).toContain('Client Beta')

    const restoreReply = await orchestrateProfileXomni({ control, projectId: 'vp-ashutosh-card-profilehome', message: 'restore Client Beta card' })
    expect(restoreReply).toContain('Restored **Client Beta**')
    expect(projects.find((p) => p.id === createdId)?.workflowStatus).toBe('active')
  })
})
