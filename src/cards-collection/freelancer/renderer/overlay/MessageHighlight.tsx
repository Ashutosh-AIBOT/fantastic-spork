import React from 'react'

interface MessageHighlightProps {
  bounds: { x: number; y: number; width: number; height: number } | null
  visible: boolean
}

export const MessageHighlight: React.FC<MessageHighlightProps> = ({ bounds, visible }) => {
  if (!visible || !bounds) return null

  return (
    <div
      className="agent-highlight-box"
      style={{
        left: `${bounds.x}px`,
        top: `${bounds.y}px`,
        width: `${bounds.width}px`,
        height: `${bounds.height}px`
      }}
    />
  )
}

