import React from 'react'
import { ENGINE_THEMES, type EngineType } from './engine-themes'

export function EngineSwitcher({
  currentEngine,
  onSelectEngine
}: {
  currentEngine: EngineType
  onSelectEngine: (engine: EngineType) => void
}): React.JSX.Element {
  return (
    <div style={{ display: 'flex', gap: 6, margin: '4px 0 8px', fontSize: 11, alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ color: '#64748b', fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>
        Engine:
      </span>
      {(['xomni', 'hermes', 'openclaw', 'claude'] as const).map((eng) => {
        const itemTheme = ENGINE_THEMES[eng]
        const isActive = currentEngine === eng
        return (
          <button
            key={eng}
            type="button"
            onClick={() => onSelectEngine(eng)}
            style={{
              border: isActive ? `1px solid ${itemTheme.accentColor}` : '1px solid rgba(255,255,255,0.08)',
              borderRadius: 99,
              padding: '3px 10px',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              background: isActive ? itemTheme.pillBackground : 'rgba(255,255,255,0.04)',
              color: isActive ? itemTheme.accentColor : '#94a3b8',
              transition: 'all 0.15s ease'
            }}
          >
            {itemTheme.emblem} {itemTheme.name}
          </button>
        )
      })}
    </div>
  )
}
