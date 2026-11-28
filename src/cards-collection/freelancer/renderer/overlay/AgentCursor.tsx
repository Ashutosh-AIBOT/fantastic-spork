import React from 'react'

interface AgentCursorProps {
  x: number
  y: number
  visible: boolean
}

export const AgentCursor: React.FC<AgentCursorProps> = ({ x, y, visible }) => {
  if (!visible) return null

  return (
    <div
      className="agent-cursor"
      style={{
        transform: `translate3d(${x}px, ${y}px, 0)`,
        left: 0,
        top: 0
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M4.5 3L11.5 21L14.5 13.5L22 10.5L4.5 3Z" fill="var(--accent)" stroke="var(--text)" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <div className="agent-cursor-tag">Cosmic Reader</div>
    </div>
  )
}

