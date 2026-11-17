// Control page for a platform source: composes header, tabs, channel/schedule/log bodies and footer.
import React from 'react'
import {
  ChannelsTab,
  ControlFooter,
  ControlHeader,
  ControlTabs,
  ScrapeLogExplorer,
  SchedulesTab,
  useControlActions,
  useControlState,
  useResize
} from './control-sidebar'
import type { PlatformControlSidebarProps } from './control-sidebar'

export type { PlatformControlSidebarProps }

export const PlatformControlSidebar: React.FC<PlatformControlSidebarProps> = ({
  open,
  platform,
  project,
  source,
  onClose,
  onReauthenticate,
  onSaved,
  initialWidth = 360
}) => {
  const s = useControlState(source)
  const a = useControlActions({ project, source, onSaved, s })
  const { width, handleMouseDown } = useResize(initialWidth)

  if (!open) return null

  const platformTitle =
    platform === 'teams'
      ? 'Microsoft Teams'
      : platform === 'whatsapp'
        ? 'WhatsApp Web'
        : 'Slack Workspace'

  const iconAppId = platform === 'teams' ? 'teams' : platform === 'whatsapp' ? 'whatsapp' : 'slack'

  return (
    <aside
      className="platform-control-sidebar"
      style={{
        width: `${width}px`,
        minWidth: '260px',
        maxWidth: '650px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: '#161922',
        borderLeft: '1px solid #282e39',
        color: '#e6edf3',
        fontSize: '12px',
        position: 'relative',
        flexShrink: 0,
        zIndex: 10,
        userSelect: 'none'
      }}
      aria-label={`${platformTitle} Control Sidebar`}
    >
      <ControlHeader
        platformTitle={platformTitle}
        iconAppId={iconAppId}
        project={project}
        onClose={onClose}
        onResizeStart={handleMouseDown}
      />
      <ControlTabs activeTab={s.activeTab} setActiveTab={s.setActiveTab} channelCount={s.channels.length} />

      {/* Feedback & Error Banner */}
      {s.syncFeedback && (
        <div style={{ padding: '6px 12px', background: 'rgba(46, 160, 67, 0.2)', borderBottom: '1px solid #2ea043', color: '#56d364', fontSize: 11 }}>
          ✓ {s.syncFeedback}
        </div>
      )}
      {s.channelsError && (
        <div style={{ padding: '6px 12px', background: 'rgba(248, 81, 73, 0.2)', borderBottom: '1px solid #f85149', color: '#ff7b72', fontSize: 11 }}>
          ✕ {s.channelsError}
        </div>
      )}

      {/* Main Body Content */}
      <div style={{ flex: '1 1 0%', minHeight: 0, overflowY: 'auto', padding: '12px' }}>
        {s.activeTab === 'channels' && <ChannelsTab s={s} a={a} />}
        {s.activeTab === 'schedules' && <SchedulesTab s={s} a={a} />}
        {s.activeTab === 'logs' && (
          <div style={{ height: '100%' }}>
            <ScrapeLogExplorer projectId={project.id} sourceId={source.id} />
          </div>
        )}
      </div>

      <ControlFooter onReauthenticate={onReauthenticate} />
    </aside>
  )
}

export default PlatformControlSidebar
