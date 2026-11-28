import React from 'react'

interface StatusPillProps {
  channelName?: string
  scrollIndex?: number
  maxScroll?: number
  messageCount?: number
  text?: string
}

export const StatusPill: React.FC<StatusPillProps> = ({
  channelName,
  scrollIndex,
  maxScroll,
  messageCount,
  text
}) => {
  return (
    <div className="agent-status-pill">
      <span className="co-dot-ok" />
      <span>{text || (channelName ? `Reading #${channelName}` : 'Automating…')}</span>
      {scrollIndex !== undefined && maxScroll !== undefined && (
        <span className="agent-status-meta">Scroll {scrollIndex}/{maxScroll}</span>
      )}
      {messageCount !== undefined && messageCount > 0 && (
        <span className="agent-status-count">{messageCount} read</span>
      )}
    </div>
  )
}

