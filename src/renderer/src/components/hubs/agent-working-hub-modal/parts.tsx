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

/** No sample data: the list stays empty until the agent has really worked. */
export const DEFAULT_CHAT_LOGS: AgentExecutionLog[] = []

/** No sample data: the list stays empty until the agent has really worked. */
export const DEFAULT_DASHBOARD_LOGS: DashboardExecutionLog[] = []

export const StageBox: React.FC<{
  title: string
  titleColor?: string
  badge?: string
  bg?: string
  border?: string
  children: React.ReactNode
}> = ({ title, titleColor = 'var(--info)', badge, bg = 'var(--bg)', border = 'var(--border)', children }) => (
  <div className="u-dyn-bg u-dyn-bd" style={{ '--dyn-bg': bg, '--dyn-bd': `1px solid ${border}`, borderRadius: 8, padding: '12px 14px' }}>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
      <span className="u-dyn-fg" style={{ fontSize: 11, fontWeight: 700, '--dyn-fg': titleColor, textTransform: 'uppercase' }}>
        {title}
      </span>
      {badge && <span className="u-muted" style={{ fontSize: 10 }}>{badge}</span>}
    </div>
    {children}
  </div>
)
