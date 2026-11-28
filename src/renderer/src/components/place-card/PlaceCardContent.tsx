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
      <section className="ws-content is-bare" data-testid={`place-card-about-${placeId}`} style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
        <div style={{ width: 'min(1200px, 100%)', margin: '0 auto', display: 'grid', gap: 16 }}>
          <div className="u-card">
            <div className="page-header">
              <span className="icon-tile" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z" /></svg>
              </span>
              <div>
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>About {meta.name}</h1>
                <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13.5 }}>{meta.description}</p>
              </div>
            </div>
            <p className="u-muted" style={{ margin: 0, fontSize: 12 }}>Level: L7 · Observatory Place · Identities: {dynamicIdentities.length}</p>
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
    <section className="ws-content is-bare" data-testid={`place-card-page-${placeId}`} style={{ flex: '1 1 0%', minHeight: 0, overflow: 'auto', padding: 22 }}>
      <div style={{ width: 'min(1600px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
        <header className="u-card u-wash-accent u-bd-accent-soft page-header" style={{ flexWrap: 'wrap', gap: 16 }}>
          <span className="icon-tile" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z" /></svg>
          </span>
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 28px)', fontWeight: 600 }}>{meta.name}</h1>
            <p className="u-sec" style={{ margin: '2px 0 0', fontSize: 13 }}>{meta.description}</p>
          </div>
          <button type="button" onClick={() => setTab('xomni')} className="u-bd-accent-soft u-wash-accent u-text actions" style={{ padding: '8px 16px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            Open {meta.name} Xomni
          </button>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Identities</div><div style={{ fontSize: 22, fontWeight: 800 }}>{dynamicIdentities.length}</div></div>
          <div className="u-card"><div className="u-muted" style={{ fontSize: 11, textTransform: 'uppercase' }}>Loaded Cards</div><div style={{ fontSize: 22, fontWeight: 800 }}>{userCards.length}</div></div>
        </div>

        <section className="u-card">
          <h3 style={{ margin: 0, fontSize: 17 }}>Identities & Accounts ({dynamicIdentities.length})</h3>
          {dynamicIdentities.length === 0 ? (
            <p className="u-muted" style={{ margin: 0 }}>No user accounts created here yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
              {dynamicIdentities.map((idItem) => (
                <div key={idItem.id} className="u-s2 u-bd-accent-soft" style={{ padding: 14, borderRadius: 10, display: 'grid', gap: 8 }}>
                  <strong className="u-text" style={{ fontSize: 15 }}>👤 {idItem.name}</strong>
                  <div className="u-muted" style={{ fontSize: 11.5 }}>{idItem.id}</div>
                  <button
                    type="button"
                    onClick={() => {
                      void usePeople.getState().setActive(idItem.id)
                      openIdentityCard('overview')
                    }}
                    className="u-bd-accent-soft u-wash-accent u-text" style={{ justifySelf: 'start', padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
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
