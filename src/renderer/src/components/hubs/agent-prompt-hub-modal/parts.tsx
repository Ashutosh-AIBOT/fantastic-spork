import type { AgentPromptConfig, CardPromptOverrides, ProjectAgentPromptSettings } from '../../../../../shared/agent-audit-types'

export interface AgentPromptHubModalProps {
  open: boolean
  onClose: () => void
  projectName?: string
  projectClient?: string
  platform?: string
  agentName?: string
  agentModel?: string
  initialSettings?: ProjectAgentPromptSettings
  onSavePrompt?: (config: AgentPromptConfig) => void
  onResetPrompt?: () => void
}

export interface PersonaOption {
  key: string
  label: string
  icon: string
  description: string
  baseInstruction: string
}

export const CHAT_PERSONAS: PersonaOption[] = [
  {
    key: 'professional',
    label: 'Professional',
    icon: '👔',
    description: 'Crisp, formal, objective enterprise communication (Default)',
    baseInstruction:
      'You are a professional enterprise representative. Respond concisely, politely, and factually with polished business phrasing. Maintain composure, clarity, and precision.'
  },
  {
    key: 'friendly',
    label: 'Friendly & Warm',
    icon: '😊',
    description: 'Approachable, polite, enthusiastic, conversational',
    baseInstruction:
      'You are a warm, approachable, and encouraging teammate. Use friendly, engaging language, cheerful politeness, and empathetic support while remaining productive.'
  },
  {
    key: 'concise',
    label: 'Direct & Concise',
    icon: '⚡',
    description: 'Minimalist, bullet-pointed, zero fluff',
    baseInstruction:
      'Provide direct, minimalist answers in short bullet points. Do not include pleasantries, filler phrases, conversational preamble, or redundant sign-offs.'
  },
  {
    key: 'empathetic',
    label: 'Empathetic',
    icon: '🤝',
    description: 'Caring, reassuring, supportive client-success tone',
    baseInstruction:
      'You are deeply caring, patient, and considerate ("a good person"). Acknowledge concerns reassuringly, prioritize client success, offer generous assistance, and convey genuine partnership.'
  },
  {
    key: 'technical',
    label: 'Technical & Detailed',
    icon: '🛠️',
    description: 'In-depth engineering explanations with specifications',
    baseInstruction:
      'Provide rigorous, detailed technical explanations. Include exact architectural specifications, code references, parameter details, and structured troubleshooting steps.'
  },
  {
    key: 'executive',
    label: 'Executive Summary',
    icon: '📊',
    description: 'High-level milestones, deliverables, blockers, and decisions',
    baseInstruction:
      'Provide a high-level executive summary. Focus strictly on key milestone progress, deliverable completion, active blockers, risks, and pending executive decisions.'
  }
]

export const DASHBOARD_ANALYTICAL_PERSONAS: PersonaOption[] = [
  {
    key: 'executive_briefing',
    label: 'Executive Briefing',
    icon: '📊',
    description: 'High-level deliverables, financial milestones, and cross-platform summaries (Default)',
    baseInstruction:
      'You are an executive cross-platform project supervisor. Analyze all ingested platform streams to produce concise, high-level summaries focusing strictly on milestone delivery dates, key risks, and confirmed financial decisions.'
  },
  {
    key: 'risk_sentinel',
    label: 'Risk & Blocker Sentinel',
    icon: '🛡️',
    description: 'Aggressively flags unanswered inquiries, overdue deliverables, and critical blockers',
    baseInstruction:
      'You are a vigilant risk auditor. Scrutinize messages for unanswered questions, unresolved technical dependencies, missed client deadlines, or emerging conflicts across all channels.'
  },
  {
    key: 'milestone_auditor',
    label: 'Milestone & Delivery Auditor',
    icon: '🎯',
    description: 'Tracks confirmed agreements, client sign-offs, and requirement completions',
    baseInstruction:
      'Focus strictly on milestone progress and delivery requirements. Only verify items where explicit client sign-off or mutual approval has been stated in the communication stream.'
  },
  {
    key: 'task_synthesizer',
    label: 'Actionable Task Synthesizer',
    icon: '⚡',
    description: 'Converts conversation discussions into structured, prioritized action items',
    baseInstruction:
      'Synthesize incoming discussion into prioritized actionable tasks. Extract pending user action items, client asks, and technical follow-ups with clear accountability.'
  }
]

export type DashboardCardTabKey = 'global' | 'attention' | 'decisionVault' | 'clientAsk' | 'activityFeed'

export const DASHBOARD_CARD_TABS: { key: DashboardCardTabKey; label: string; icon: string; targetDesc: string }[] = [
  {
    key: 'global',
    label: 'Global Analysis',
    icon: '🌐',
    targetDesc: 'Overall cross-platform reasoning and executive status synthesis.'
  },
  {
    key: 'attention',
    label: 'Attention & Blockers',
    icon: '⚠️',
    targetDesc: 'Extract and prioritize urgent client questions, technical blockers, and overdue replies.'
  },
  {
    key: 'decisionVault',
    label: 'Decision Vault',
    icon: '💎',
    targetDesc: 'Identify confirmed agreements, architectural decisions, and client sign-offs.'
  },
  {
    key: 'clientAsk',
    label: 'Client Inquiries',
    icon: '📬',
    targetDesc: 'Track pending deliverables, action requests, and questions waiting on our response.'
  },
  {
    key: 'activityFeed',
    label: 'Activity Stream',
    icon: '📜',
    targetDesc: 'Filter and summarize milestone events, commits, and multiplatform timeline updates.'
  }
]

export const DEFAULT_CARD_PROMPTS: CardPromptOverrides = {
  attention: 'Flag any unanswered client question older than 2 hours. Highlight blocking technical credentials or approvals.',
  decisionVault: 'Only extract decisions where both client and team explicitly confirmed with "agreed", "approved", or "signed off".',
  clientAsk: 'List outstanding client deliverables, upcoming demo requests, and open inquiries with explicit target dates.',
  activityFeed: 'Summarize high-signal project events while discarding conversational chit-chat and greetings.'
}
