import React from 'react'
import { useWorkspaceWatch } from './use-workspace-watch'

const chip: React.CSSProperties = { display: 'grid', justifyItems: 'center', padding: '8px 14px', borderRadius: 12, border: '1px solid rgba(167,139,250,.16)', background: 'rgba(255,255,255,.03)', minWidth: 110 }

/**
 * The Observer of this workspace is its Xomni: this strip sits on top of the Workspace card's Xomni tab and shows what it
 * watches (totals of its own workspace only, never another's), then the chat below talks to it. It only reads.
 */
export function ObserverStrip(): React.JSX.Element {
  const w = useWorkspaceWatch()
  const cardsOf = (name: string): number => w.cards.filter((c) => c.profile === name).length
  const stats: Array<[string, number]> = [['Profiles watched', w.profiles.length], ['Cards watched', w.cards.length], ['New messages', w.newMessages], ['Reading now', w.syncing]]
  return (
    <section data-testid="observer-strip" aria-label={`Observer of ${w.workspace}`} style={{ display: 'grid', gap: 8, padding: '12px 22px 4px', flex: '0 0 auto' }}>
      <span style={{ fontSize: 12.5, color: '#c4b5fd' }}>🔭 Observer = Xomni of <b data-testid="observer-workspace" style={{ color: '#f1f1f8' }}>{w.workspace}</b> · watches every profile and card here, changes nothing</span>
      <div data-testid="observer-stats" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {stats.map(([name, n]) => <span key={name} style={chip}><b style={{ fontSize: 20 }}>{n}</b><small style={{ color: '#9aa0b8' }}>{name}</small></span>)}
      </div>
      <div data-testid="observer-profiles" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 12 }}>
        {w.profiles.length === 0 ? <small style={{ color: '#9aa0b8' }}>No profiles yet.</small> : w.profiles.map((p) => <span key={p.id} style={{ padding: '3px 10px', borderRadius: 99, background: 'rgba(139,92,246,.14)' }}>{p.kind === 'observer' ? '👁️' : '👤'} {p.name}{p.kind === 'observer' ? '' : ` · ${cardsOf(p.name)} cards`}</span>)}
      </div>
    </section>
  )
}
