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
      className="u-bg u-bd" style={{ display: 'flex', alignItems: 'center', borderRadius: '8px', padding: '3px', gap: '3px', flexShrink: 0 }}
    >
      <button
        type="button"
        onClick={() => onChange('inherit')}
        className={['u-bd-0', (value === 'inherit' ? 'u-bg-border' : 'u-clear'), (value === 'inherit' ? 'u-text' : 'u-muted')].filter(Boolean).join(' ')} style={{ padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: value === 'inherit' ? 600 : 400, cursor: 'pointer', transition: 'all 0.12s ease' }}
      >
        Inherit
      </button>
      <button
        type="button"
        data-testid={testId ? `${testId}-show` : undefined}
        onClick={() => onChange('on')}
        className={['u-dyn-bd', (value === 'on' ? 'u-wash-ok' : 'u-clear'), (value === 'on' ? 'u-ok' : 'u-muted')].filter(Boolean).join(' ')} style={{ padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: value === 'on' ? 600 : 400, '--dyn-bd': value === 'on' ? '1px solid color-mix(in srgb, var(--success) 35%, transparent)' : '1px solid transparent', cursor: 'pointer', transition: 'all 0.12s ease' }}
      >
        Show
      </button>
      <button
        type="button"
        data-testid={testId ? `${testId}-hide` : undefined}
        onClick={() => onChange('off')}
        className={['u-dyn-bd', (value === 'off' ? 'u-wash-bad' : 'u-clear'), (value === 'off' ? 'u-bad' : 'u-muted')].filter(Boolean).join(' ')} style={{ padding: '5px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: value === 'off' ? 600 : 400, '--dyn-bd': value === 'off' ? '1px solid color-mix(in srgb, var(--danger) 35%, transparent)' : '1px solid transparent', cursor: 'pointer', transition: 'all 0.12s ease' }}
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
    className="u-field u-bd" style={{ borderRadius: '10px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      {icon && (
        <div
          className="u-dyn-bg u-dyn-bd" style={{ width: '36px', height: '36px', borderRadius: '8px', '--dyn-bg': iconBg || 'var(--border)', '--dyn-bd': `1px solid ${iconBorder || 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0 }}
        >
          <span>{icon}</span>
        </div>
      )}
      <div>
        <h4 className="u-text" style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>{title}</h4>
        <p className="u-muted" style={{ margin: '3px 0 0', fontSize: '12px' }}>{description}</p>
      </div>
    </div>
    <div>{action}</div>
  </div>
)
