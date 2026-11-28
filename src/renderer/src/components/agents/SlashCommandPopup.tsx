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
      className="u-dyn-bg u-dyn-bd u-dyn-bt u-dyn-sh" style={{ position: 'absolute', bottom: 'calc(100% + 8px)', left: 0, right: 0, maxHeight: 240, overflowY: 'auto', '--dyn-bg': 'var(--menu-bg)', '--dyn-bd': '1px solid var(--menu-border)', '--dyn-bt': `2px solid ${accentColor}`, borderRadius: 12, '--dyn-sh': 'var(--menu-shadow)', zIndex: 'var(--z-dropdown)', padding: 6, display: 'grid', gap: 2 }}
    >
      <div
        className="u-muted u-bb s-56954c5d"
      >
        Slash Commands ({commands.length}) · <kbd className="s-ec856d6a">↑↓ navigate</kbd> <kbd className="s-ec856d6a">↵ select</kbd>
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
            <div className="s-35819dbd">
              <span className="s-7da4e821">{cmd.icon}</span>
              <div className="s-33f2a66d">
                <div className="u-dyn-fg" style={{ fontSize: 13, fontWeight: 700, '--dyn-fg': isSelected ? 'var(--menu-selected-marker)' : 'var(--text)' }}>
                  {cmd.syntax}
                </div>
                <div
                  className="u-muted s-1dbe7cb4"
                >
                  {cmd.description}
                </div>
              </div>
            </div>
            <span
              className="u-s2 u-sec s-7597147d"
            >
              {cmd.category}
            </span>
          </div>
        )
      })}
    </div>
  )
}
