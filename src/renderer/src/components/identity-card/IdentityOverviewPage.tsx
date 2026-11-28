import React from 'react'
import { openProfileHome } from '../../lib/profile-home-open'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { switchTo } from '../../lib/switch'
import { card, muted } from '../smart-ai/person/ui'

/** Overview page of the dedicated Planet-User-Identity Card. */
export function IdentityOverviewPage({
  personName,
  planetId,
  isVoidPlans = false,
  workspaceCount,
  companyCount,
  profileCount,
  cardCount
}: {
  personName: string
  planetId: string
  isVoidPlans?: boolean
  workspaceCount: number
  companyCount: number
  profileCount: number
  cardCount: number
}): React.JSX.Element {
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const closeSpecial = useSpecialCardUi((s) => s.closeSpecialCard)
  const worldLabel = isVoidPlans ? 'Void Plans Identity' : 'Earthly Being Identity'

  return (
    <div data-testid="identity-overview-page" style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
      <header style={{ ...card, background: 'color-mix(in srgb, var(--accent) 10%, var(--surface-1))', border: '1px solid color-mix(in srgb, var(--accent) 38%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>{isVoidPlans ? '◉' : '🪐'} {worldLabel}: {personName}</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>
            Planet: <strong>{planetId}</strong> · Central hub for Home, all Working Spaces, User Companies & Observer Xomni.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => { closeSpecial(); void openProfileHome() }} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid color-mix(in srgb, var(--success) 50%, transparent)', background: 'color-mix(in srgb, var(--success) 20%, transparent)', color: 'var(--text)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            🏡 Open Profile Home
          </button>
          <button type="button" onClick={() => setTab('xomni')} style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid color-mix(in srgb, var(--accent) 50%, transparent)', background: 'color-mix(in srgb, var(--accent) 22%, transparent)', color: 'var(--text)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            🤖 Open Observer Xomni
          </button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Working Spaces</div><div style={{ fontSize: 22, fontWeight: 800 }}>{workspaceCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>User Companies</div><div style={{ fontSize: 22, fontWeight: 800 }}>{companyCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Profiles</div><div style={{ fontSize: 22, fontWeight: 800 }}>{profileCount}</div></div>
        <div style={card}><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Project Cards</div><div style={{ fontSize: 22, fontWeight: 800 }}>{cardCount}</div></div>
      </div>

      <section style={card}>
        <h3 style={{ margin: 0, fontSize: 17 }}>Identity Pillars</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {[
            { icon: '🏡', title: 'Home', desc: 'Your Life Goal, 5 Stages, Ways to earn & My Computer.', action: () => { closeSpecial(); void openProfileHome() } },
            { icon: '🏙️', title: 'Working Spaces', desc: `${workspaceCount} workspaces with profiles and cards.`, action: () => setTab('workspaces') },
            { icon: '🏢', title: 'User Companies', desc: `${companyCount} owned companies outside working spaces.`, action: () => { closeSpecial(); void switchTo({ mode: 'companies' }) } },
            { icon: '🤖', title: 'Observer Xomni', desc: 'Top-level AI watching every workspace and card.', action: () => setTab('xomni') }
          ].map((item) => (
            <button key={item.title} type="button" onClick={item.action} style={{ padding: 16, borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)', textAlign: 'left', display: 'grid', gap: 6, cursor: 'pointer' }}>
              <strong style={{ fontSize: 15 }}>{item.icon} {item.title}</strong>
              <span style={{ fontSize: 12.5, color: muted }}>{item.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
