// Channels tab of the Slack control page: toolbar, search and the three channel groups (or the loading line).
import { ChannelGroup } from './ChannelGroup'
import { ChannelsToolbar } from './ChannelsToolbar'
import { ChannelSearch } from './ChannelSearch'
import React from 'react'

import type { WorkspaceControlModalCtx } from './useControlModal'

export function ChannelsTab({ c }: { c: WorkspaceControlModalCtx }): React.JSX.Element {
  const { channelsLoading, channelsError, grouped } = c
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <ChannelsToolbar c={c} />

        {/* Search Bar */}
        <ChannelSearch c={c} />

        {channelsLoading ? (
          <div style={{ padding: '36px 0', textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            ⏳ Reading workspace channel list from Slack session…
          </div>
        ) : (
          <>
            {channelsError && (
              <div style={{ padding: '8px 14px', borderRadius: 8, background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#f87171', fontSize: 12 }}>
                {channelsError}
              </div>
            )}
            <ChannelGroup c={c} label="Public Channels" items={grouped.publicChannels} emptyMessage="No public channels found." />
            <ChannelGroup c={c} label="Private Channels" items={grouped.privateChannels} emptyMessage="No private channels found." />
            <ChannelGroup c={c} label="Direct Messages (DMs)" items={grouped.dms} emptyMessage="No direct messages found." />
          </>
        )}
      </div>
    </>
  )
}
