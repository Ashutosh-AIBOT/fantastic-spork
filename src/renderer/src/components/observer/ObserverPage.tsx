import React from 'react'
import { useWorkspaceWatch } from './use-workspace-watch'

const card: React.CSSProperties = { background: '#292a2d', border: '1px solid rgba(255,255,255,.1)', borderRadius: 10, padding: '16px 20px' }
const ago = (iso: string | null): string => { if (!iso) return 'not yet'; const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago` }

/** The Observer page of a workspace, full screen under the top bar like the planet pages. One Observer lives in each workspace and watches everything in it: every profile and every card, and what each is doing now. */
export function ObserverPage({ top }: { top: number }): React.JSX.Element {
  const w = useWorkspaceWatch()
  return (
    <div className="info-page" role="dialog" aria-modal="true" aria-label="The Observer" data-testid="observer-page" style={{ top }}>
      <main className="info-scroll">
        <div style={{ width: 'min(1100px, 100%)', margin: '0 auto', display: 'grid', gap: 22 }}>
          <header style={{ textAlign: 'center', padding: '34px 0 14px', display: 'grid', gap: 10, justifyItems: 'center' }}>
            <span aria-hidden style={{ width: 84, height: 84, borderRadius: '50%', background: 'radial-gradient(circle at 50% 45%, #0b0b14 0 38%, #2b1b5a 39% 52%, #7c3aed 53% 60%, transparent 62%)', boxShadow: '0 0 60px 8px rgba(124,58,237,.55)' }} />
            <h1 style={{ margin: 0, fontSize: 'clamp(28px, 4.4vw, 46px)', fontWeight: 700, letterSpacing: '-.01em' }} data-testid="observer-heading">The Void is observing you.</h1>
            <p style={{ margin: 0, fontSize: 18, color: '#c4b5fd', fontStyle: 'italic' }}>Void inside me? Nah, I am the Void itself.</p>
            <small style={{ color: '#9aa0a6' }}>The Observer of <b style={{ color: '#e8eaed' }} data-testid="observer-workspace">{w.workspace}</b>. One Observer lives in each workspace and sees everything in it.</small>
          </header>
          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }} data-testid="observer-stats">
            {[['Profiles watched', w.profiles.length], ['Cards watched', w.cards.length], ['New messages', w.newMessages], ['Reading now', w.syncing]].map(([label, n]) => <div key={String(label)} style={card}><b style={{ fontSize: 30, fontVariantNumeric: 'tabular-nums' }}>{n}</b><div style={{ color: '#9aa0a6', fontSize: 13 }}>{label}</div></div>)}
          </div>
          <section style={card} aria-label="Profiles">
            <h3 style={{ margin: '0 0 10px', fontSize: 14, letterSpacing: '.1em', textTransform: 'uppercase', color: '#9aa0a6' }}>Profiles of this workspace</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{w.profiles.length === 0 ? <small style={{ color: '#9aa0a6' }}>None yet.</small> : w.profiles.map((p) => <span key={p.id} style={{ padding: '5px 12px', borderRadius: 999, background: 'rgba(124,58,237,.18)', fontSize: 13 }}>{p.kind === 'observer' ? '👁️' : '👤'} {p.name}</span>)}</div>
          </section>
          <section style={card} aria-label="Cards">
            <h3 style={{ margin: '0 0 10px', fontSize: 14, letterSpacing: '.1em', textTransform: 'uppercase', color: '#9aa0a6' }}>Every card in this workspace</h3>
            {w.cards.length === 0 ? <small style={{ color: '#9aa0a6' }}>No cards here yet. When you add one, the Observer sees it at once.</small> : (
              <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }} data-testid="observer-cards">
                <thead><tr style={{ color: '#9aa0a6', textAlign: 'left' }}>{['Card', 'Type', 'Profile', 'State', 'New', 'Updated'].map((h) => <th key={h} style={{ padding: '6px 10px', fontWeight: 600 }}>{h}</th>)}</tr></thead>
                <tbody>{w.cards.map((c) => <tr key={c.id} style={{ borderTop: '1px solid rgba(255,255,255,.07)' }}><td style={{ padding: '8px 10px', fontWeight: 600 }}>{c.name}</td><td style={{ padding: '8px 10px' }}>{c.type}</td><td style={{ padding: '8px 10px' }}>{c.profile}</td><td style={{ padding: '8px 10px' }}>{c.state}</td><td style={{ padding: '8px 10px', fontVariantNumeric: 'tabular-nums' }}>{c.newMessages}</td><td style={{ padding: '8px 10px', color: '#9aa0a6' }}>{ago(c.updatedAt)}</td></tr>)}</tbody>
              </table></div>
            )}
          </section>
          <p style={{ margin: 0, fontSize: 12, color: '#6b7076', textAlign: 'center' }}>The Observer only reads what the app already holds about this workspace. It never sends, changes or deletes anything.</p>
        </div>
      </main>
    </div>
  )
}
