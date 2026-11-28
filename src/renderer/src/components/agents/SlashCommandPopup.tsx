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
  accentColor = 'var(--accent)',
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
        background: 'var(--menu-bg)',
        backdropFilter: 'blur(16px)',
        border: '1px solid var(--menu-border)',
        borderTop: `2px solid ${accentColor}`,
        borderRadius: 12,
        boxShadow: 'var(--menu-shadow)',
        zIndex: 'var(--z-dropdown)',
        padding: 6,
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
          color: 'var(--text-muted)',
          borderBottom: '1px solid var(--border)'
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
              padding: '8px 10px',
              borderRadius: 8,
              cursor: 'pointer',
              background: isSelected ? 'var(--menu-row-selected)' : 'transparent',
              transition: 'background var(--dur-fast) var(--ease)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span style={{ fontSize: 16 }}>{cmd.icon}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: isSelected ? 'var(--menu-selected-marker)' : 'var(--text)' }}>
                  {cmd.syntax}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--text-muted)',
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
                background: 'var(--surface-2)',
                color: 'var(--text-secondary)',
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
