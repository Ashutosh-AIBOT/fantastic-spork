import React from 'react'
import { ENGINE_THEMES, type EngineType } from './engine-themes'
import { engineUnavailable } from './engine-chat'

export function EngineSwitcher({
  currentEngine,
  onSelectEngine
}: {
  currentEngine: EngineType
  onSelectEngine: (engine: EngineType) => void
}): React.JSX.Element {
  return (
    <div style={{ display: 'flex', gap: 6, margin: '4px 0 8px', fontSize: 11, alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>
        Engine:
      </span>
      {(['xomni', 'hermes', 'openclaw', 'claude'] as const).map((eng) => {
        const itemTheme = ENGINE_THEMES[eng]
        const isActive = currentEngine === eng
        const why = engineUnavailable(eng)
        return (
          <button
            key={eng}
            type="button"
            data-testid={`engine-${eng}`}
            disabled={Boolean(why)}
            title={why ?? `Ask ${itemTheme.name} about this card`}
            onClick={() => onSelectEngine(eng)}
            style={{
              border: isActive ? `1px solid ${itemTheme.accentColor}` : '1px solid var(--border)',
              borderRadius: 99,
              padding: '3px 10px',
              fontSize: 11,
              fontWeight: 700,
              cursor: why ? 'not-allowed' : 'pointer',
              opacity: why ? 0.5 : 1,
              background: isActive ? itemTheme.pillBackground : 'var(--surface-1)',
              color: isActive ? itemTheme.accentColor : 'var(--text-muted)',
              transition: 'all var(--dur-fast) var(--ease)'
            }}
          >
            {itemTheme.emblem} {itemTheme.name}
          </button>
        )
      })}
    </div>
  )
}
