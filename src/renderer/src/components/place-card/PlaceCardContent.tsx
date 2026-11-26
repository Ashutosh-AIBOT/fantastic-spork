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
import { card, muted } from '../smart-ai/person/ui'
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
          <div style={card}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>🪪 About {meta.name}</h1>
            <p style={{ margin: 0, color: '#cbd5e1', fontSize: 13.5 }}>{meta.description}</p>
            <p style={{ margin: 0, color: muted, fontSize: 12 }}>Level: L7 · Observatory Place · Identities: {dynamicIdentities.length}</p>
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
        <header style={{ ...card, background: `linear-gradient(135deg, rgba(${meta.accent}, 0.16), rgba(15,23,42,0.9))`, border: `1px solid rgba(${meta.accent}, 0.35)`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 2.6vw, 30px)', fontWeight: 800 }}>{meta.icon} {meta.name}</h1>
            <p style={{ margin: '4px 0 0', color: '#cbd5e1', fontSize: 13 }}>{meta.description}</p>
          </div>
          <button type="button" onClick={() => setTab('xomni')} style={{ padding: '8px 16px', borderRadius: 10, border: `1px solid rgba(${meta.accent}, 0.5)`, background: `rgba(${meta.accent}, 0.22)`, color: '#f8fafc', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
            🤖 Open {meta.name} Xomni
          </button>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div style={card}><div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>Identities</div><div style={{ fontSize: 22, fontWeight: 800 }}>{dynamicIdentities.length}</div></div>
          <div style={card}><div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>Loaded Cards</div><div style={{ fontSize: 22, fontWeight: 800 }}>{userCards.length}</div></div>
        </div>

        <section style={card}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Identities & Accounts ({dynamicIdentities.length})</h3>
          {dynamicIdentities.length === 0 ? (
            <p style={{ color: muted, margin: 0 }}>No user accounts created here yet.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
              {dynamicIdentities.map((idItem) => (
                <div key={idItem.id} style={{ padding: 14, borderRadius: 10, background: 'rgba(15,23,42,0.78)', border: `1px solid rgba(${meta.accent}, 0.3)`, display: 'grid', gap: 8 }}>
                  <strong style={{ fontSize: 15, color: '#f8fafc' }}>👤 {idItem.name}</strong>
                  <div style={{ fontSize: 11.5, color: muted }}>{idItem.id}</div>
                  <button
                    type="button"
                    onClick={() => {
                      void usePeople.getState().setActive(idItem.id)
                      openIdentityCard('overview')
                    }}
                    style={{ justifySelf: 'start', padding: '6px 12px', borderRadius: 8, border: `1px solid rgba(${meta.accent}, 0.45)`, background: `rgba(${meta.accent}, 0.18)`, color: '#f8fafc', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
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
