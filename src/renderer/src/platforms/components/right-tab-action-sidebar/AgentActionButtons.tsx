import React from 'react'
import type { RightTabActionSidebarCtx } from './useRightTabActionSidebar'

/** The agent's prompt and working-log buttons (shown only when the suite's power is on). */
export function AgentActionButtons({ c }: { c: RightTabActionSidebarCtx }): React.JSX.Element {
  const { isDashboard, onOpenAgentPrompt, onOpenAgentWorking } = c
  return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
          <button
            type="button"
            data-testid="right-sidebar-agent-prompt-btn"
            onClick={onOpenAgentPrompt}
            className={isDashboard ? 'u-agent-btn u-wash-warn u-bd-warn-soft u-warn' : 'u-agent-btn u-wash-accent u-bd-accent-soft u-accent'}
          >
            <span>{isDashboard ? '📊' : '📝'}</span>
            <span>{isDashboard ? 'Dashboard AI Prompts & Personas' : 'Agent Prompt & Personas'}</span>
          </button>
      
          <button
            type="button"
            data-testid="right-sidebar-agent-working-btn"
            onClick={onOpenAgentWorking}
            className="u-agent-btn u-wash-warn u-bd-warn-soft u-warn"
          >
            <span>🧾</span>
            <span>{isDashboard ? 'Dashboard Ingestion & Analysis Audit' : 'Agent Working & Execution Logs'}</span>
          </button>
        </div>
  )
}
