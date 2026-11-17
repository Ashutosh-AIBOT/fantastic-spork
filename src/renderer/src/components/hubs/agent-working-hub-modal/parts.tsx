import React from 'react'
import type { AgentExecutionLog, DashboardExecutionLog } from '../../../../../shared/agent-audit-types'

export interface AgentWorkingHubModalProps {
  open: boolean
  onClose: () => void
  projectName?: string
  projectClient?: string
  platform?: string
  agentName?: string
  agentModel?: string
  logs?: AgentExecutionLog[]
  dashboardLogs?: DashboardExecutionLog[]
}

export const DEFAULT_CHAT_LOGS: AgentExecutionLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-11-15 14:32:10',
    triggerType: 'auto_reply',
    channelType: 'dm',
    platform: 'slack',
    channelName: '@Ashutosh',
    sender: 'Client Representative',
    inboundText: 'Hey team, could we get a quick status update on the staging build?',
    ingestedMessages: [
      { user: 'Client Representative', text: 'Hey team, could we get a quick status update on the staging build?', time: '14:32:05', reason: 'Direct inbound client question' },
      { user: 'You', text: 'Working on final component styling right now.', time: '14:20:12', reason: 'Previous context' }
    ],
    contextFactors: ['Client DM inquiry', 'Waiting on response > 5 min', 'Milestone 2 active'],
    personaKey: 'friendly',
    personaLabel: 'Friendly & Warm',
    combinedPrompt: '[ROLE: FRIENDLY & WARM]\n[PROJECT: Ashutosh-testing]\nContext: Staging build ready.\nReply to client politely.',
    agentReply: 'Hi! Yes, the staging build is currently passing verification tests. We will have the full release link ready for you within the next 30 minutes!',
    model: 'Nemotron 3.5',
    status: 'delivered'
  },
  {
    id: 'log-2',
    timestamp: '2026-11-15 14:15:40',
    triggerType: 'manual_send',
    channelType: 'channel',
    platform: 'slack',
    channelName: '#all-agentwork',
    sender: 'Utkarsh Barnwal',
    inboundText: 'What is our current blocker for the client onboarding sync?',
    ingestedMessages: [
      { user: 'Utkarsh Barnwal', text: 'Reviewing cross-channel sync status', time: '14:10:00', reason: 'Topic alignment' },
      { user: 'Utkarsh Barnwal', text: 'What is our current blocker for the client onboarding sync?', time: '14:15:38', reason: 'Explicit team query' }
    ],
    contextFactors: ['Blocker inquiry in channel', 'Extracted 15 historical items'],
    personaKey: 'professional',
    personaLabel: 'Professional',
    combinedPrompt: '[ROLE: PROFESSIONAL]\n[PROJECT: Ashutosh-testing]\nActive Blocker: AWS session tokens pending.\nReply concisely.',
    agentReply: 'Current status: The primary blocker is waiting on the final AWS session credentials. Once received, the onboarding sync will be dispatched immediately.',
    model: 'Nemotron 3.5',
    status: 'delivered'
  },
  {
    id: 'log-3',
    timestamp: '2026-11-15 13:50:22',
    triggerType: 'auto_reply',
    channelType: 'channel',
    platform: 'teams',
    channelName: '#general-dev',
    sender: 'Rajesh Sharma',
    inboundText: '@Slack Agent can we review the timeline for Milestone 2 deliverables?',
    ingestedMessages: [
      { user: 'Rajesh Sharma', text: '@Slack Agent can we review the timeline for Milestone 2 deliverables?', time: '13:50:20', reason: 'Direct bot mention' }
    ],
    contextFactors: ['Direct bot mention in Teams group', 'Milestone deliverable review asked'],
    personaKey: 'executive',
    personaLabel: 'Executive Summary',
    combinedPrompt: '[ROLE: EXECUTIVE]\n[PROJECT: Ashutosh-testing]\nSummarize milestone progress and delivery targets.',
    agentReply: 'Status update: Milestone 2 deliverables are 95% complete with verification tests passing. Delivery is scheduled for today at 16:00 UTC.',
    model: 'Nemotron 3.5',
    status: 'delivered'
  }
]

