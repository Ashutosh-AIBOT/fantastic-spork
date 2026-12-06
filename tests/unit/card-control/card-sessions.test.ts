import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { buildCardControl } from '../../../src/main/card-control/build'
import { handleCardControlHttp } from '../../../src/main/card-control/http'
import type { CardControl } from '../../../src/main/card-control/registry'
import type { ToolContext } from '../../../src/main/card-control/types'
import { cardTokenFile, checkCardToken, hasCardToken, rotateCardToken } from '../../../src/main/laptop/mcp-card-tokens'
import { mcpConnectSnippets, mcpScriptPath } from '../../../src/main/laptop/mcp-connect'
import type { UserSchedule } from '../../../src/shared/schedules'
import { fakeDeps } from './fakes'

const seg = (level: string, id: string) => ({ level: level as never, id, name: id.split(':')[1] })
const MW = [seg('L1', 'L1:the-void'), seg('L2', 'L2:v1'), seg('L3', 'L3:milky-way')]
const ORION = [...MW, seg('L4', 'L4:orion')]
const PERSEUS = [...MW, seg('L4', 'L4:perseus')]
const ANDROMEDA = [MW[0]!, MW[1]!, seg('L3', 'L3:andromeda')]
const SOL = [...ORION, seg('L5', 'L5:sol')]
const PATHS: Record<string, typeof MW> = { 'L3:milky-way': MW, 'L4:orion': ORION, 'L4:perseus': PERSEUS, 'L3:andromeda': ANDROMEDA, 'L5:sol': SOL }
const card = (id: string): NonNullable<ToolContext['card']> => ({ id, level: PATHS[id]!.at(-1)!.level, path: PATHS[id]! })

function control(): { c: CardControl; added: UserSchedule[]; audits: string[] } {
  const f = fakeDeps(); const added: UserSchedule[] = []; const audits: string[] = []
  f.deps.activity = { ...f.deps.activity, cards: () => Object.keys(PATHS).map((cardId) => ({ cardId, days: ['2026-11-27'], lastAt: 1, events: 3 })), read: (q) => [{ t: 1, cardId: q.cardId, level: 'L4', kind: 'click' } as never], readCombined: (q) => [{ t: 1, cardId: 'scope', level: 'L4', kind: 'click', detail: JSON.stringify(q.scope) } as never] }
  f.deps.cards = {
    pathOf: (id) => PATHS[id] ?? null,
    schedules: () => added,
    addSchedule: (q) => { const s = { id: `s${added.length}`, enabled: true, createdAt: 'now', ...q } as UserSchedule; added.push(s); return s },
    setScheduleEnabled: (cardId, id, enabled) => { const s = added.find((x) => x.id === id && x.cardId === cardId); if (!s) throw new Error('No such schedule on this card.'); s.enabled = enabled; return s },
    systemJobs: () => []
  }
  return { c: buildCardControl(f.deps, (e) => audits.push(`${e.cardId ?? '-'} ${e.tool} ${e.status}`)), added, audits }
}
const EXPECTED_L5_CARD_PACK = [
  'get_card', 'list_cards_in_scope', 'read_card_logs', 'list_card_schedules', 'add_card_check', 'set_card_check_enabled',
  'list_keys', 'request_key_access', 'use_key', 'search_knowledge', 'get_summary', 'knowledge_query', 'ask_xomni',
  'knowledge_feedback', 'find_public_api', 'find_mcp_server', 'connector_call', 'research_start', 'research_status',
  'research_result', 'research_cancel', 'list_answer_modes', 'report_work_log', 'report_task_update', 'report_work_day',
  'report_work_days', 'report_jobs', 'report_leads', 'workspace_bindings', 'workspace_list', 'workspace_read',
  'workspace_create', 'workspace_update', 'workspace_pin', 'workspace_delete', 'desk_list', 'desk_today', 'desk_history',
  'desk_add', 'desk_learn_now', 'analysis_today', 'analysis_improvements', 'analysis_history', 'analysis_run', 'analysis_mark', 'assign_card_task_to_agent', 'card_agent_report_to_xomni',
  'system_mode_level_schedules', 'system_mode_status', 'memory_recall', 'memory_remember', 'computer_use_status',
  'computer_use_toggle', 'computer_use_a2a_request', 'computer_use_action', 'computer_use_vscode_task',
  'card_guardrails_read', 'card_guardrails_improve', 'skill_evaluate_bar', 'skill_propose_to_parent',
  'skill_vault_list', 'skill_retire_inherited', 'mirror_evening_improvement', 'xomni_files_list', 'xomni_file_read',
  'xomni_suggest_rule', 'agency_project_list', 'agency_project_create', 'agency_status', 'agency_phase_create',
  'agency_phase_list', 'agency_phase_accept', 'agency_ticket_list', 'agency_ticket_create', 'agency_ticket_update_status',
  'agency_gate_list', 'agency_gate_update', 'agency_finding_record', 'list_approvals'
]
const call = async (c: CardControl, name: string, args: Record<string, unknown>, cardId?: string) =>
  c.call(name, args, { personId: 'vp-person-ashutosh', caller: 'mcp:test', ...(cardId ? { card: card(cardId) } : {}) })

