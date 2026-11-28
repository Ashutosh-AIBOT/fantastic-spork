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
      className="u-dyn-bg u-dyn-bd u-dyn-bt u-dyn-sh" style={{ position: 'absolute', bottom: 'calc(100% + 8px)', left: 0, right: 0, maxHeight: 240, overflowY: 'auto', '--dyn-bg': 'var(--menu-bg)', backdropFilter: 'blur(16px)', '--dyn-bd': '1px solid var(--menu-border)', '--dyn-bt': `2px solid ${accentColor}`, borderRadius: 12, '--dyn-sh': 'var(--menu-shadow)', zIndex: 'var(--z-dropdown)', padding: 6, display: 'grid', gap: 2 }}
    >
      <div
        className="u-muted u-bb" style={{ padding: '4px 10px 6px', fontSize: 10, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase' }}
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
            className="u-dyn-bg" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, cursor: 'pointer', '--dyn-bg': isSelected ? 'var(--menu-row-selected)' : 'transparent', transition: 'background var(--dur-fast) var(--ease)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <span style={{ fontSize: 16 }}>{cmd.icon}</span>
              <div style={{ minWidth: 0 }}>
                <div className="u-dyn-fg" style={{ fontSize: 13, fontWeight: 700, '--dyn-fg': isSelected ? 'var(--menu-selected-marker)' : 'var(--text)' }}>
                  {cmd.syntax}
                </div>
                <div
                  className="u-muted" style={{ fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {cmd.description}
                </div>
              </div>
            </div>
            <span
              className="u-s2 u-sec" style={{ fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 4, marginLeft: 8, flexShrink: 0 }}
            >
              {cmd.category}
            </span>
          </div>
        )
      })}
    </div>
  )
}
