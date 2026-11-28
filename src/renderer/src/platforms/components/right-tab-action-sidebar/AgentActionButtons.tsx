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
              background: isDashboard ? 'color-mix(in srgb, var(--warning) 15%, transparent)' : 'color-mix(in srgb, var(--accent) 15%, transparent)',
              border: `1px solid ${isDashboard ? 'color-mix(in srgb, var(--warning) 35%, transparent)' : 'color-mix(in srgb, var(--accent) 35%, transparent)'}`,
              color: isDashboard ? 'var(--warning)' : 'var(--accent-label)'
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
              background: 'color-mix(in srgb, var(--warning) 12%, transparent)',
              border: '1px solid color-mix(in srgb, var(--warning) 30%, transparent)',
              color: 'var(--warning)'
            }}
          >
            <span>🧾</span>
            <span>{isDashboard ? 'Dashboard Ingestion & Analysis Audit' : 'Agent Working & Execution Logs'}</span>
          </button>
        </div>
  )
}
