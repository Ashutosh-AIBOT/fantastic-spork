import { describe, expect, it } from 'vitest'
import { createCardControl } from '../../../src/main/card-control/registry'
import type { CardTool } from '../../../src/main/card-control/types'
import { orchestrateProfileXomniAgency } from '../../../src/main/collections/profile-xomni-agency-orchestrator'

interface Project { id: string; name: string; objective: string }
interface Phase { id: string; code: string; title: string }
interface Ticket { id: string; title: string; status: string }

function fakeControl(): ReturnType<typeof createCardControl> {
  const projects: Project[] = [{ id: 'proj_1', name: 'Cosmic Browser', objective: 'ship it' }]
  const phases: Phase[] = [{ id: 'phase_1', code: 'P01', title: 'Build' }]
  const tickets: Ticket[] = [{ id: 'tkt_1', title: 'Wire the MCP', status: 'in_progress' }]
  const gates = [{ gate_code: 'G01', name: 'Requirements mapped', status: 'pending' }]
  const tool = (name: string, run: CardTool['run']): CardTool => ({ name, title: name, description: name, tier: 'read', cardPack: true, input: { type: 'object', properties: {} }, run })
  const tools: CardTool[] = [
    tool('agency_project_list', async () => ({ projects })),
    tool('agency_project_create', async (a) => { const p = { id: 'proj_2', name: String(a.name), objective: String(a.objective) }; projects.push(p); return p }),
    tool('agency_status', async () => ({ tickets_total: 1, tickets_done: 0 })),
    tool('agency_phase_list', async () => ({ phases })),
    tool('agency_phase_create', async (a) => { const p = { id: 'phase_2', code: String(a.code), title: String(a.title) }; phases.push(p); return p }),
    tool('agency_ticket_list', async () => ({ tickets })),
    tool('agency_ticket_create', async (a) => { const t = { id: 'tkt_2', title: String(a.title), status: 'backlog' }; tickets.push(t); return t }),
    tool('agency_ticket_update_status', async () => ({ ok: true })),
    tool('agency_gate_list', async () => ({ gates })),
    tool('agency_gate_update', async () => ({ ok: true })),
    tool('agency_finding_record', async () => ({ escalated: false }))
  ]
  return createCardControl(tools, () => undefined)
}

describe('orchestrateProfileXomniAgency: Smart AI chat gets real agency-engine access', () => {
  it('ignores messages with no MCP/harness/kanban/ticket/gate intent at all', async () => {
    expect(await orchestrateProfileXomniAgency({ control: fakeControl(), message: 'How are you today?' })).toBeNull()
  })

  it('answers a vague "what is MCP/Harness and how do I start" question with help text instead of staying silent', async () => {
    const r = await orchestrateProfileXomniAgency({ control: fakeControl(), message: 'tell me how we can start our target, do you have any mcp I can use for harness, full kanban for coding?' })
    expect(r).toContain('Agency Engine')
    expect(r).toContain('MCP')
  })

  it('lists agency-engine projects', async () => {
    const r = await orchestrateProfileXomniAgency({ control: fakeControl(), message: 'list agency projects (mcp)' })
    expect(r).toContain('Cosmic Browser')
  })

  it('lists tickets (the kanban board itself) for the one known project', async () => {
    const r = await orchestrateProfileXomniAgency({ control: fakeControl(), message: 'list tickets kanban' })
    expect(r).toContain('Wire the MCP')
  })

  it('asks which phase when a gate question names no phase (no LLM planner wired in this test)', async () => {
    const r = await orchestrateProfileXomniAgency({ control: fakeControl(), message: 'list quality gates for phase P01' })
    expect(r).toContain('Which phase')
  })

  it('lists a phase\'s quality gates once the planner (chat) resolves which phase', async () => {
    const chat = async (): Promise<string> => JSON.stringify({ op: 'gate_list', phase: 'phase_1' })
    const r = await orchestrateProfileXomniAgency({ control: fakeControl(), message: 'list quality gates for phase P01', chat })
    expect(r).toContain('G01')
    expect(r).toContain('Requirements mapped')
  })
})
