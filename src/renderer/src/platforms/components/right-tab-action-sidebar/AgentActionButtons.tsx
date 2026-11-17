import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

/** The agent's prompt and working-log buttons (shown only when the suite's power is on). */
export function AgentActionButtons({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element {
  const { isDashboard, onOpenAgentPrompt, onOpenAgentWorking, agentBtnBaseStyle } = c
  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
          <button
            type="button"
            data-testid="right-sidebar-agent-prompt-btn"
            onClick={onOpenAgentPrompt}
            style={{
              ...agentBtnBaseStyle,
              background: isDashboard ? 'rgba(234, 179, 8, 0.15)' : 'rgba(99, 102, 241, 0.15)',
              border: `1px solid ${isDashboard ? 'rgba(234, 179, 8, 0.35)' : 'rgba(99, 102, 241, 0.35)'}`,
              color: isDashboard ? '#fde047' : '#a5b4fc'
            }}
          >
            <span>{isDashboard ? '📊' : '📝'}</span>
            <span>{isDashboard ? 'Dashboard AI Prompts & Personas' : 'Agent Prompt & Personas'}</span>
          </button>
      
          <button
            type="button"
            data-testid="right-sidebar-agent-working-btn"
            onClick={onOpenAgentWorking}
            style={{
              ...agentBtnBaseStyle,
              background: 'rgba(234, 179, 8, 0.12)',
              border: '1px solid rgba(234, 179, 8, 0.3)',
              color: '#fde047'
            }}
          >
            <span>⚡</span>
            <span>{isDashboard ? 'Dashboard Ingestion & Analysis Audit' : 'Agent Working & Execution Logs'}</span>
          </button>
        </div>
  )
}
