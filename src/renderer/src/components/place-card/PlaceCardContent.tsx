import React, { useMemo } from 'react'
import { CardCommonPage, isCommonTab } from '../smart-ai'
import { VOIDS_PEOPLE } from '../../../../voidsplan'
import { useActiveUserCards } from '../../lib/card-data'
import type { ObservatoryView } from '../../lib/cosmos'
import { useCosmos } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useSpecialCardUi } from '../../lib/special-card-ui'
import { CardXomniView } from '../cards/CardShell'
import { LiveAgentTabView } from '../cards/LiveAgentTabView'
import { placeMetaOf } from './place-pages'

interface PlaceCardContentProps {
  overridePlaceId?: ObservatoryView
  overrideTab?: string
}

/** Main content router for the 7 dedicated Observatory Place Cards (zero hardcoded user accounts). */
export function PlaceCardContent({ overridePlaceId, overrideTab }: PlaceCardContentProps = {}): React.JSX.Element {
  const storePlaceId = useSpecialCardUi((s) => s.placeId)
  const placeId = overridePlaceId ?? storePlaceId
  const storeTab = useSpecialCardUi((s) => s.activeTab)
  const activeTab = overrideTab ?? storeTab
  const setTab = useSpecialCardUi((s) => s.setSpecialTab)
  const openIdentityCard = useSpecialCardUi((s) => s.openIdentityCard)

  const planet = useCosmos((s) => s.path.planet)
  const allPeople = usePeople((s) => s.people)
  const meta = placeMetaOf(placeId)

  const dynamicIdentities = useMemo(() => {
    if (placeId === 'voidplans') {
      return VOIDS_PEOPLE.map((vp) => ({ id: vp.id, name: vp.name }))
    }
    return allPeople.filter((p) => p.planetId === planet).map((p) => ({ id: p.id, name: p.name }))
  }, [placeId, allPeople, planet])

  const userCards = useActiveUserCards()

  if (isCommonTab(activeTab)) return <CardCommonPage tab={activeTab} />
  if (activeTab === 'about') {
    return (
      <section className="ws-content is-bare s-2372ee4c" data-testid={`place-card-about-${placeId}`}>
        <div className="s-2a65d238">
          <div className="u-card">
            <div className="page-header">
              <span className="icon-tile" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z" /></svg>
              </span>
              <div>
                <h1 className="s-bc031727">About {meta.name}</h1>
                <p className="u-sec s-abc7606f">{meta.description}</p>
              </div>
            </div>
            <p className="u-muted s-d9037144">Level: L7 · Observatory Place · Identities: {dynamicIdentities.length}</p>
          </div>
        </div>
      </section>
    )
  }

  if (activeTab === 'hermes' || activeTab === 'paperclip' || activeTab === 'openclaw') {
    return <LiveAgentTabView agent={activeTab} cardId={`l7:${placeId}:${planet || 'earth'}`} entityName={meta.name} />
  }

  if (activeTab === 'xomni') {
    return (
      <CardXomniView
        testId={`place-xomni-${placeId}`}
        level="L7"
        scope="planet"
        id={`l7:${placeId}:${planet || 'earth'}`}
        title={`${meta.name} Xomni`}
        hint={meta.description}
        suggestions={[`Summarize ${meta.name}`, 'What identities and cards exist here?']}
      />
    )
  }

  return (
    <section className="ws-content is-bare s-2372ee4c" data-testid={`place-card-page-${placeId}`}>
      <div className="s-549cf686">
        <header className="u-card u-wash-accent u-bd-accent-soft page-header s-f87cc095">
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z" /></svg>
          </span>
          <div className="s-76cb05bf">
            <h1 data-testid="page-title" className="s-febf4dca">{meta.name}</h1>
            <p className="u-sec s-dbbc2377">{meta.description}</p>
          </div>
          <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text actions s-58bde966">
            Open {meta.name} Xomni
          </button>
        </header>

        <div className="s-35741169">
          <div className="u-card"><div className="u-muted s-aeace3fb">Identities</div><div className="s-ade0f655">{dynamicIdentities.length}</div></div>
          <div className="u-card"><div className="u-muted s-aeace3fb">Loaded Cards</div><div className="s-ade0f655">{userCards.length}</div></div>
        </div>

        <section className="u-card">
          <h3 className="s-a270944d">Identities & Accounts ({dynamicIdentities.length})</h3>
          {dynamicIdentities.length === 0 ? (
            <p className="u-muted s-2a0ca835">No user accounts created here yet.</p>
          ) : (
            <div className="s-4da68dfc">
              {dynamicIdentities.map((idItem) => (
                <div key={idItem.id} className="u-s2 u-bd-accent-soft s-fb08afd1">
                  <strong className="u-text s-a428bafc">👤 {idItem.name}</strong>
                  <div className="u-muted s-957b2af2">{idItem.id}</div>
                  <button
                    type="button"
                    onClick={() => {
                      void usePeople.getState().setActive(idItem.id)
                      openIdentityCard('overview')
                    }}
                    className="u-bd-accent-soft u-wash-accent u-text s-89fb9e33"
                  >
                    Open Identity Card →
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
