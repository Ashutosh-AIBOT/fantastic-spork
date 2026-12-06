import type { CardControl, ToolOutcome } from '../card-control'
import type { XomniChatFn } from './profile-xomni-orchestrator'

/** Catches "mcp/harness/kanban/ticket/..." questions before the plain-chat fallback answers from unrelated Desk context. */
export const AGENCY_INTENT_RE = /\b(mcp|harness|agency[\s-]?engine|kanban|ticket|phase|quality\s*gate|g0[1-9]|g1[0-3]|sprint|repair\s*loop)\b/i

interface PlannedAgencyOp {
  op: 'none' | 'help' | 'project_list' | 'project_create' | 'status' | 'phase_list' | 'phase_create' | 'ticket_list' | 'ticket_create' | 'ticket_status' | 'gate_list' | 'gate_update' | 'finding_record'
  project?: string
  phase?: string
  ticket?: string
  name?: string
  objective?: string
  code?: string
  title?: string
  goal?: string
  assigned_role?: string
  priority?: 'low' | 'medium' | 'high' | 'critical'
  status?: string
  gate_code?: string
  evidence?: string
  category?: 'qa' | 'security' | 'performance' | 'code_review' | 'docs'
  severity?: 'low' | 'medium' | 'high' | 'critical'
  summary?: string
  details?: string
}

type Project = { id: string; name: string }
type Phase = { id: string; code: string; title: string }
type Ticket = { id: string; title: string; status: string }

function result(o: ToolOutcome): unknown {
  if (o.status === 'done') return o.result
  if (o.status === 'queued') return { queued: true, approvalId: o.approvalId, summary: o.message }
  throw new Error(o.error)
}

const findByRef = <T extends { id: string; name?: string; title?: string; code?: string }>(items: T[], ref?: string): T | undefined => {
  if (!ref) return items.length === 1 ? items[0] : undefined
  const q = ref.trim().toLowerCase()
  return items.find((i) => i.id.toLowerCase() === q)
    ?? items.find((i) => i.name?.toLowerCase() === q || i.title?.toLowerCase() === q || i.code?.toLowerCase() === q)
    ?? items.find((i) => i.name?.toLowerCase().includes(q) || i.title?.toLowerCase().includes(q))
}

async function planWithChat(chat: XomniChatFn | undefined, message: string, projects: Project[]): Promise<PlannedAgencyOp | null> {
  if (!chat) return null
  const sys = [
    'You route messages about "agency-engine" (a project/phase/ticket/quality-gate delivery tracker, reachable over MCP) to ONE JSON op.',
    '{"op":"help|project_list|project_create|status|phase_list|phase_create|ticket_list|ticket_create|ticket_status|gate_list|gate_update|finding_record", ...}',
    'Fields: project (name or id), phase (code or id), ticket (id), name, objective, code, title, goal, assigned_role, priority, status, gate_code, evidence, category, severity, summary, details.',
    'Use help when the person is asking WHAT agency-engine/MCP/harness is or how to start, with no specific project/action named yet.',
    'If the message is unrelated to agency-engine, return {"op":"none"}.'
  ].join('\n')
  const list = projects.map((p) => `- ${p.name} (id=${p.id})`).join('\n') || '(no agency-engine projects yet)'
  try {
    const raw = await chat([{ role: 'system', content: sys }, { role: 'user', content: `Known agency-engine projects:\n${list}\n\nUser message: ${message}` }])
    const m = raw ? /\{[\s\S]*\}/.exec(raw) : null
    return m ? (JSON.parse(m[0]) as PlannedAgencyOp) : null
  } catch { return null }
}

function deterministicOp(message: string): PlannedAgencyOp {
  const low = message.toLowerCase()
  if (/\b(list|show)\s+.*projects?\b/.test(low)) return { op: 'project_list' }
  if (/\b(status|progress)\b/.test(low)) return { op: 'status' }
  if (/\blist\s+.*gates?\b/.test(low)) return { op: 'gate_list' }
  if (/\blist\s+.*tickets?\b/.test(low)) return { op: 'ticket_list' }
  if (/\blist\s+.*phases?\b/.test(low)) return { op: 'phase_list' }
  return { op: 'help' }
}

const HELP_TEXT = [
  '**Agency Engine** is the project/phase/ticket/quality-gate delivery tracker — your own structured "kanban for coding", reachable over its own MCP server (see this card\'s **MCP & access** page for Hermes/OpenClaw/Claude Code connect snippets; I already have native access to it, no setup needed).',
  '',
  'Things I can do here right now:',
  '- **List / create projects** — "list agency projects", "create an agency project named X for Y"',
  '- **Live status** — "what\'s the status of project X"',
  '- **Phases & quality gates (G01-G13)** — "list phases for X", "create a phase", "list gates for phase P01"',
  '- **Tickets (the kanban board itself)** — "list tickets for X", "create a ticket in phase P01: <title>", "move ticket <id> to in_progress"',
  '- **Findings** — logging a QA/review defect against a ticket (triggers its bounded repair loop)',
  '',
  'Tell me the project name (or let me create one) and what you want to do, and I\'ll run it.'
].join('\n')

