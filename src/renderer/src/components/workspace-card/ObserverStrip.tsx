import React from 'react'
import { useWorkspaceWatch } from './use-workspace-watch'
import { SyncReportLine } from '../smart-ai'

const chip: React.CSSProperties = { display: 'grid', justifyItems: 'center', padding: '8px 14px', borderRadius: 12, minWidth: 110 }

/**
 * The Observer of this workspace is its Xomni: this strip sits on top of the Workspace card's Xomni tab and shows what it
 * watches (totals of its own workspace only, never another's), then the chat below talks to it. It only reads.
 */
export function ObserverStrip(): React.JSX.Element {
  const w = useWorkspaceWatch()
  const cardsOf = (name: string): number => w.cards.filter((c) => c.profile === name).length
  const stats: Array<[string, number]> = [['Profiles watched', w.profiles.length], ['Cards watched', w.cards.length], ['New messages', w.newMessages], ['Reading now', w.syncing]]
  return (
    <section data-testid="observer-strip" aria-label={`Observer of ${w.workspace}`} className="s-f69cece9">
      <span className="u-accent s-9a27cea0">🔭 Observer = Xomni of <b data-testid="observer-workspace" className="u-text">{w.workspace}</b> · watches every profile and card here, changes nothing</span>
      <div data-testid="observer-stats" className="s-aea80b72">
        {stats.map(([name, n]) => <span key={name} className="u-s1 u-bd-accent-soft" style={chip}><b className="s-b39dc149">{n}</b><small className="u-muted">{name}</small></span>)}
      </div>
      <SyncReportLine />
      <div data-testid="observer-profiles" className="s-f5a0de1b">
        {w.profiles.length === 0 ? <small className="u-muted">No profiles yet.</small> : w.profiles.map((p) => <span key={p.id} className="u-wash-accent s-943ebc13">{p.kind === 'observer' ? '👁️' : '👤'} {p.name}{p.kind === 'observer' ? '' : ` · ${cardsOf(p.name)} cards`}</span>)}
      </div>
    </section>
  )
}
