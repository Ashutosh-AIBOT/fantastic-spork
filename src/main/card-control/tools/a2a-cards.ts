import { matchCardTypes } from '../../../shared/card-match'
import { CARD_TYPES } from '../../../shared/card-types'
import * as cardCollections from '../../../cards-collection'
import { WORLD_SCRAPPER_FEEDS } from '../../card-runtime'
import type { ProjectCardType } from '../../../shared/dashboard-contract'
import type { CardControlDeps } from '../deps'
import { askAgentEngine, registerAgentMcp } from '../../laptop/agent-bridge'
import type { CardTool } from '../types'
import { ownProject } from './projects'

/** A2A delegation & 32-card matching tools: Profile Home asks/tasks child L12 agents, inspects architecture & processes, and stops active runs. */
export function a2aCardTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'list_card_types',
      title: 'Inspect all 32 profile card types & match requirement',
      tier: 'read',
      description: 'Lists all 32 work card types (showing which are ready vs coming soon). If `requirement` is passed, ranks best matching cards so you can create a ready card — or, if none fits, suggest a new card design (tabs, powers, workflow) in chat without forcing an unrelated card.',
      input: {
        type: 'object',
        properties: { requirement: { type: 'string', maxLength: 600 } }
      },
      run: async (a) => {
        const req = typeof a.requirement === 'string' ? a.requirement.trim() : ''
        const r = matchCardTypes(req)
        return {
          totalUserCardTypes: r.allTypes.length,
          readyTypes: r.allTypes.filter((t) => t.ready).map((t) => ({ id: t.id, label: t.label, description: t.description })),
          comingSoonTypes: r.allTypes.filter((t) => !t.ready).map((t) => ({ id: t.id, label: t.label, description: t.description })),
          ...(req ? { matches: r.matches.map((m) => ({ id: m.card.id, label: m.card.label, ready: m.card.ready, score: m.score })), bestReady: r.bestReady, bestComingSoon: r.bestComingSoon } : {})
        }
      }
    },
    {
      name: 'ask_card_agent',
      title: 'Ask a project card agent (A2A)',
      tier: 'read',
      description: 'Ask a specific L12 project card\'s own agent (Freelancer, Content Creation, Auto Job Apply…) a question using A2A. That card agent reads its own Slack/WhatsApp/Teams messages, workspace scripts, insights and logs and returns the researched answer.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          question: { type: 'string', maxLength: 2000 }
        },
        required: ['projectId', 'question']
      },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        if (!d.cardAgents) throw new Error('Card A2A agent runner is not ready yet.')
        const q = String(a.question ?? '').trim()
        if (!q) throw new Error('Ask the card agent a question first.')
        return d.cardAgents.ask(p.id, q, ctx.personId)
      }
    },
    {
      name: 'run_card_agent_task',
      title: 'Delegate a task to a project card agent (A2A)',
      tier: 'write',
      description: 'Delegate an action to a specific L12 project card\'s agent (e.g. read #channel, draft/send human reply on Slack/WhatsApp/Teams when write-authorized, scrape now, or run content creation).',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          task: { type: 'string', maxLength: 2000 },
          channel: { type: 'string', maxLength: 120 },
          persona: { type: 'string', maxLength: 40 }
        },
        required: ['projectId', 'task']
      },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        if (!d.cardAgents?.act) throw new Error('Card agent task runner is not ready yet.')
        const task = String(a.task ?? '').trim()
        if (!task) throw new Error('Provide a task for the card agent.')
        return d.cardAgents.act(p.id, task, ctx.personId, {
          ...(typeof a.channel === 'string' && a.channel ? { channel: a.channel } : {}),
          ...(typeof a.persona === 'string' && a.persona ? { persona: a.persona } : {})
        })
      }
    },
    {
      name: 'content_studio_create',
      title: 'Research trends & create video script + clip',
      tier: 'write',
      description: 'Run the Content Creation card studio: searches trending knowledge/desk topics, generates an LLM hook/script/storyboard saved into the card\'s standalone workspace, and renders an MP4 clip.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          topic: { type: 'string', maxLength: 400 },
          niche: { type: 'string', maxLength: 200 },
          format: { type: 'string', enum: ['short', 'landscape'] },
          createClip: { type: 'boolean' }
        },
        required: ['projectId', 'topic']
      },
      run: async (a, ctx) => {
        const p = await ownProject(d, ctx.personId, String(a.projectId))
        if ((p.cardType ?? 'freelance') !== 'content_creation') throw new Error('This tool is for Content Creation cards.')
        // From Profile Home (L11), delegate through that card's own agent instead of bypassing it.
        if ((!ctx.card || ctx.card.level === 'L11') && d.cardAgents?.act) {
          return d.cardAgents.act(p.id, String(a.topic ?? '').trim(), ctx.personId)
        }
        if (!d.contentStudio) throw new Error('Content studio is not ready yet.')
        return d.contentStudio.create({
          projectId: p.id,
          topic: String(a.topic ?? '').trim(),
          niche: typeof a.niche === 'string' ? a.niche : undefined,
          format: a.format === 'landscape' ? 'landscape' : 'short',
          createClip: a.createClip !== false,
          personId: ctx.personId
        })
      }
    },
    {
      name: 'describe_card_architecture',
      title: 'Explain how a Cosmic card type works & is created',
      tier: 'read',
      description: 'Returns full architecture details for a cardType (or projectId): folder, presets/powers, L12 isolation, WorldScrapper feed subscriptions, CostGuard & ApprovalGate rules, and A2A delegation contract.',
      input: { type: 'object', properties: { cardType: { type: 'string', maxLength: 60 }, projectId: { type: 'string', maxLength: 200 } } },
      run: async (a, ctx) => {
        let ct = typeof a.cardType === 'string' ? a.cardType.trim() : ''
        if (!ct && typeof a.projectId === 'string' && a.projectId.trim()) {
          const p = await ownProject(d, ctx.personId, a.projectId.trim())
          ct = p.cardType ?? 'freelance'
        }
        const meta = CARD_TYPES.find((t) => t.id === (ct || 'freelance'))
        if (!meta) throw new Error(`Unknown cardType "${ct}". Call list_card_types first.`)
        const feed = WORLD_SCRAPPER_FEEDS[meta.id as ProjectCardType]
        const mod = Object.values(cardCollections).find((m) => (m as { CARD_SPEC?: { id?: string } }).CARD_SPEC?.id === meta.id) as { CARD_SPEC?: unknown } | undefined
        return {
          ...meta,
          spec: mod?.CARD_SPEC ?? null,
          folderPath: `src/cards-collection/${meta.folder}`,
          isolation: 'L12 standalone card: dedicated session partition, SQLite/delta store, cardActivity logs, schedules, and 7-day Trash/Restore.',
          creationFlow: 'create_profile_project -> buildCardProject -> MonitorStore.upsertProject -> registerCardSession -> syncCardAgents.',
          worldScrapperFeed: feed,
          delegationRule: 'Profile Home (L11) reads logs/architecture/processes and may kill running processes, but always delegates work/resumes to this card agent via run_card_agent_task.',
          costPolicy: 'Tier 0 ($0 local AI/ffmpeg/browser suites) first, Tier 1 free quotas with CostGuard cap, ApprovalGate on publish/send/spend/trade/delete.'
        }
      }
    },
    {
      name: 'list_card_processes',
      title: 'List running & recent processes inside a card',
      tier: 'read',
      description: 'Shows currently active and recent background processes (sync, scheduler, ffmpeg render, A2A tasks, research) inside a card or across owned cards.',
      input: { type: 'object', properties: { projectId: { type: 'string', maxLength: 200 } } },
      run: async (a, ctx) => {
        if (!d.processes) return []
        if (typeof a.projectId === 'string' && a.projectId.trim()) {
          const p = await ownProject(d, ctx.personId, a.projectId.trim())
          return d.processes.list(p.id)
        }
        return d.processes.list()
      }
    },
    {
      name: 'kill_card_process',
      title: 'Kill running process(es) inside a card',
      tier: 'write',
      description: 'Immediately stops a running processId (or all running processes inside projectId). Only the card agent may start or resume workflows afterward via run_card_agent_task.',
      input: { type: 'object', properties: { processId: { type: 'string', maxLength: 100 }, projectId: { type: 'string', maxLength: 200 } } },
      run: async (a, ctx) => {
        if (!d.processes) throw new Error('Process registry is not ready.')
        if (typeof a.processId === 'string' && a.processId.trim()) {
          return d.processes.kill(a.processId.trim(), ctx.caller)
        }
        if (typeof a.projectId === 'string' && a.projectId.trim()) {
          const p = await ownProject(d, ctx.personId, a.projectId.trim())
          return { cardId: p.id, killed: await d.processes.killAllForCard(p.id, ctx.caller) }
        }
        throw new Error('Provide processId or projectId to stop.')
      }
    },
    {
      name: 'assign_card_task_to_agent',
      title: 'Assign a task from Xomni to a card’s isolated Hermes or OpenClaw profile',
      tier: 'act',
      cardPack: true,
      description: 'Creates/syncs the card’s isolated Hermes or OpenClaw profile with scoped --card MCP and sends the task directly into that profile.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          agent: { type: 'string', enum: ['hermes', 'openclaw'] },
          task: { type: 'string', maxLength: 4000 }
        },
        required: ['agent', 'task']
      },
      run: async (a, ctx) => {
        const pid = String(a.projectId ?? ctx.card?.id ?? '').trim()
        const p = pid ? await ownProject(d, ctx.personId, pid).catch(() => null) : null
        const cardId = p?.id ?? ctx.card?.id ?? pid
        if (!cardId) throw new Error('projectId or card session is required')
        const agent = (String(a.agent) === 'openclaw' ? 'openclaw' : 'hermes') as 'hermes' | 'openclaw'
        const task = String(a.task ?? '').trim()
        if (!task) throw new Error('task is required')
        await registerAgentMcp(agent, ctx.personId, cardId)
        const reply = await askAgentEngine(agent, task, ctx.personId, {
          cardId,
          level: ctx.card?.level ?? 'L12',
          label: p?.name ?? cardId,
          cardType: p?.cardType
        })
        d.report?.record({ cardId, kind: 'note', title: `Xomni assigned task to ${agent}`, detail: task.slice(0, 180), status: 'open' }, 'xomni-assign')
        return { ok: true, cardId, agent, reply }
      }
    },
    {
      name: 'card_agent_report_to_xomni',
      title: 'Report progress or ask Xomni from inside a card’s Hermes/OpenClaw profile',
      tier: 'act',
      cardPack: true,
      description: 'Two-way callback for Hermes or OpenClaw inside a card profile to send progress, blockers, or questions directly back to Xomni.',
      input: {
        type: 'object',
        properties: {
          projectId: { type: 'string', maxLength: 200 },
          message: { type: 'string', maxLength: 2000 },
          askXomni: { type: 'boolean', description: 'Set true to also get an immediate Xomni reply' }
        },
        required: ['message']
      },
      run: async (a, ctx) => {
        const pid = String(a.projectId ?? ctx.card?.id ?? '').trim()
        const p = pid ? await ownProject(d, ctx.personId, pid).catch(() => null) : null
        const cardId = p?.id ?? ctx.card?.id ?? pid
        if (!cardId) throw new Error('projectId or card session is required')
        const msg = String(a.message ?? '').trim()
        if (!msg) throw new Error('message is required')
        d.report?.record({ cardId, kind: 'note', title: `Report to Xomni from ${ctx.caller || 'agent'}`, detail: msg.slice(0, 200), status: 'open' }, ctx.caller || 'card-agent')
        const xomniReply = a.askXomni === true && d.cardAgents?.ask ? await d.cardAgents.ask(cardId, msg, ctx.personId).catch(() => null) : null
        return { ok: true, cardId, recorded: true, xomniReply }
      }
    }
  ]
}
