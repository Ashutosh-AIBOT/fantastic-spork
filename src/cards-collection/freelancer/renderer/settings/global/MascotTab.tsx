import React from 'react'
import { MASCOT_PACKS, MascotAvatar, type MascotPack } from '../../../../../renderer/src/components/smart-ai'
import type { SettingsCtx } from './use-settings-state'

/** Settings → Mascot: turn the floating per-card assistant on or off, and pick its colour package. */
export function MascotTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings } = c
  const enabled = settings.mascotEnabled ?? true
  const pack: MascotPack = settings.mascotPack ?? 'purple'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header>
        <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--text)' }}>Mascot</h3>
        <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
          A small assistant that floats over every page inside a card — ask it anything, any time, by text or real-time voice.
        </p>
      </header>

      <div style={{ background: 'var(--surface-1)', padding: '18px 20px', borderRadius: '10px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <label className="settings-row">
          <span>Show the floating mascot</span>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onChangeSettings({ mascotEnabled: e.target.checked })}
            data-testid="mascot-enabled-toggle"
          />
        </label>

        <div>
          <span style={{ fontSize: '13px', color: 'var(--text)', display: 'block', marginBottom: '10px' }}>Colour package</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {MASCOT_PACKS.map((p) => (
              <button
                key={p.id}
                type="button"
                data-testid={`mascot-pack-${p.id}`}
                onClick={() => onChangeSettings({ mascotPack: p.id })}
                title={p.label}
                className={`mascot-pack-swatch${pack === p.id ? ' is-selected' : ''}`}
              >
                <MascotAvatar pack={p.id} expression="idle" size={40} />
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <span style={{ fontSize: '13px', color: 'var(--text)', display: 'block', marginBottom: '10px' }}>Preview</span>
          <div className="mascot-preview-row">
            {(['idle', 'happy', 'thinking', 'searching', 'excited', 'sad', 'surprised', 'sleepy', 'error', 'offline'] as const).map((exp) => (
              <div key={exp} className="mascot-preview-item">
                <MascotAvatar pack={pack} expression={exp} size={44} />
                <span>{exp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
