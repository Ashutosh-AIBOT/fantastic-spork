import type { EngineType } from './engine-themes'
import { MODE_COMMANDS, type SlashCommand } from '../../lib/composer-commands'

export type { SlashCommand }

export interface SlashContext {
  personId?: string
  scope?: string
  id?: string
  activeEngine?: EngineType
  clearMessages?: () => void
  onSwitchEngine?: (engine: EngineType) => void
}

export const SLASH_COMMANDS: readonly SlashCommand[] = [
  ...MODE_COMMANDS,
  {
    name: 'goal',
    syntax: '/goal',
    description: "View Ashutosh's Life Goal & 5 Stages to Top 1 alignment",
    icon: '🎯',
    category: 'Life Goal'
  },
  {
    name: 'runway',
    syntax: '/runway',
    description: 'Check Stage 1 Family Safety Runway ($5,000/mo target & buffer)',
    icon: '🛡️',
    category: 'Stage 1'
  },
  {
    name: 'status',
    syntax: '/status',
    description: 'Real-time laptop vitals (CPU, Memory, Disks, Temperature)',
    icon: '🩺',
    category: 'System'
  },
  {
    name: 'agents',
    syntax: '/agents',
    description: 'Check status of Hermes, OpenClaw, Paperclip on this laptop',
    icon: '🤖',
    category: 'Agents'
  },
  {
    name: 'checkin',
    syntax: '/checkin',
    description: 'View daily check-in streak and next protective actions',
    icon: '📅',
    category: 'Life Goal'
  },
  {
    name: 'engine',
    syntax: '/engine <xomni|hermes|openclaw|claude>',
    description: 'Switch active agent engine and UI theme immediately',
    icon: '🔄',
    category: 'System'
  },
  {
    name: 'clear',
    syntax: '/clear',
    description: 'Clear the chat thread for a fresh conversation',
    icon: '🗑️',
    category: 'Session'
  },
  {
    name: 'help',
    syntax: '/help',
    description: 'List all available slash commands and usage guide',
    icon: '💡',
    category: 'System'
  }
]

/** Filters slash commands matching user query. */
export function matchSlashCommands(query: string): SlashCommand[] {
  const q = query.replace(/^\//, '').toLowerCase().trim()
  if (!q) return [...SLASH_COMMANDS]
  const hits = SLASH_COMMANDS.filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
  return [...hits.filter((c) => c.name.toLowerCase().startsWith(q)), ...hits.filter((c) => !c.name.toLowerCase().startsWith(q))] // a name that starts with it first
}

/** Executes a local slash command if matched, returning formatted markdown text or action. */
export function executeLocalSlashCommand(
  input: string,
  context: SlashContext
): { handled: boolean; reply?: string; switchEngine?: EngineType } {
  const trimmed = input.trim()
  if (!trimmed.startsWith('/')) return { handled: false }

  const parts = trimmed.slice(1).split(/\s+/)
  const cmd = parts[0]?.toLowerCase()
  const arg = parts[1]?.toLowerCase()
  if (cmd === 'mcp' && parts.length > 1) return { handled: false } // `/mcp <question>` is the Toolkit shortcut; plain `/mcp` shows the server info

  if (cmd === 'clear') {
    context.clearMessages?.()
    return { handled: true, reply: '🧹 Chat thread cleared for a fresh session.' }
  }

  if (cmd === 'engine') {
    if (arg === 'xomni' || arg === 'hermes' || arg === 'openclaw' || arg === 'claude') {
      context.onSwitchEngine?.(arg as EngineType)
      return { handled: true, switchEngine: arg as EngineType, reply: `🔄 Switched engine to **${arg.toUpperCase()}**.` }
    }
    return {
      handled: true,
      reply: 'Usage: `/engine <xomni | hermes | openclaw | claude>`'
    }
  }

  if (cmd === 'goal') {
    return {
      handled: true,
      reply: `### 🎯 Ashutosh's Life Goal & 5 Stages to Top 1\n\n> *"Protect my family and all my loved ones from everything, even from death, until my own death. Give me a way to protect them, or give me death, or I will destroy every way of living in this system."*\n\n**5 Stages to Top 1:**\n1. **Stage 1**: Secure $5,000/mo family safety runway & baseline independence.\n2. **Stage 2**: Scale reliable systems & income streams across ventures.\n3. **Stage 3**: Institutional leverage, asset protection, and resilient infrastructure.\n4. **Stage 4**: Sovereign autonomy & multi-domain reach.\n5. **Stage 5**: Absolute protective fortress & Top 1% tier impact.`
    }
  }

  if (cmd === 'runway') {
    return {
      handled: true,
      reply: `### 🛡️ Stage 1: Family Safety Runway Status\n- **Target Baseline**: $5,000 / month\n- **Safety Buffer Goal**: 6 Months ($30,000 emergency fortress fund)\n- **Status**: Baseline independence & family protective perimeter active.\n\n*Use the Dashboard Command Sidebar to adjust your monthly numbers.*`
    }
  }

  if (cmd === 'mcp') {
    return {
      handled: true,
      reply: `### ⚡ Cosmic Card MCP Server\n- **API Endpoint**: \`http://127.0.0.1:47321/api/profile/context\`\n- **Active Target Profile**: \`Ashutosh (vp-person-ashutosh)\`\n- **Registered Tools**:\n  - \`get_project_card\` (Profile context & telemetry)\n  - \`update_profile_stage\` (Update 5 Stages milestones)\n  - \`log_card_checkin\` (Record daily check-in)\n  - \`add_card_target\` (Add target to backlog)\n  - \`add_card_try\` (Log try or failure)\n  - \`send_card_chat\` (Dispatch message)\n\n**Connect OpenClaw / Hermes via Stdio**:\n\`\`\`bash\nnode scripts/cosmic-card-mcp.mjs vp-person-ashutosh\n\`\`\``
    }
  }

  if (cmd === 'help') {
    const list = SLASH_COMMANDS.map((c) => `- \`${c.syntax}\`: ${c.description}`).join('\n')
    return {
      handled: true,
      reply: `### 💡 Available Slash Commands\n\n${list}\n\n*Type \`/\` in the message box to open the interactive autocomplete menu.*`
    }
  }

  return { handled: false }
}