/** Routes Smart AI chat messages mentioning MCP/Harness/kanban/tickets/gates to the agency-engine CardTools, instead of letting the plain chat answer from unrelated Desk context. */
export async function orchestrateProfileXomniAgency(opts: { control: CardControl; message: string; chat?: XomniChatFn }): Promise<string | null> {
  if (!AGENCY_INTENT_RE.test(opts.message)) return null
  const ctx = { personId: 'vp-person-ashutosh', caller: 'xomni' }
  const projects = (result(await opts.control.call('agency_project_list', {}, ctx)) as { projects: Project[] }).projects ?? []
  const planned = (await planWithChat(opts.chat, opts.message, projects)) ?? deterministicOp(opts.message)
  if (!planned || planned.op === 'none') return null
  if (planned.op === 'help') return HELP_TEXT

  if (planned.op === 'project_list') {
    if (!projects.length) return 'No agency-engine projects yet. Tell me a name and objective and I\'ll start one.'
    return `Agency-engine projects (${projects.length}):\n${projects.map((p) => `- **${p.name}** (\`${p.id}\`)`).join('\n')}`
  }
  if (planned.op === 'project_create') {
    const made = result(await opts.control.call('agency_project_create', { name: planned.name || 'New Project', repository_path: '.', objective: planned.objective || opts.message }, ctx)) as Project
    return `Started tracking **${made.name}** (\`${made.id}\`) in agency-engine.`
  }

  const project = findByRef(projects, planned.project)
  if (planned.op === 'status') {
    if (!project) return 'Which project? Name one, or ask me to list agency projects first.'
    return `**${project.name}** status:\n\`\`\`json\n${JSON.stringify(result(await opts.control.call('agency_status', { project_id: project.id }, ctx)), null, 2)}\n\`\`\``
  }
  if (planned.op === 'phase_list' || planned.op === 'ticket_list') {
    if (!project) return 'Which project? Name one, or ask me to list agency projects first.'
    const tool = planned.op === 'phase_list' ? 'agency_phase_list' : 'agency_ticket_list'
    const key = planned.op === 'phase_list' ? 'phases' : 'tickets'
    const items = (result(await opts.control.call(tool, { project_id: project.id }, ctx)) as Record<string, Array<Phase | Ticket>>)[key] ?? []
    if (!items.length) return `No ${key} yet for **${project.name}**.`
    return `${key === 'phases' ? 'Phases' : 'Tickets'} for **${project.name}** (${items.length}):\n${items.map((i) => ('code' in i ? `- **${i.code}** ${i.title}` : `- **${i.title}** (\`${i.id}\` · ${(i as Ticket).status})`)).join('\n')}`
  }
  if (planned.op === 'phase_create') {
    if (!project) return 'Which project should get this phase?'
    const made = result(await opts.control.call('agency_phase_create', { project_id: project.id, code: planned.code || 'P00', title: planned.title || 'New phase', goal: planned.goal || opts.message, order_index: 0 }, ctx)) as Phase
    return `Added phase **${made.code} — ${made.title}** to **${project.name}**, with its G01-G13 quality gates seeded.`
  }
  if (planned.op === 'ticket_create') {
    if (!project) return 'Which project should get this ticket?'
    const phases = (result(await opts.control.call('agency_phase_list', { project_id: project.id }, ctx)) as { phases: Phase[] }).phases ?? []
    const phase = findByRef(phases, planned.phase)
    if (!phase) return `Which phase? ${project.name} has: ${phases.map((p) => p.code).join(', ') || '(none yet — create one first)'}`
    const made = result(await opts.control.call('agency_ticket_create', { project_id: project.id, phase_id: phase.id, title: planned.title || opts.message, objective: planned.objective || planned.title || opts.message, assigned_role: planned.assigned_role || 'engineer', priority: planned.priority }, ctx)) as Ticket
    return `Created ticket **${made.title}** (\`${made.id}\`) in phase ${phase.code}.`
  }
  if (planned.op === 'ticket_status') {
    if (!planned.ticket || !planned.status) return 'Tell me the ticket id and the status to move it to.'
    await opts.control.call('agency_ticket_update_status', { ticket_id: planned.ticket, status: planned.status }, ctx)
    return `Moved ticket \`${planned.ticket}\` to **${planned.status}**.`
  }
  if (planned.op === 'gate_list') {
    if (!planned.phase) return 'Which phase? Give its code or id.'
    const gates = (result(await opts.control.call('agency_gate_list', { phase_id: planned.phase }, ctx)) as { gates: Array<{ gate_code: string; name: string; status: string }> }).gates ?? []
    return `Quality gates for phase \`${planned.phase}\`:\n${gates.map((g) => `- **${g.gate_code}** ${g.name} — ${g.status}`).join('\n')}`
  }
  if (planned.op === 'gate_update') {
    if (!planned.phase || !planned.gate_code || !planned.status) return 'Tell me the phase, the gate code (G01-G13) and the new status.'
    await opts.control.call('agency_gate_update', { phase_id: planned.phase, gate_code: planned.gate_code, status: planned.status, evidence: planned.evidence || 'verified', checked_by: 'xomni' }, ctx)
    return `Updated gate **${planned.gate_code}** to **${planned.status}**.`
  }
  if (planned.op === 'finding_record') {
    if (!planned.ticket) return 'Which ticket is this finding against?'
    const r = result(await opts.control.call('agency_finding_record', { ticket_id: planned.ticket, category: planned.category || 'qa', severity: planned.severity || 'medium', summary: planned.summary || opts.message, details: planned.details || '' }, ctx)) as { escalated: boolean }
    return r.escalated ? `Logged — this ticket has hit its repair limit and is now **blocked**, waiting on you.` : `Logged. The ticket is back in **rework**.`
  }
  return null
}
