import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../../src/main/laptop/agency-engine-bridge', () => ({ ensureAgencyEngineServer: vi.fn(async () => undefined) }))

import { agencyEngineTools } from '../../../src/main/card-control/tools/agency-engine'
import { ensureAgencyEngineServer } from '../../../src/main/laptop/agency-engine-bridge'

const ctx = { personId: 'vp-person-ashutosh', caller: 'mcp:test' }
const tool = (name: string) => agencyEngineTools().find((t) => t.name === name)!

describe('agencyEngineTools: Xomni\'s native, always-on access to the agency-engine tracker', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn()) })
  afterEach(() => vi.unstubAllGlobals())

  it('exposes read and write tools, all scoped to the card pack (so every card may use them)', () => {
    const names = agencyEngineTools().map((t) => t.name)
    expect(names).toEqual(['agency_project_list', 'agency_project_create', 'agency_status', 'agency_phase_create', 'agency_phase_list', 'agency_phase_accept', 'agency_ticket_list', 'agency_ticket_create', 'agency_ticket_update_status', 'agency_gate_list', 'agency_gate_update', 'agency_finding_record'])
    expect(agencyEngineTools().every((t) => t.cardPack)).toBe(true)
    expect(tool('agency_project_list').tier).toBe('read')
    expect(tool('agency_project_create').tier).toBe('write')
  })

  it('makes sure the server is running, then GETs project status from the right path', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, json: async () => ({ project: { id: 'proj_1' }, tickets_total: 2 }) } as Response)
    const result = await tool('agency_status').run({ project_id: 'proj_1' }, ctx)
    expect(ensureAgencyEngineServer).toHaveBeenCalled()
    expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:47400/api/projects/proj_1/status', undefined)
    expect(result).toEqual({ project: { id: 'proj_1' }, tickets_total: 2 })
  })

  it('PATCHes ticket status updates as JSON with the right method', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, json: async () => ({ ticket: { id: 'tkt_1', status: 'done' } }) } as Response)
    await tool('agency_ticket_update_status').run({ ticket_id: 'tkt_1', status: 'done' }, ctx)
    const [url, init] = vi.mocked(fetch).mock.calls[0]!
    expect(url).toBe('http://127.0.0.1:47400/api/tickets/tkt_1/status')
    expect(init).toMatchObject({ method: 'PATCH', body: JSON.stringify({ status: 'done' }) })
  })

  it('surfaces a clear error when the server is not reachable, instead of an opaque network exception', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('ECONNREFUSED'))
    await expect(tool('agency_project_list').run({}, ctx)).rejects.toThrow('not reachable')
  })

  it('surfaces the server\'s own error message on a non-OK response', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 404, json: async () => ({ error: 'Project not found: proj_x' }) } as Response)
    await expect(tool('agency_status').run({ project_id: 'proj_x' }, ctx)).rejects.toThrow('Project not found: proj_x')
  })
})
