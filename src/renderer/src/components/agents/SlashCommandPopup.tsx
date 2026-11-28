import React, { useEffect, useRef } from 'react'
import type { SlashCommand } from './slash-commands'

export interface SlashCommandPopupProps {
  commands: SlashCommand[]
  selectedIndex: number
  accentColor?: string
  onSelect: (cmd: SlashCommand) => void
  onClose: () => void
}

/** Floating autocomplete popup showing available slash commands when user types '/'. */
export function SlashCommandPopup({
  commands,
  selectedIndex,
  accentColor = '#8b5cf6',
  onSelect
}: SlashCommandPopupProps): React.JSX.Element | null {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const activeEl = listRef.current?.children[selectedIndex] as HTMLElement | undefined
    activeEl?.scrollIntoView?.({ block: 'nearest' })
  }, [selectedIndex])

  if (commands.length === 0) return null

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Slash commands"
      style={{
        position: 'absolute',
        bottom: 'calc(100% + 8px)',
        left: 0,
        right: 0,
        maxHeight: 240,
        overflowY: 'auto',
        background: 'rgba(15, 17, 23, 0.96)',
        backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderTop: `2px solid ${accentColor}`,
        borderRadius: 14,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.6)',
        zIndex: 50,
        padding: '6px 4px',
        display: 'grid',
        gap: 2
      }}
    >
      <div
        style={{
          padding: '4px 10px 6px',
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '.12em',
          textTransform: 'uppercase',
          color: '#64748b',
          borderBottom: '1px solid rgba(255,255,255,0.06)'
        }}
      >
        Slash Commands ({commands.length}) · <kbd style={{ fontSize: 9 }}>↑↓ navigate</kbd> <kbd style={{ fontSize: 9 }}>↵ select</kbd>
      </div>

      {commands.map((cmd, i) => {
        const isSelected = i === selectedIndex
        return (
          <div
            key={cmd.name}
            role="option"
            aria-selected={isSelected}
            onClick={() => onSelect(cmd)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              borderRadius: 8,
              cursor: 'pointer',
              background: isSelected ? 'rgba(255, 255, 255, 0.09)' : 'transparent',
              transition: 'background 0.1s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span style={{ fontSize: 16 }}>{cmd.icon}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: isSelected ? '#fff' : '#e2e8f0' }}>
                  {cmd.syntax}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: '#94a3b8',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {cmd.description}
                </div>
              </div>
            </div>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                padding: '2px 6px',
                borderRadius: 4,
                background: 'rgba(255, 255, 255, 0.06)',
                color: '#cbd5e1',
                marginLeft: 8,
                flexShrink: 0
              }}
            >
              {cmd.category}
            </span>
          </div>
        )
      })}
    </div>
  )
}