export const DEFAULT_DASHBOARD_LOGS: DashboardExecutionLog[] = [
  {
    id: 'dash-log-1',
    timestamp: '2026-11-15 14:45:00',
    category: 'blockers',
    trigger: 'Periodic Dashboard Ingestion & Synthesis',
    scrapedPlatforms: [
      { platform: 'Slack', count: 14, channels: ['#all-agentwork', '@Ashutosh'] },
      { platform: 'WhatsApp', count: 10, channels: ['Client Group Sync'] },
      { platform: 'Teams', count: 8, channels: ['#general-dev'] }
    ],
    totalMessagesScraped: 32,
    lookbackHours: 24,
    ingestedMessages: [
      { user: 'Utkarsh Barnwal', text: 'Blocker: Waiting on AWS production tokens', time: '14:15:38', platform: 'Slack', channel: '#all-agentwork' },
      { user: 'Client Representative', text: 'When can we test the staging sandbox?', time: '14:32:05', platform: 'WhatsApp', channel: 'Client Group Sync' }
    ],
    cardKey: 'attention',
    personaKey: 'risk_sentinel',
    personaLabel: 'Risk & Blocker Sentinel',
    dispatchedPrompt: '[ROLE: RISK SENTINEL]\n[TARGET: ATTENTION & BLOCKERS CARD]\nAnalyze scraped 32 messages across Slack, WhatsApp, and Teams. Extract unresolved technical blockers and overdue client inquiries.',
    computedOutput: {
      summary: 'Detected 2 high-priority blockers: AWS production credentials pending and client ETA requested on staging sync.',
      extractedItems: [
        'AWS production credentials pending from DevOps',
        'Client ETA requested for staging sandbox in WhatsApp Sync'
      ],
      urgencyScore: 'High (Immediate Action Required)',
      status: 'computed'
    },
    model: 'Nemotron 3.5'
  },
  {
    id: 'dash-log-2',
    timestamp: '2026-11-15 14:00:15',
    category: 'decisions',
    trigger: 'Manual Card Refresh Trigger',
    scrapedPlatforms: [
      { platform: 'Slack', count: 12, channels: ['#all-agentwork'] },
      { platform: 'Teams', count: 9, channels: ['#milestone-deliveries'] }
    ],
    totalMessagesScraped: 21,
    lookbackHours: 48,
    ingestedMessages: [
      { user: 'Client Lead', text: 'We officially approve the Milestone 1 UI architecture layout', time: '13:45:10', platform: 'Teams', channel: '#milestone-deliveries' }
    ],
    cardKey: 'decisionVault',
    personaKey: 'milestone_auditor',
    personaLabel: 'Milestone & Delivery Auditor',
    dispatchedPrompt: '[ROLE: MILESTONE AUDITOR]\n[TARGET: DECISION VAULT CARD]\nExtract confirmed agreements, sign-offs, and critical technical approvals.',
    computedOutput: {
      summary: 'Verified 1 official agreement: Milestone 1 UI architecture officially approved by client lead.',
      extractedItems: [
        'Milestone 1 UI architecture formally approved (Client Lead)',
        'Agreed delivery window for Milestone 2: 16:00 UTC'
      ],
      status: 'synced'
    },
    model: 'Nemotron 3.5'
  },
  {
    id: 'dash-log-3',
    timestamp: '2026-11-15 13:30:44',
    category: 'tasks',
    trigger: 'Inbound Cross-Platform Message Burst',
    scrapedPlatforms: [
      { platform: 'WhatsApp', count: 15, channels: ['Client Group Sync'] }
    ],
    totalMessagesScraped: 15,
    lookbackHours: 12,
    ingestedMessages: [
      { user: 'Client Lead', text: 'Please send over the API documentation before tomorrow morning', time: '13:28:10', platform: 'WhatsApp', channel: 'Client Group Sync' }
    ],
    cardKey: 'clientAsk',
    personaKey: 'task_synthesizer',
    personaLabel: 'Actionable Task Synthesizer',
    dispatchedPrompt: '[ROLE: TASK SYNTHESIZER]\n[TARGET: CLIENT INQUIRIES & TASKS CARD]\nSynthesize outstanding client requests and pending team action items.',
    computedOutput: {
      summary: 'Extracted 1 outstanding deliverable: API documentation package for client review.',
      extractedItems: [
        'Prepare and deliver API documentation before 09:00 AM'
      ],
      urgencyScore: 'Medium',
      status: 'computed'
    },
    model: 'Nemotron 3.5'
  }
]

export const StageBox: React.FC<{
  title: string
  titleColor?: string
  badge?: string
  bg?: string
  border?: string
  children: React.ReactNode
}> = ({ title, titleColor = '#60a5fa', badge, bg = '#090b10', border = 'rgba(255, 255, 255, 0.06)', children }) => (
  <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: 8, padding: '12px 14px' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: titleColor, textTransform: 'uppercase' }}>
        {title}
      </span>
      {badge && <span style={{ fontSize: 10, color: '#94a3b8' }}>{badge}</span>}
    </div>
    {children}
  </div>
)
