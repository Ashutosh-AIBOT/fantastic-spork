import React from 'react'
import { ENGINE_THEMES, type EngineType } from './engine-themes'
import { engineUnavailable } from './engine-chat'

export function EngineSwitcher({
  currentEngine,
  onSelectEngine,
  primaryName
}: {
  currentEngine: EngineType
  onSelectEngine: (engine: EngineType) => void
  primaryName?: string
}): React.JSX.Element {
  return (
    <div className="s-052739d6">
      <span className="u-muted s-ca099d97">
        Engine:
      </span>
      {(['xomni', 'hermes', 'openclaw', 'claude', 'agy'] as const).map((eng) => {
        const itemTheme = ENGINE_THEMES[eng]
        const label = eng === 'xomni' && primaryName ? primaryName : itemTheme.name
        const isActive = currentEngine === eng
        const why = engineUnavailable(eng)
        const bd = isActive ? `1px solid ${itemTheme.accentColor}` : '1px solid var(--border)'
        const bg = isActive ? itemTheme.pillBackground : 'var(--surface-1)'
        const fg = isActive ? itemTheme.accentColor : 'var(--text-muted)'
        return (
          <button
            key={eng}
            type="button"
            data-testid={`engine-${eng}`}
            disabled={Boolean(why)}
            title={why ?? `Ask ${label} about this card`}
            onClick={() => onSelectEngine(eng)}
            className="u-dyn-bd u-dyn-bg u-dyn-fg" style={{ '--dyn-bd': bd, borderRadius: 99, padding: '3px 10px', fontSize: 11, fontWeight: 700, cursor: why ? 'not-allowed' : 'pointer', opacity: why ? 0.5 : 1, '--dyn-bg': bg, '--dyn-fg': fg, transition: 'background-color var(--dur-fast) var(--ease), border-color var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease)' }}
          >
            {itemTheme.emblem} {label}
          </button>
        )
      })}
    </div>
  )
}
