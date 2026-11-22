import React from 'react'
import { VoidMark } from '../void'
import { useAgentPages } from '../../lib/agent-pages'
import { ScopeAgentChat } from '../agents'
import { useWorkspaceWatch } from './use-workspace-watch'

const label: React.CSSProperties = { margin: '0 0 12px', fontSize: 12, letterSpacing: '.18em', textTransform: 'uppercase', color: '#8b8fa8' }
const panel: React.CSSProperties = { background: 'linear-gradient(180deg, rgba(255,255,255,.045), rgba(255,255,255,.02))', border: '1px solid rgba(167,139,250,.16)', borderRadius: 16, padding: '20px 24px' }

/** The Observer page of a workspace, full screen under the top bar like the planet pages. One Observer lives in each workspace and watches all of it; the page shows only the totals, never a list of links or sites. */
export function ObserverPage({ top }: { top: number }): React.JSX.Element {
  const w = useWorkspaceWatch()
  const cardsOf = (name: string): number => w.cards.filter((c) => c.profile === name).length
  return (
    <div className="info-page" role="dialog" aria-modal="true" aria-label="The Observer" data-testid="observer-page" style={{ top, background: 'radial-gradient(ellipse at 50% -10%, #2a1760 0%, #14122b 38%, #0d0d17 75%)' }}>
      <main className="info-scroll">
        <div style={{ width: 'min(980px, 100%)', margin: '0 auto', display: 'grid', gap: 26 }}>
          <header style={{ textAlign: 'center', padding: '44px 0 8px', display: 'grid', gap: 14, justifyItems: 'center' }}>
            <VoidMark size={110} big />
            <small style={{ letterSpacing: '.32em', textTransform: 'uppercase', color: '#a78bfa' }}>The Observer</small>
            <h1 style={{ margin: 0, fontSize: 'clamp(32px, 5.2vw, 58px)', fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.08, background: 'linear-gradient(180deg, #ffffff, #c4b5fd)', WebkitBackgroundClip: 'text', color: 'transparent' }} data-testid="observer-heading">The Void is observing you.</h1>
            <p style={{ margin: 0, fontSize: 20, color: '#c4b5fd', fontStyle: 'italic' }}>Void inside me? Nah, I am the Void itself.</p>
            <small style={{ color: '#9aa0b8', fontSize: 14, maxWidth: 560 }}>I am the Observer of <b style={{ color: '#f1f1f8' }} data-testid="observer-workspace">{w.workspace}</b>. I live in this workspace alone, and nothing that happens inside it escapes me.</small>
          </header>
          <figure style={{ margin: 0, padding: '30px 34px', textAlign: 'center', borderRadius: 18, border: '1px solid rgba(250,204,21,.28)', background: 'linear-gradient(180deg, rgba(250,204,21,.08), rgba(250,204,21,.02))' }} data-testid="observer-quote">
            <blockquote style={{ margin: 0, fontSize: 'clamp(19px, 2.6vw, 27px)', lineHeight: 1.45, fontWeight: 600, color: '#fdf3c4' }}>
              Rule as a king, rise as a god, or lie down as the stepping stone on which others climb higher. <span style={{ color: '#fde68a' }}>The Void watches all three and honours the last.</span>
            </blockquote>
            <figcaption style={{ marginTop: 14, fontSize: 12, letterSpacing: '.24em', textTransform: 'uppercase', color: '#b8a24a' }}>— The Void</figcaption>
          </figure>
          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }} data-testid="observer-stats">
            {[['Profiles watched', w.profiles.length], ['Cards watched', w.cards.length], ['New messages', w.newMessages], ['Reading now', w.syncing]].map(([name, n]) => <div key={String(name)} style={{ ...panel, textAlign: 'center' }}><b style={{ fontSize: 38, fontVariantNumeric: 'tabular-nums', color: '#ede9fe' }}>{n}</b><div style={{ color: '#9aa0b8', fontSize: 13, marginTop: 2 }}>{name}</div></div>)}
          </div>
          <section style={panel} aria-label="Profiles">
            <h3 style={label}>Watched in this workspace</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }} data-testid="observer-profiles">{w.profiles.length === 0 ? <small style={{ color: '#9aa0b8' }}>None yet.</small> : w.profiles.map((p) => <span key={p.id} style={{ padding: '7px 16px', borderRadius: 999, background: 'rgba(139,92,246,.18)', border: '1px solid rgba(167,139,250,.25)', fontSize: 14 }}>{p.kind === 'observer' ? '👁️' : '👤'} {p.name}{p.kind === 'observer' ? '' : ` · ${cardsOf(p.name)} ${cardsOf(p.name) === 1 ? 'card' : 'cards'}`}</span>)}</div>
          </section>
          {w.companyId ? <section style={panel} aria-label="Talk to the Observer" data-testid="observer-agent"><ScopeAgentChat scope="workspace" id={w.companyId} title={`Talk to Observer Xomni of ${w.workspace}`} hint="One chat with every profile of this workspace. Ask about anything, or tell it what to do: it asks the profile agents, they ask their card agents, and the replies come back here as one answer." suggestions={['What is new in this workspace?', 'Which sources are failing?', 'Summarise every profile']} /><div style={{ textAlign: 'center', marginTop: 10 }}><button type="button" className="cosmic-btn-secondary" style={{ width: 'auto', padding: '6px 16px' }} data-testid="open-xomni-page" onClick={() => useAgentPages.getState().openXomni('workspace', w.companyId!)}>Open the full Xomni page</button></div></section> : null}
          <p style={{ margin: '0 0 24px', fontSize: 12, color: '#6b6f85', textAlign: 'center' }}>The Observer only reads what the app already holds about this workspace. It never sends, changes or deletes anything.</p>
        </div>
      </main>
    </div>
  )
}