describe('P15: an MCP session can be any card, and reaches only that card and the cards inside it', () => {
  it('an L3 galaxy lists its arms and the systems below them, but not a sibling galaxy', async () => {
    const { c } = control()
    const r = await call(c, 'list_cards_in_scope', {}, 'L3:milky-way') as { status: string; result: Array<{ id: string; depth: number }> }
    expect(r.result.map((x) => x.id)).toEqual(['L4:orion', 'L4:perseus', 'L5:sol'])
    expect((await call(c, 'list_cards_in_scope', { directOnly: true }, 'L3:milky-way') as { result: unknown[] }).result).toHaveLength(2)
  })

  it('reading a sibling\'s or a parent\'s logs is refused; a child\'s works, and "include children" is scoped by its path', async () => {
    const { c, audits } = control()
    expect(await call(c, 'read_card_logs', { cardId: 'L4:perseus' }, 'L4:orion')).toMatchObject({ status: 'error', error: expect.stringContaining('out_of_scope') })
    expect(await call(c, 'read_card_logs', { cardId: 'L3:milky-way' }, 'L4:orion')).toMatchObject({ status: 'error', error: expect.stringContaining('out_of_scope') })
    expect(await call(c, 'read_card_logs', { cardId: 'L5:sol' }, 'L4:orion')).toMatchObject({ status: 'done' })
    const all = await call(c, 'read_card_logs', { includeChildren: true }, 'L4:orion') as { result: Array<{ detail: string }> }
    expect(JSON.parse(all.result[0]!.detail).map((s: { id: string }) => s.id)).toEqual(ORION.map((s) => s.id))
    expect(audits.some((a) => a.startsWith('L4:orion read_card_logs error'))).toBe(true)
  })

  it('a card session cannot use the person\'s laptop/profile tools; The Void and a person session still can', async () => {
    const { c } = control()
    const names = (cardId?: string) => c.listFor(cardId ? { card: card(cardId) } : {}).map((t) => t.name)
    expect(names('L5:sol')).toEqual(EXPECTED_L5_CARD_PACK)
    expect(await call(c, 'get_project_card', {}, 'L5:sol')).toMatchObject({ status: 'error', error: expect.stringContaining('out_of_scope') })
    expect(names().length).toBeGreaterThan(40)
    expect(c.listFor({ card: { id: 'L1:the-void', level: 'L1', path: [MW[0]!] } }).length).toBe(names().length)
  })

  it('adds a check only on itself or a card inside it', async () => {
    const { c, added } = control()
    expect(await call(c, 'add_card_check', { title: 'Look at Sol', type: 'daily', time: '09:00', cardId: 'L5:sol' }, 'L4:orion')).toMatchObject({ status: 'done' })
    expect(added[0]).toMatchObject({ cardId: 'L5:sol', cardPath: SOL })
    expect(await call(c, 'add_card_check', { title: 'x', type: 'daily', time: '09:00', cardId: 'L3:andromeda' }, 'L4:orion')).toMatchObject({ status: 'error' })
    // a person session (how Hermes and OpenClaw are connected) works on that person's Profile Home card
    expect(await call(c, 'get_card', {})).toMatchObject({ status: 'done' })
    // ...and can add and pause a check there without launching a --card session
    expect(await call(c, 'add_card_check', { title: 'Plan my day', type: 'daily', time: '08:00' })).toMatchObject({ status: 'done', result: { cardId: expect.stringContaining('card-profilehome'), enabled: true } })
    expect(await call(c, 'set_card_check_enabled', { id: 's1', enabled: false })).toMatchObject({ status: 'done', result: { enabled: false } })
    expect(await call(c, 'set_card_check_enabled', { id: 'nope', enabled: true })).toMatchObject({ status: 'error' })
    expect(await call(c, 'set_card_check_enabled', { id: 's0', enabled: true }, 'L4:perseus')).toMatchObject({ status: 'error' }) // another card's schedule is not reachable
  })

  it('per-card tokens: rotating makes a new one and the old stops working', () => {
    const home = mkdtempSync(join(tmpdir(), 'tok-'))
    try {
      expect(hasCardToken('L5:sol', home)).toBe(false)
      rotateCardToken('L5:sol', home)
      const first = readFileSync(cardTokenFile('L5:sol', home), 'utf8')
      expect(checkCardToken('L5:sol', first, home)).toBe(true)
      expect(checkCardToken('L4:orion', first, home)).toBe(false)
      rotateCardToken('L5:sol', home)
      expect(checkCardToken('L5:sol', first, home)).toBe(false)
    } finally { rmSync(home, { recursive: true, force: true }) }
  })

  it('connect snippets name the card, use the found script path, and contain no token', () => {
    const s = mcpConnectSnippets('L5:sol', '/opt/cosmic/scripts/cosmic-card-mcp.mjs')
    expect(s.claude).toBe('claude mcp add cosmic-l5-sol -- node "/opt/cosmic/scripts/cosmic-card-mcp.mjs" "--card" "L5:sol" --agent claude')
    expect(s.agy).toBe('agy mcp add cosmic-l5-sol -- node "/opt/cosmic/scripts/cosmic-card-mcp.mjs" "--card" "L5:sol" --agent agy')
    expect(JSON.parse(s.openclaw).mcpServers['cosmic-l5-sol'].args).toEqual(['/opt/cosmic/scripts/cosmic-card-mcp.mjs', '--card', 'L5:sol', '--agent', 'openclaw'])
    expect(s.hermes).toContain('--card')
    for (const v of Object.values(s)) expect(v).not.toMatch(/token/i)
    expect(mcpScriptPath(['/nope', '/yes'], (p) => p === '/yes')).toBe('/yes')
  })
})

