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
    <div data-testid="identity-overview-page" className="s-549cf686">
      <header className="u-card u-wash-accent u-bd-accent-soft page-header s-f87cc095">
        <span className="icon-tile" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></svg>
        </span>
        <div className="s-76cb05bf">
          <h1 data-testid="page-title" className="s-febf4dca">{worldLabel}: {personName}</h1>
          <p className="u-sec s-dbbc2377">
            Planet: <strong>{planetId}</strong> · Central hub for Home, all Working Spaces, User Companies & Observer Xomni.
          </p>
        </div>
        <div className="actions s-aea80b72">
          <button type="button" onClick={() => { closeSpecial(); void openProfileHome() }} className="u-bd-ok-soft u-wash-ok u-text s-fb617c92">
            Open Profile Home
          </button>
          <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text s-fb617c92">
            Open Observer Xomni
          </button>
        </div>
      </header>

      <div className="s-78d04401">
        <div className="u-card"><div className="u-muted s-aeace3fb">Working Spaces</div><div className="s-ade0f655">{workspaceCount}</div></div>
        <div className="u-card"><div className="u-muted s-aeace3fb">User Companies</div><div className="s-ade0f655">{companyCount}</div></div>
        <div className="u-card"><div className="u-muted s-aeace3fb">Profiles</div><div className="s-ade0f655">{profileCount}</div></div>
        <div className="u-card"><div className="u-muted s-aeace3fb">Project Cards</div><div className="s-ade0f655">{cardCount}</div></div>
      </div>

      <section className="u-card">
        <h3 className="s-a270944d">Identity Pillars</h3>
        <div className="s-fcdbc8b1">
          {[
            { icon: '🏡', title: 'Home', desc: 'Your Life Goal, 5 Stages, Ways to earn & My Computer.', action: () => { closeSpecial(); void openProfileHome() } },
            { icon: '🏙️', title: 'Working Spaces', desc: `${workspaceCount} workspaces with profiles and cards.`, action: () => setTab('workspaces') },
            { icon: '🏢', title: 'User Companies', desc: `${companyCount} owned companies outside working spaces.`, action: () => { closeSpecial(); void switchTo({ mode: 'companies' }) } },
            { icon: '🤖', title: 'Observer Xomni', desc: 'Top-level AI watching every workspace and card.', action: () => setTab('xomni') }
          ].map((item) => (
            <button key={item.title} type="button" onClick={item.action} className="u-s2 u-bd u-text s-ad0e847d">
              <strong className="s-a428bafc">{item.icon} {item.title}</strong>
              <span className="u-muted s-9a27cea0">{item.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
