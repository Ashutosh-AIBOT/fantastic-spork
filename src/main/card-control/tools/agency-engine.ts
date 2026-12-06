import { ensureAgencyEngineServer } from '../../laptop'
import type { CardTool } from '../types'

const BASE = 'http://127.0.0.1:47400/api'

async function callAgency(path: string, init?: RequestInit): Promise<unknown> {
  await ensureAgencyEngineServer()
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, init)
  } catch {
    throw new Error('agency-engine is not reachable — it may still be starting up, try again in a moment.')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `agency-engine request failed (${res.status})`)
  return body
}

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback)
const json = (v: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) })

/**
 * Xomni's native, always-on access to agency-engine: the project/phase/ticket/quality-gate
 * delivery tracker that Hermes, OpenClaw and Claude Code also reach through its own MCP server
 * (same SQLite store, same gates — see the card's MCP & access page for their connect snippets).
 */
export function agencyEngineTools(): CardTool[] {
  return [
    { name: 'agency_project_list', title: 'List agency-engine projects', tier: 'read', cardPack: true, description: 'Every tracked project (id, name, repository path, objective, status).', input: { type: 'object', properties: {} }, run: async () => callAgency('/projects') },
    { name: 'agency_project_create', title: 'Create an agency-engine project', tier: 'write', cardPack: true, description: 'Starts a new tracked project for a structured, gated delivery process.', input: { type: 'object', required: ['name', 'repository_path', 'objective'], properties: { name: { type: 'string', maxLength: 200 }, repository_path: { type: 'string', maxLength: 500 }, objective: { type: 'string', maxLength: 1000 } } }, run: async (a) => callAgency('/projects', json({ name: str(a.name), repository_path: str(a.repository_path), objective: str(a.objective) })) },
    { name: 'agency_status', title: 'Live project status', tier: 'read', cardPack: true, description: 'Phase/ticket/finding counts for one project — the same live status its Kanban board shows.', input: { type: 'object', required: ['project_id'], properties: { project_id: { type: 'string', maxLength: 64 } } }, run: async (a) => callAgency(`/projects/${encodeURIComponent(str(a.project_id))}/status`) },
    { name: 'agency_ticket_list', title: 'List agency-engine tickets', tier: 'read', cardPack: true, description: 'Tickets for a project, optionally one phase.', input: { type: 'object', required: ['project_id'], properties: { project_id: { type: 'string', maxLength: 64 }, phase_id: { type: 'string', maxLength: 64 } } }, run: async (a) => callAgency(`/projects/${encodeURIComponent(str(a.project_id))}/tickets${a.phase_id ? `?phase_id=${encodeURIComponent(str(a.phase_id))}` : ''}`) },
    { name: 'agency_ticket_update_status', title: 'Update a ticket\'s status', tier: 'write', cardPack: true, description: 'Moves a ticket across the board: backlog, ready, in_progress, review, qa, rework, blocked, done.', input: { type: 'object', required: ['ticket_id', 'status'], properties: { ticket_id: { type: 'string', maxLength: 64 }, status: { type: 'string', enum: ['backlog', 'ready', 'in_progress', 'review', 'qa', 'rework', 'blocked', 'done'] } } }, run: async (a) => callAgency(`/tickets/${encodeURIComponent(str(a.ticket_id))}/status`, { ...json({ status: a.status }), method: 'PATCH' }) },
    { name: 'agency_gate_update', title: 'Update a phase quality gate', tier: 'write', cardPack: true, description: 'Records verification evidence for one of a phase\'s G01-G13 quality gates.', input: { type: 'object', required: ['phase_id', 'gate_code', 'status', 'evidence', 'checked_by'], properties: { phase_id: { type: 'string', maxLength: 64 }, gate_code: { type: 'string', maxLength: 10 }, status: { type: 'string', enum: ['pending', 'passed', 'failed', 'not_applicable', 'blocked'] }, evidence: { type: 'string', maxLength: 1000 }, checked_by: { type: 'string', maxLength: 80 } } }, run: async (a) => callAgency(`/phases/${encodeURIComponent(str(a.phase_id))}/gates/${encodeURIComponent(str(a.gate_code))}`, json({ status: a.status, evidence: str(a.evidence), checked_by: str(a.checked_by) })) },
    { name: 'agency_finding_record', title: 'Record a QA/review finding', tier: 'write', cardPack: true, description: 'Logs a defect against a ticket; triggers its bounded repair loop or escalates it to blocked once max_repairs is hit.', input: { type: 'object', required: ['ticket_id', 'category', 'severity', 'summary', 'details'], properties: { ticket_id: { type: 'string', maxLength: 64 }, category: { type: 'string', enum: ['qa', 'security', 'performance', 'code_review', 'docs'] }, severity: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] }, summary: { type: 'string', maxLength: 300 }, details: { type: 'string', maxLength: 2000 } } }, run: async (a) => callAgency(`/tickets/${encodeURIComponent(str(a.ticket_id))}/findings`, json({ category: a.category, severity: a.severity, summary: str(a.summary), details: str(a.details) })) }
  ]
}