describe('P15 end to end: the MCP script with --card reaches only that card', () => {
  const TOKEN = 'test-token-0123456789abcdef'
  let server: Server; let port = 0
  beforeAll(async () => {
    vi.stubEnv('COSMIC_MCP_TOKEN', TOKEN)
    vi.resetModules()
    const { createHealthServer } = await import('../../../src/main/laptop/health-server')
    const { c } = control()
    server = createHealthServer((req, res, path, person) => handleCardControlHttp(c, req, res, path, person, (id) => (PATHS[id] ? card(id) : null)))
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    port = (server.address() as AddressInfo).port
  })
  afterAll(() => { server.close(); vi.unstubAllEnvs() })

  const rpc = (args: string[], method: string, params?: unknown): Promise<Record<string, unknown>> => new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [join(__dirname, '../../../scripts/cosmic-card-mcp.mjs'), ...args], { env: { ...process.env, COSMIC_MCP_PORT: String(port), COSMIC_MCP_TOKEN: TOKEN } })
    let buf = ''
    p.stdout.on('data', (d: Buffer) => { buf += d.toString(); const i = buf.indexOf('\n'); if (i >= 0) { p.kill(); resolve(JSON.parse(buf.slice(0, i))) } })
    p.on('error', reject)
    p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) + '\n')
  })

  it('tools/list over --card shows the card pack only; an unknown card is refused', async () => {
    const list = await rpc(['--card', 'L5:sol', '--agent', 'claude'], 'tools/list')
    expect(((list.result as { tools: Array<{ name: string }> }).tools).map((t) => t.name)).toEqual(EXPECTED_L5_CARD_PACK)
    const bad = await rpc(['--card', 'L9:nobody'], 'tools/list')
    expect(JSON.stringify(bad)).toContain('unknown_card')
    const init = await rpc(['--card', 'L5:sol'], 'initialize', { protocolVersion: '2025-06-18' })
    expect(JSON.stringify(init)).toContain('Controls the Cosmic card L5:sol')
  })
})

describe('P15: a card token opens only its own card', () => {
  let server: Server; let port = 0; let home = ''
  beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), 'cardtok-home-'))
    vi.stubEnv('HOME', home); vi.stubEnv('COSMIC_MCP_TOKEN', 'main-token-0123456789abcdef')
    vi.resetModules()
    const { createHealthServer } = await import('../../../src/main/laptop/health-server')
    const { c } = control()
    server = createHealthServer((req, res, path, person) => handleCardControlHttp(c, req, res, path, person, (id) => (PATHS[id] ? card(id) : null)))
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    port = (server.address() as AddressInfo).port
    rotateCardToken('L5:sol', home)
  })
  afterAll(() => { server.close(); vi.unstubAllEnvs(); rmSync(home, { recursive: true, force: true }) })
  const get = async (cardId: string | null, token: string): Promise<number> => (await fetch(`http://127.0.0.1:${port}/api/mcp/tools`, { headers: { 'x-mcp-token': token, ...(cardId ? { 'x-mcp-card': cardId } : {}) } })).status

  it('works for its card, not for another card, and never as a person session', async () => {
    const tok = readFileSync(cardTokenFile('L5:sol', home), 'utf8')
    expect(await get('L5:sol', tok)).toBe(200)
    expect(await get('L4:orion', tok)).toBe(401)
    expect(await get(null, tok)).toBe(401)
    expect(await get('L4:orion', 'main-token-0123456789abcdef')).toBe(200)
    expect(await get('L5:sol', 'wrong-token-0123456789abcdefgh')).toBe(401)
  })
})
