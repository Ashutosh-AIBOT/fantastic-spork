export type EngineType = 'xomni' | 'hermes' | 'paperclip' | 'openclaw' | 'claude'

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
    accentColor: '#8b5cf6',
    glowAura: '0 0 28px rgba(139, 92, 246, 0.45)',
    pillBackground: 'rgba(139, 92, 246, 0.22)',
    borderAccent: 'rgba(139, 92, 246, 0.5)',
    title: 'Xomni',
    hint: 'Ask about this laptop, your life goals, 5 stages to Top 1, and agent system.',
    placeholder: 'Ask Xomni… (type / for commands)'
  },
  hermes: {
    id: 'hermes',
    name: 'Hermes',
    emblem: '🪽',
    accentColor: '#06b6d4',
    glowAura: '0 0 28px rgba(6, 182, 212, 0.45)',
    pillBackground: 'rgba(6, 182, 212, 0.22)',
    borderAccent: 'rgba(6, 182, 212, 0.5)',
    title: 'Hermes Agent',
    hint: 'Autonomous agent connected via local Hermes gateway & MCP.',
    placeholder: 'Ask Hermes… (type / for commands)'
  },
  paperclip: {
    id: 'paperclip',
    name: 'Paperclip',
    emblem: '📎',
    accentColor: '#10b981',
    glowAura: '0 0 28px rgba(16, 185, 129, 0.45)',
    pillBackground: 'rgba(16, 185, 129, 0.22)',
    borderAccent: 'rgba(16, 185, 129, 0.5)',
    title: 'Paperclip',
    hint: 'Task orchestration, checklists & execution pipelines scoped to this card.',
    placeholder: 'Ask Paperclip… (type / for commands)'
  },
  openclaw: {
    id: 'openclaw',
    name: 'OpenClaw',
    emblem: '🦞',
    accentColor: '#ef4444',
    glowAura: '0 0 28px rgba(239, 68, 68, 0.45)',
    pillBackground: 'rgba(239, 68, 68, 0.22)',
    borderAccent: 'rgba(239, 68, 68, 0.5)',
    title: 'OpenClaw Gateway',
    hint: 'Multi-channel gateway connected to your profile card & workspace.',
    placeholder: 'Ask OpenClaw… (type / for commands)'
  },
  claude: {
    id: 'claude',
    name: 'Claude Code',
    emblem: '🤖',
    accentColor: '#f59e0b',
    glowAura: '0 0 28px rgba(245, 158, 11, 0.45)',
    pillBackground: 'rgba(245, 158, 11, 0.22)',
    borderAccent: 'rgba(245, 158, 11, 0.5)',
    title: 'Claude Code',
    hint: "Claude Code on this laptop: answers in chat, uses this card's MCP tools, never changes files from here.",
    placeholder: 'Ask Claude Code… (type / for commands)'
  }
}

export const getEngineTheme = (id: EngineType): EngineTheme => ENGINE_THEMES[id] ?? ENGINE_THEMES.xomni
