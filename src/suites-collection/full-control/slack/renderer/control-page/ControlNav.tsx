// Left nav rail of the Slack control page: the "Control Options" label, the tab buttons and the engine switch.
import { NavTabs } from './NavTabs'
import { EngineSwitch } from './EngineSwitch'
import type { WorkspaceControlModalCtx } from './useControlModal'

export function ControlNav({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element | null {
  return (
    <>
      <aside
        style={{
          width: 260,
          borderRight: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(15, 23, 42, 0.5)',
          padding: '18px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          overflowY: 'auto'
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px 4px' }}>
          Control Options
        </div>
        <NavTabs c={c} />

        {/* Active Engine Switch */}
        <EngineSwitch c={c} />
      </aside>
    </>
  )
}
