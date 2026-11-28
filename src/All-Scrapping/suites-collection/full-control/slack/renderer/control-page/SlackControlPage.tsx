// Slack control page (modal): backdrop, panel, header, left nav and the active tab. Takes the core pieces as `host`.
import React from 'react'

import { useControlModal, type SlackControlPageProps } from './useControlModal'
import { ControlHeader } from './ControlHeader'
import { ControlNav } from './ControlNav'
import { ChannelsTab } from './ChannelsTab'
import { SchedulesTab } from './SchedulesTab'
import { LogsTab } from './LogsTab'

export type { SlackControlPageProps }

export function SlackControlPage(props: SlackControlPageProps): React.JSX.Element | null {
  const c = useControlModal(props)
  const { open, onClose, activeTab } = c
  if (!open) return null

  return (
    <div className="add-platform-backdrop" onClick={onClose} style={{ zIndex: 1200 }}>
      <div
        className="add-platform-panel accounts-hub-panel"
        style={{
          width: 'min(1440px, 98vw)',
          height: 'min(92vh, 920px)',
          maxHeight: 'min(92vh, 920px)',
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: 'var(--surface-1)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 14,
          boxShadow: '0 24px 60px var(--scrim)'
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Workspace Control"
      >
        {/* Header */}
        <ControlHeader c={c} />

        {/* 2-Column Body */}
        <div style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Left Navigation Rail */}
          <ControlNav c={c} />

          {/* Right Main Content Panel */}
          <main
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '24px 32px',
              background: 'var(--surface-1)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* TAB 1: CHANNELS */}
            {activeTab === 'channels' && <ChannelsTab c={c} />}

            {/* TAB 2: SCHEDULES & TRIGGER */}
            {activeTab === 'schedules' && <SchedulesTab c={c} />}



            {/* TAB 3: SCRAPE LOGS */}
            {activeTab === 'logs' && <LogsTab c={c} />}
          </main>
        </div>
      </div>
    </div>
  )
}

