import React from 'react'
import type {
  DashboardProject,
  ProjectDashboardRules,
  DashboardRuleSetting
} from '../../../../../shared/dashboard-contract'

export interface DashboardSettingsHubViewProps {
  open?: boolean
  onClose: () => void
  projects: DashboardProject[]
  activeProject?: DashboardProject | null
  onToggleCardVisibility?: (projectId: string, hide: boolean) => void
  onUpdateProjectRules?: (projectId: string, rules: Partial<ProjectDashboardRules>) => void
  onResetProjectRules?: (projectId: string) => void
}

export type SettingsCategory = 'cards' | 'chats' | 'agents' | 'rules'

export interface RuleControlProps {
  value: DashboardRuleSetting
  onChange: (val: DashboardRuleSetting) => void
  testId?: string
}

export const RuleControl: React.FC<RuleControlProps> = ({ value, onChange, testId }) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        background: '#0a0c12',
        border: '1px solid rgba(255, 255, 255, 0.09)',
        borderRadius: '8px',
        padding: '3px',
        gap: '3px',
        flexShrink: 0
      }}
    >
      <button
        type="button"
        onClick={() => onChange('inherit')}
        style={{
          padding: '5px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: value === 'inherit' ? 600 : 400,
          background: value === 'inherit' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
          color: value === 'inherit' ? '#f8fafc' : '#94a3b8',
          border: 'none',
          cursor: 'pointer',
          transition: 'all 0.12s ease'
        }}
      >
        Inherit
      </button>
      <button
        type="button"
        data-testid={testId ? `${testId}-show` : undefined}
        onClick={() => onChange('on')}
        style={{
          padding: '5px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: value === 'on' ? 600 : 400,
          background: value === 'on' ? 'rgba(74, 222, 128, 0.2)' : 'transparent',
          color: value === 'on' ? '#4ade80' : '#94a3b8',
          border: value === 'on' ? '1px solid rgba(74, 222, 128, 0.35)' : '1px solid transparent',
          cursor: 'pointer',
          transition: 'all 0.12s ease'
        }}
      >
        Show
      </button>
      <button
        type="button"
        data-testid={testId ? `${testId}-hide` : undefined}
        onClick={() => onChange('off')}
        style={{
          padding: '5px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: value === 'off' ? 600 : 400,
          background: value === 'off' ? 'rgba(239, 68, 68, 0.2)' : 'transparent',
          color: value === 'off' ? '#f87171' : '#94a3b8',
          border: value === 'off' ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid transparent',
          cursor: 'pointer',
          transition: 'all 0.12s ease'
        }}
      >
        Hide
      </button>
    </div>
  )
}

export interface SettingCardRowProps {
  icon?: string
  iconBg?: string
  iconBorder?: string
  title: string
  description: string
  action: React.ReactNode
}

export const SettingCardRow: React.FC<SettingCardRowProps> = ({
  icon,
  iconBg,
  iconBorder,
  title,
  description,
  action
}) => (
  <div
    style={{
      background: 'rgba(15, 23, 42, 0.65)',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      borderRadius: '10px',
      padding: '16px 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '16px'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      {icon && (
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            background: iconBg || 'rgba(255, 255, 255, 0.05)',
            border: `1px solid ${iconBorder || 'rgba(255, 255, 255, 0.1)'}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            flexShrink: 0
          }}
        >
          <span>{icon}</span>
        </div>
      )}
      <div>
        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>{title}</h4>
        <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#94a3b8' }}>{description}</p>
      </div>
    </div>
    <div>{action}</div>
  </div>
)
