import React, { useState } from 'react'
import { useWorkspaceWatch } from './use-workspace-watch'
import { SyncReportLine } from '../smart-ai'

const pill: React.CSSProperties = { fontSize: 10.5, padding: '2px 8px', borderRadius: 999, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', whiteSpace: 'nowrap' }

/**
 * Compact collapsible Observer strip on top of Workspace card's Xomni tab.
 * Shows watched profile/card totals in a single slim bar with expandable details.
 */
export function ObserverStrip(): React.JSX.Element {
  const w = useWorkspaceWatch()
  const [expanded, setExpanded] = useState(false)
  const cardsOf = (name: string): number => w.cards.filter((c) => c.profile === name).length
  const stats: Array<[string, number]> = [['Profiles', w.profiles.length], ['Cards', w.cards.length], ['New', w.newMessages], ['Reading', w.syncing]]

  return (
    <section
      data-testid="observer-strip"
      aria-label={`Observer of ${w.workspace}`}
      style={{ borderBottom: '1px solid var(--border-subtle)', padding: '7px 14px', background: 'rgba(255,255,255,0.02)', display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 11.5 }}>
          <span className="u-accent">🔭 Observer · <b data-testid="observer-workspace" className="u-text">{w.workspace}</b></span>
          <div data-testid="observer-stats" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            {stats.map(([name, n]) => <span key={name} style={pill}><b>{n}</b> <span className="u-muted">{name}</span></span>)}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          style={{ ...pill, cursor: 'pointer', color: 'var(--text-muted)' }}
        >
          {expanded ? 'Hide details ▴' : 'Details ▾'}
        </button>
      </div>

      {expanded ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 2 }}>
          <SyncReportLine />
          <div data-testid="observer-profiles" style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {w.profiles.length === 0 ? <small className="u-muted">No profiles yet.</small> : w.profiles.map((p) => (
              <span key={p.id} className="u-wash-accent" style={{ ...pill, borderColor: 'rgba(217,119,87,0.35)' }}>
                {p.kind === 'observer' ? '👁️' : '👤'} {p.name}{p.kind === 'observer' ? '' : ` · ${cardsOf(p.name)} cards`}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
