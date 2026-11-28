export type EngineType = 'xomni' | 'hermes' | 'paperclip' | 'openclaw' | 'claude' | 'agy'

export interface EngineTheme {
  id: EngineType
  name: string
  emblem: string
  accentColor: string
  glowAura: string
  pillBackground: string
  borderAccent: string
  title: string
  hint: string
  placeholder: string
}

export const ENGINE_THEMES: Record<EngineType, EngineTheme> = {
  xomni: {
    id: 'xomni',
    name: 'Xomni',
    emblem: '🪐',
    accentColor: 'var(--accent)',
    glowAura: 'var(--shadow-md)',
    pillBackground: 'var(--accent-soft)',
    borderAccent: 'var(--accent)',
    title: 'Xomni',
    hint: 'Ask about this laptop, your life goals, 5 stages to Top 1, and agent system.',
    placeholder: 'Ask Xomni… (type / for commands)'
  },
  hermes: {
    id: 'hermes',
    name: 'Hermes',
    emblem: '🪽',
    accentColor: 'var(--info)',
    glowAura: 'var(--shadow-md)',
    pillBackground: 'color-mix(in srgb, var(--info) 16%, transparent)',
    borderAccent: 'var(--info)',
    title: 'Hermes Agent',
    hint: 'Autonomous agent connected via local Hermes gateway & MCP.',
    placeholder: 'Ask Hermes… (type / for commands)'
  },
  paperclip: {
    id: 'paperclip',
    name: 'Paperclip',
    emblem: '📎',
    accentColor: 'var(--success)',
    glowAura: 'var(--shadow-md)',
    pillBackground: 'color-mix(in srgb, var(--success) 16%, transparent)',
    borderAccent: 'var(--success)',
    title: 'Paperclip',
    hint: 'Task orchestration, checklists & execution pipelines scoped to this card.',
    placeholder: 'Ask Paperclip… (type / for commands)'
  },
  openclaw: {
    id: 'openclaw',
    name: 'OpenClaw',
    emblem: '🦞',
    accentColor: 'var(--danger)',
    glowAura: 'var(--shadow-md)',
    pillBackground: 'color-mix(in srgb, var(--danger) 16%, transparent)',
    borderAccent: 'var(--danger)',
    title: 'OpenClaw Gateway',
    hint: 'Multi-channel gateway connected to your profile card & workspace.',
    placeholder: 'Ask OpenClaw… (type / for commands)'
  },
  claude: {
    id: 'claude',
    name: 'Claude Code',
    emblem: '🤖',
    accentColor: 'var(--warning)',
    glowAura: 'var(--shadow-md)',
    pillBackground: 'color-mix(in srgb, var(--warning) 16%, transparent)',
    borderAccent: 'var(--warning)',
    title: 'Claude Code',
    hint: "Claude Code on this laptop: answers in chat, uses this card's MCP tools, never changes files from here.",
    placeholder: 'Ask Claude Code… (type / for commands)'
  },
  agy: {
    id: 'agy',
    name: 'AGY',
    emblem: '🚀',
    accentColor: 'var(--accent-label)',
    glowAura: 'var(--shadow-md)',
    pillBackground: 'color-mix(in srgb, var(--accent-label) 16%, transparent)',
    borderAccent: 'var(--accent-label)',
    title: 'AGY (Antigravity)',
    hint: "Antigravity on this laptop: answers in chat, uses this card's MCP tools, never changes files from here.",
    placeholder: 'Ask AGY… (type / for commands)'
  }
}

export const getEngineTheme = (id: EngineType): EngineTheme => ENGINE_THEMES[id] ?? ENGINE_THEMES.xomni
