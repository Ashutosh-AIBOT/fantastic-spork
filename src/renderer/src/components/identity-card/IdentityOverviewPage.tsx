import React from 'react'
import { openProfileHome } from '../../lib/profile-home-open'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { switchTo } from '../../lib/switch'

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
      <header className="u-card u-wash-accent u-bd-accent-soft page-header" style={{ flexWrap: 'wrap', gap: 16 }}>
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></svg>
        </span>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>{worldLabel}: {personName}</h1>
          <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>
            Planet: <strong>{planetId}</strong> · Central hub for Home, all Working Spaces, User Companies & Observer Xomni.
          </p>
        </div>
        <div className="actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={() => { closeSpecial(); void openProfileHome() }} className="u-bd-ok-soft u-wash-ok u-text" style={{ padding: '8px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            Open Profile Home
          </button>
          <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text" style={{ padding: '8px 14px', borderRadius: 10, fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            Open Observer Xomni
          </button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Working Spaces</div><div style={{ fontSize: 22, fontWeight: 800 }}>{workspaceCount}</div></div>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>User Companies</div><div style={{ fontSize: 22, fontWeight: 800 }}>{companyCount}</div></div>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Profiles</div><div style={{ fontSize: 22, fontWeight: 800 }}>{profileCount}</div></div>
        <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Project Cards</div><div style={{ fontSize: 22, fontWeight: 800 }}>{cardCount}</div></div>
      </div>

      <section className="u-card">
        <h3 style={{ margin: 0, fontSize: 17 }}>Identity Pillars</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
          {[
            { icon: '🏡', title: 'Home', desc: 'Your Life Goal, 5 Stages, Ways to earn & My Computer.', action: () => { closeSpecial(); void openProfileHome() } },
            { icon: '🏙️', title: 'Working Spaces', desc: `${workspaceCount} workspaces with profiles and cards.`, action: () => setTab('workspaces') },
            { icon: '🏢', title: 'User Companies', desc: `${companyCount} owned companies outside working spaces.`, action: () => { closeSpecial(); void switchTo({ mode: 'companies' }) } },
            { icon: '🤖', title: 'Observer Xomni', desc: 'Top-level AI watching every workspace and card.', action: () => setTab('xomni') }
          ].map((item) => (
            <button key={item.title} type="button" onClick={item.action} className="u-s2 u-bd u-text" style={{ padding: 16, borderRadius: 12, textAlign: 'left', display: 'grid', gap: 6, cursor: 'pointer' }}>
              <strong style={{ fontSize: 15 }}>{item.icon} {item.title}</strong>
              <span className="u-muted" style={{ fontSize: 12.5 }}>{item.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
